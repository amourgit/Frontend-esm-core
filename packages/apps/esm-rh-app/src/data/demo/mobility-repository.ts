import { canDecideStep, processFor } from '../../domain/mobilite/circuit';
import type { MovementCase } from '../../domain/mobilite/model';
import { checkMovement, compareSituations, sourceAssignmentAt } from '../../domain/mobilite/rules';
import { todayDateOnly } from '../../domain/dates';
import { notFound } from '../../domain/errors';
import { reminders } from '../../domain/mobilite/notifications';
import { readFile } from './file-store';
import type { AccessPolicy } from '../ports';
import type { MobilityRepository } from '../ports/mobility';
import { findCase, mobilityOf, movementContext, typeOf } from './mobility-context';
import type { DemoRhStore } from './store';

export function createMobilityRepository(
  store: DemoRhStore,
  respond: <T>(value: () => T) => Promise<T>,
  access: AccessPolicy,
): MobilityRepository {
  const data = () => store.getState();

  const visible = (movement: MovementCase) => {
    const role = access.role();
    const own = movement.employmentId === access.subject().employmentId;
    if (role === 'hr-manager' || role === 'hr-responsible') return true;
    if (typeOf(data(), movement).confidential) return false;
    if (role === 'auditor' || own) return true;
    // Les autres rôles ne voient que les dossiers où ils interviennent.
    const me = access.subject().employmentId;
    return (
      movement.requestedBy === me ||
      mobilityOf(data()).steps.some((s) => s.caseId === movement.id && s.approverEmploymentId === me)
    );
  };

  const manages = () => access.can('update', 'mobilite');

  return {
    postings: () =>
      respond(() => {
        const mobility = mobilityOf(data());
        const me = access.subject().employmentId;
        /** Un gestionnaire qui concourt à un appel y redevient un candidat comme un autre. */
        const arbitrates = (postingId: string) =>
          manages() &&
          !mobility.candidacies.some(
            (c) => c.postingId === postingId && c.employmentId === me && c.status !== 'WITHDRAWN',
          );
        return structuredClone(
          mobility.postings
            .map((posting) => ({
              posting,
              candidacies: mobility.candidacies
                .filter((c) => c.postingId === posting.id && (arbitrates(posting.id) || c.employmentId === me))
                // La notation reste entre ceux qui arbitrent.
                .map((c) => (arbitrates(posting.id) ? c : { ...c, score: undefined, assessment: undefined })),
            }))
            .filter((v) => manages() || v.posting.status === 'OPEN' || v.candidacies.length)
            .reverse(),
        );
      }),
    notifications: (recipient) =>
      respond(() =>
        structuredClone(
          mobilityOf(data())
            .notifications.filter((n) => n.recipientEmploymentId === recipient)
            .reverse(),
        ),
      ),
    reminders: () =>
      respond(() => {
        const mobility = mobilityOf(data());
        const me = access.subject().employmentId;
        return reminders(mobility, todayDateOnly()).filter((r) => {
          if (manages()) return true;
          const movement = mobility.cases.find((c) => c.id === r.caseId);
          return r.recipient === me && !!movement && visible(movement);
        });
      }),
    previewBatch: (input) =>
      respond(() => {
        const context = movementContext(data());
        const type = mobilityOf(data()).config.types.find((t) => t.code === input.typeCode);
        if (!type) throw notFound('Type de mouvement', input.typeCode);
        const groupId = input.together ? 'preview' : undefined;
        const drafts = input.lines.map((line, index) => ({
          id: `preview-${index}`,
          groupId,
          employmentId: line.employmentId,
          sourceAssignmentId: sourceAssignmentAt(context.assignments, line.employmentId, input.effectiveDate)?.id,
          target: { positionId: line.positionId, fte: line.fte },
          effectiveDate: input.effectiveDate,
          plannedEndDate: input.plannedEndDate ?? null,
          originCode: input.originCode,
          justification: input.name,
        }));
        // Les origines libérées par le même lot ne comptent pas comme occupées.
        context.cases = [...context.cases, ...(drafts.map((d) => ({ ...d, status: 'DRAFT' })) as MovementCase[])];
        return drafts.map((draft) => {
          const findings = checkMovement(context, type, draft).filter((f) => f.code !== 'DOCUMENTS_COMPLETE');
          const sameTarget = drafts.filter((d) => d.target.positionId === draft.target.positionId).length;
          if (sameTarget > 1) {
            findings.push({
              code: 'SAME_TARGET',
              severity: 'WARNING',
              message: `${sameTarget} lignes visent ce poste : vérifiez sa capacité`,
            });
          }
          return { employmentId: draft.employmentId, findings };
        });
      }),
    file: async (fileId) => {
      const mobility = mobilityOf(data());
      const document = mobility.documents.find((d) => d.fileId === fileId);
      const candidacy = mobility.candidacies.find((c) => c.fileId === fileId);
      const allowed = document
        ? visible(findCase(data(), document.caseId))
        : !!candidacy &&
          (candidacy.employmentId === access.subject().employmentId ||
            (manages() &&
              !mobility.candidacies.some(
                (c) => c.postingId === candidacy.postingId && c.employmentId === access.subject().employmentId,
              )));
      if (!allowed) throw notFound('Fichier', fileId);
      return readFile(fileId);
    },
    config: () => respond(() => structuredClone(mobilityOf(data()).config)),
    list: (query) =>
      respond(() =>
        structuredClone(
          mobilityOf(data())
            .cases.filter((c) => (!query?.employmentId || c.employmentId === query.employmentId) && visible(c))
            .reverse(),
        ),
      ),
    get: (id) =>
      respond(() => {
        const movement = findCase(data(), id);
        if (!visible(movement)) throw notFound('Mouvement', id);
        const mobility = mobilityOf(data());
        const type = typeOf(data(), movement);
        const context = movementContext(data(), id);
        const open = ['DRAFT', 'IN_REVIEW', 'ON_HOLD', 'APPROVED', 'DECIDED'].includes(movement.status);
        const own = <T extends { caseId: string }>(list: T[]) => list.filter((item) => item.caseId === id);
        const process = movement.frozen?.process ?? processFor(type, movement.originCode, mobility.config.processes);
        return structuredClone({
          movement,
          type,
          requiresDecisionAct: process?.requiresDecisionAct ?? true,
          // Après exécution, l'origine est close : on compare avec l'affectation enregistrée.
          changes: compareSituations(context, movement),
          findings: open ? checkMovement(context, type, movement) : [],
          steps: own(mobility.steps),
          events: own(mobility.events),
          documents: own(mobility.documents),
          decision: own(mobility.decisions)[0],
          execution: own(mobility.executions)[0],
          acts: own(mobility.acts),
          linked: mobility.cases.filter((c) => c.id !== id && movement.groupId && c.groupId === movement.groupId),
        });
      }),
    preview: (input) =>
      respond(() => {
        const context = movementContext(data());
        const type = mobilityOf(data()).config.types.find((t) => t.code === input.typeCode);
        if (!type) throw notFound('Type de mouvement', input.typeCode);
        const draft = { ...input, plannedEndDate: input.plannedEndDate ?? null };
        return {
          changes: compareSituations(context, draft),
          // Les pièces ne se joignent qu'au dossier enregistré.
          findings: checkMovement(context, type, draft).filter((f) => f.code !== 'DOCUMENTS_COMPLETE'),
        };
      }),
    pendingFor: (actor) =>
      respond(() => {
        const mobility = mobilityOf(data());
        return structuredClone(
          mobility.cases.flatMap((movement) => {
            if (movement.status !== 'IN_REVIEW') return [];
            const step = mobility.steps.find(
              (s) => s.caseId === movement.id && s.round === movement.round && s.order === movement.currentStep,
            );
            const mine = step && (step.approverEmploymentId !== null || access.can('update', 'mobilite'));
            return step && mine && canDecideStep(movement, step, actor) && visible(movement)
              ? [{ movement, step }]
              : [];
          }),
        );
      }),
  };
}
