import { canDecideStep, processFor } from '../../domain/mobilite/circuit';
import type { MovementCase } from '../../domain/mobilite/model';
import { checkMovement, compareSituations } from '../../domain/mobilite/rules';
import { notFound } from '../../domain/errors';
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

  return {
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
