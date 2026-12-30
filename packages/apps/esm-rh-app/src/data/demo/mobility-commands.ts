import { addDays, todayDateOnly, type DateOnly } from '../../domain/dates';
import { conflict, forbidden, notFound, validation } from '../../domain/errors';
import { resolveLeaveApprover } from '../../domain/leave';
import { buildSteps, canDecideStep, processFor, rejects } from '../../domain/mobilite/circuit';
import { CLOSED_STATUSES, isTemporary, type MobilityConfig, type MovementCase } from '../../domain/mobilite/model';
import { blockers, checkMovement, sourceAssignmentAt, type Stage } from '../../domain/mobilite/rules';
import type { AccessPolicy, RhCommands } from '../ports';
import type { MobilityCommands, MobilityExtraCommands, MovementInput } from '../ports/mobility';
import { putFile } from './file-store';
import { createMobilityExtras } from './mobility-extras';
import { dimensionSnapshot, findCase, mobilityOf, movementContext, typeOf } from './mobility-context';
import type { DemoRhStore } from './store';

type AssignmentCommands = Pick<RhCommands, 'assignPosition' | 'closeAssignment' | 'updateAssignment'>;

let sequence = 0;
const nextId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${++sequence}`;

export function createMobilityCommands(
  store: DemoRhStore,
  assignments: AssignmentCommands,
  access?: AccessPolicy,
): MobilityCommands {
  const state = () => store.getState();
  const save = () => store.replace(state());
  const actor = () => access?.subject().employmentId ?? null;

  const log = (movement: MovementCase, action: string, note?: string) => {
    const at = new Date().toISOString().slice(0, 16);
    mobilityOf(state()).events.push({
      id: nextId('mv-event'),
      caseId: movement.id,
      at,
      actorEmploymentId: actor(),
      action,
      note,
    });
    state().auditEvents.push({
      id: nextId('audit'),
      at,
      actorEmploymentId: actor(),
      action: `movement.${action}`,
      entityType: 'movement',
      entityId: movement.id,
      summary: `${movement.reference} : ${action}`,
    });
    announce(movement, action);
  };

  /** Prévient qui doit agir, sinon la personne concernée et le demandeur. */
  const announce = (movement: MovementCase, action: string) => {
    if (['create', 'document', 'link'].includes(action)) return;
    const mobility = mobilityOf(state());
    const waiting =
      movement.status === 'IN_REVIEW' &&
      mobility.steps.find(
        (s) => s.caseId === movement.id && s.round === movement.round && s.order === movement.currentStep,
      );
    const confidential = typeOf(state(), movement).confidential;
    // Un dossier confidentiel ne s'annonce à la personne qu'une fois décidé ou exécuté.
    const inform = !confidential || ['decision', 'execute'].includes(action);
    const to = waiting ? [waiting.approverEmploymentId] : [movement.requestedBy, inform ? movement.employmentId : null];
    for (const recipient of new Set(to)) {
      if (!recipient || recipient === actor()) continue;
      mobility.notifications.push({
        id: nextId('mv-note'),
        recipientEmploymentId: recipient,
        caseId: movement.id,
        message: waiting
          ? `${movement.reference} : étape « ${waiting.label} » à traiter`
          : `${movement.reference} : le dossier a évolué`,
        createdAt: new Date().toISOString().slice(0, 16),
      });
    }
  };

  /** Un dossier abandonné rend la candidature à la sélection. */
  const releaseCandidacy = (movement: MovementCase) => {
    const mobility = mobilityOf(state());
    const found = mobility.candidacies.find((c) => c.movementId === movement.id);
    if (!found) return;
    Object.assign(found, { status: 'SHORTLISTED', movementId: undefined });
    const call = mobility.postings.find((p) => p.id === found.postingId);
    if (call?.status === 'FILLED') call.status = 'CLOSED';
  };

  const assertNotOwn = (movement: MovementCase) => {
    if (actor() && actor() === movement.employmentId) {
      throw forbidden('Personne ne traite son propre dossier : un autre gestionnaire doit le faire');
    }
  };

  const assertStatus = (movement: MovementCase, ...allowed: MovementCase['status'][]) => {
    if (!allowed.includes(movement.status)) throw conflict(`Action impossible au statut ${movement.status}`);
  };
  const required = (value: string | undefined, label: string) => {
    if (!value?.trim()) throw validation(`${label} est obligatoire`);
    return value.trim();
  };

  const assertClear = (movement: MovementCase, stage: Stage) => {
    const data = state();
    const found = blockers(checkMovement(movementContext(data, movement.id), typeOf(data, movement), movement), stage);
    if (found.length) throw validation(found.map((f) => f.message).join(' · '), found);
  };

  const superiorAt = (at: DateOnly) => (employmentId: string | null) => {
    if (!employmentId) return null;
    const data = state();
    return resolveLeaveApprover(employmentId, { ...data, snapshot: dimensionSnapshot, at }).approverEmploymentId;
  };

  /** Titulaire du poste hiérarchique du poste visé. */
  const targetManager = (positionId: string | undefined, at: DateOnly) => {
    const data = state();
    const boss = data.positions.find((p) => p.id === positionId)?.reportsToPositionId;
    const holders = data.assignments.filter(
      (a) => a.positionId === boss && a.startDate <= at && (a.endDate === null || a.endDate >= at),
    );
    return (holders.find((a) => a.kind === 'primary') ?? holders[0])?.employmentId ?? null;
  };

  const executionOf = (caseId: string) => {
    const execution = mobilityOf(state()).executions.find((e) => e.caseId === caseId);
    if (!execution) throw notFound('Prise de fonction', caseId);
    return execution;
  };

  /** Tout ou rien : un échec rend l'état d'avant. */
  const atomically = async (run: () => Promise<void>) => {
    const before = structuredClone(state());
    try {
      await run();
    } catch (error) {
      store.replace(before);
      throw error;
    }
  };

  const commands: Omit<MobilityCommands, keyof MobilityExtraCommands> = {
    async createMovement(input: MovementInput) {
      const data = state();
      const mobility = mobilityOf(data);
      const type = mobility.config.types.find((t) => t.code === input.typeCode && t.active);
      if (!type) throw validation('Type de mouvement inconnu ou inactif');
      for (const [list, code, label] of [
        [mobility.config.origins, input.originCode, 'Origine'],
        [mobility.config.reasons, input.reasonCode, 'Motif'],
      ] as const) {
        if (!list.some((item) => item.code === code && item.active)) throw validation(`${label} inconnu ou inactif`);
      }
      required(input.employmentId, 'La personne');
      required(input.effectiveDate, 'La date d’effet');
      if (!data.employments.some((e) => e.id === input.employmentId)) throw notFound('Emploi', input.employmentId);
      mobility.sequence += 1;
      const today = todayDateOnly();
      const movement: MovementCase = {
        ...input,
        id: nextId('movement'),
        reference: `${mobility.config.numberPrefix}-${today.slice(0, 4)}-${String(mobility.sequence).padStart(4, '0')}`,
        sourceAssignmentId: sourceAssignmentAt(data.assignments, input.employmentId, input.effectiveDate)?.id,
        plannedEndDate: isTemporary(type.effect) ? (input.plannedEndDate ?? null) : null,
        payrollImpact: input.payrollImpact === true,
        status: 'DRAFT',
        round: 0,
        currentStep: 0,
        extensions: 0,
        requestedBy: actor(),
        createdOn: today,
      };
      mobility.cases.push(movement);
      log(movement, 'create');
      save();
      return movement;
    },

    async submitMovement({ caseId }) {
      const movement = findCase(state(), caseId);
      assertStatus(movement, 'DRAFT');
      const mobility = mobilityOf(state());
      const type = mobility.config.types.find((t) => t.code === movement.typeCode && t.active);
      if (!type) throw conflict('Ce type de mouvement n’est plus actif');
      const process = processFor(type, movement.originCode, mobility.config.processes);
      if (!process?.steps.length) throw conflict('Aucun circuit n’est défini pour ce type');
      movement.sourceAssignmentId = sourceAssignmentAt(
        state().assignments,
        movement.employmentId,
        movement.effectiveDate,
      )?.id;
      movement.frozen = structuredClone({ type, process });
      assertClear(movement, 'submit');
      const today = todayDateOnly();
      const superior = superiorAt(movement.effectiveDate);
      const currentManager = superior(movement.employmentId);
      movement.round += 1;
      movement.currentStep = 0;
      movement.status = 'IN_REVIEW';
      mobility.steps.push(
        ...buildSteps(
          movement,
          process,
          {
            currentManager,
            currentManagerNext: superior(currentManager),
            targetManager: targetManager(movement.target.positionId, movement.effectiveDate),
          },
          today,
        ).map((step) => ({ ...step, id: nextId('mv-step') })),
      );
      log(movement, 'submit');
      save();
      return movement;
    },

    async decideMovementStep({ caseId, outcome, comment, actorEmploymentId }) {
      const movement = findCase(state(), caseId);
      assertStatus(movement, 'IN_REVIEW');
      const who = actorEmploymentId ?? actor();
      if (!who) throw validation('Emploi du décideur requis');
      const steps = mobilityOf(state()).steps.filter((s) => s.caseId === caseId && s.round === movement.round);
      const step = steps.find((s) => s.order === movement.currentStep);
      if (!step) throw conflict('Aucune étape en attente');
      if (!canDecideStep(movement, step, who)) throw forbidden('Vous ne pouvez pas traiter cette étape');
      if (outcome !== 'FAVOURABLE') required(comment, 'Le commentaire');
      if (step.approverEmploymentId === null && access && !access.can('update', 'mobilite')) {
        throw forbidden('Cette étape revient aux gestionnaires RH');
      }
      const last = movement.currentStep + 1 >= steps.length;
      // Sans acte distinct, la dernière validation vaut décision : mêmes exigences.
      if (outcome !== 'RETURNED' && !rejects(step, outcome) && last && !movement.frozen?.process.requiresDecisionAct) {
        assertClear(movement, 'decide');
      }
      const today = todayDateOnly();
      Object.assign(step, { outcome, comment, decidedBy: who, decidedOn: today });
      if (outcome === 'RETURNED') movement.status = 'DRAFT';
      else if (rejects(step, outcome)) movement.status = 'REJECTED';
      else if (movement.currentStep + 1 < steps.length) {
        movement.currentStep += 1;
        const next = steps.find((s) => s.order === movement.currentStep)!;
        const sla = movement.frozen?.process.steps[movement.currentStep]?.slaDays;
        if (sla) next.dueDate = addDays(today, sla);
      } else movement.status = movement.frozen?.process.requiresDecisionAct ? 'APPROVED' : 'DECIDED';
      if (movement.status === 'REJECTED') {
        movement.groupId = undefined;
        releaseCandidacy(movement);
      }
      log(movement, `step:${outcome}`, [step.label, comment].filter(Boolean).join(' — '));
      save();
      return movement;
    },

    async reassignMovementStep({ caseId, employmentId, note }) {
      const movement = findCase(state(), caseId);
      assertStatus(movement, 'IN_REVIEW');
      const step = mobilityOf(state()).steps.find(
        (s) => s.caseId === caseId && s.round === movement.round && s.order === movement.currentStep,
      );
      if (!step) throw conflict('Aucune étape en attente');
      assertNotOwn(movement);
      if (step.kind === 'CONSENT') throw conflict('Un accord personnel ne se confie pas à un tiers');
      if (!state().employments.some((e) => e.id === employmentId)) throw notFound('Emploi', employmentId);
      if (employmentId === movement.employmentId) throw conflict('Personne ne décide de son propre dossier');
      required(note, 'Le motif');
      step.approverEmploymentId = employmentId;
      log(movement, 'reassign', `${step.label} — ${note}`);
      save();
      return movement;
    },

    async holdMovement({ caseId, hold, note }) {
      const movement = findCase(state(), caseId);
      assertStatus(movement, hold ? 'IN_REVIEW' : 'ON_HOLD');
      required(note, 'Le motif');
      movement.status = hold ? 'ON_HOLD' : 'IN_REVIEW';
      log(movement, hold ? 'hold' : 'resume', note);
      save();
      return movement;
    },

    async cancelMovement({ caseId, note }) {
      const movement = findCase(state(), caseId);
      if (CLOSED_STATUSES.includes(movement.status) || movement.status === 'IN_FORCE') {
        throw conflict('Un mouvement exécuté ou clos ne s’annule pas : créez un nouveau mouvement');
      }
      required(note, 'Le motif');
      movement.status = 'CANCELLED';
      releaseCandidacy(movement);
      movement.groupId = undefined;
      log(movement, 'cancel', note);
      save();
      return movement;
    },

    async addMovementDocument({ caseId, kind, reference, file }) {
      const movement = findCase(state(), caseId);
      required(kind, 'La nature de la pièce');
      required(reference, 'La référence');
      if (access && !access.can('update', 'mobilite')) throw forbidden('Réservé aux gestionnaires RH');
      const stored = file ? await putFile(file, mobilityOf(state()).config.maxFileMb) : {};
      mobilityOf(state()).documents.push({
        ...stored,
        id: nextId('mv-document'),
        caseId,
        kind: required(kind, 'La nature de la pièce'),
        reference: required(reference, 'La référence'),
        addedOn: todayDateOnly(),
      });
      log(movement, 'document', `${kind} — ${reference}`);
      save();
    },

    async recordMovementDecision({ caseId, reference, authority, decidedOn }) {
      const movement = findCase(state(), caseId);
      assertStatus(movement, 'APPROVED');
      assertNotOwn(movement);
      required(decidedOn, 'La date de décision');
      if (decidedOn > todayDateOnly()) throw validation('La date de décision ne peut pas être future');
      assertClear(movement, 'decide');
      mobilityOf(state()).decisions.push({
        id: nextId('mv-decision'),
        caseId,
        reference: required(reference, 'La référence de l’acte'),
        authority: required(authority, 'L’autorité signataire'),
        decidedOn,
      });
      movement.status = 'DECIDED';
      log(movement, 'decision', reference);
      save();
      return movement;
    },

    async executeMovement({ caseId, takenOfficeOn }) {
      const first = findCase(state(), caseId);
      required(takenOfficeOn, 'La date de prise de fonction');
      if (takenOfficeOn > todayDateOnly())
        throw validation('La prise de fonction se constate, elle ne peut pas être future');
      const ids = first.groupId
        ? mobilityOf(state())
            .cases.filter((c) => c.groupId === first.groupId)
            .map((c) => c.id)
        : [caseId];
      await atomically(async () => {
        // 1. Contrôler et libérer toutes les origines, pour qu'une permutation soit possible.
        for (const id of ids) {
          const movement = findCase(state(), id);
          assertStatus(movement, 'DECIDED');
          assertNotOwn(movement);
          movement.effectiveDate = takenOfficeOn;
          const current = sourceAssignmentAt(state().assignments, movement.employmentId, takenOfficeOn);
          if (current?.id !== movement.sourceAssignmentId) {
            throw conflict('La situation d’origine a changé depuis la soumission : annulez et recréez le dossier');
          }
          assertClear(movement, 'execute');
        }
        const closed = new Map<string, string>();
        for (const id of ids) {
          const movement = findCase(state(), id);
          if (typeOf(state(), movement).effect !== 'REPLACE') continue;
          const source = sourceAssignmentAt(state().assignments, movement.employmentId, takenOfficeOn);
          if (!source) continue;
          await assignments.closeAssignment({
            assignmentId: source.id,
            endDate: addDays(takenOfficeOn, -1),
            reason: movement.reference,
          });
          closed.set(id, source.id);
        }
        // 2. Occuper les destinations.
        for (const id of ids) {
          const movement = findCase(state(), id);
          const { effect } = typeOf(state(), movement);
          let createdAssignmentId: string | undefined;
          if (effect !== 'NONE') {
            const source = state().assignments.find((a) => a.id === movement.sourceAssignmentId);
            if (effect === 'SUBSTITUTE' && source) {
              source.suspensions = [
                ...(source.suspensions ?? []),
                { from: takenOfficeOn, to: movement.plannedEndDate, caseId: id },
              ];
            }
            const position = state().positions.find((p) => p.id === movement.target.positionId)!;
            const vacantTitular = !state().assignments.some(
              (a) =>
                a.positionId === position.id &&
                a.kind !== 'interim' &&
                (a.endDate === null || a.endDate >= takenOfficeOn),
            );
            const created = await assignments.assignPosition({
              employmentId: movement.employmentId,
              positionId: position.id,
              functionId: movement.target.functionId,
              // Un temporaire sur un poste déjà tenu est un intérim ; sinon une affectation secondaire.
              kind:
                effect === 'REPLACE' ? 'primary' : effect === 'CUMULATE' || !vacantTitular ? 'interim' : 'secondary',
              startDate: takenOfficeOn,
              endDate: movement.plannedEndDate,
              fte: movement.target.fte,
              reason: movement.reference,
              cumulative: effect === 'CUMULATE',
            });
            createdAssignmentId = created.id;
          }
          mobilityOf(state()).executions.push({
            id: nextId('mv-execution'),
            caseId: id,
            takenOfficeOn,
            closedAssignmentId: closed.get(id),
            createdAssignmentId,
          });
          movement.status = isTemporary(effect) ? 'IN_FORCE' : 'COMPLETED';
          log(movement, 'execute', takenOfficeOn);
        }
      });
      save();
      return findCase(state(), caseId);
    },

    async extendMovement({ caseId, plannedEndDate, note }) {
      const movement = findCase(state(), caseId);
      assertStatus(movement, 'IN_FORCE');
      required(note, 'Le motif');
      const current = movement.plannedEndDate;
      if (!current) throw conflict('Ce mouvement n’a pas de terme à prolonger');
      if (plannedEndDate <= current) throw validation('La nouvelle fin doit suivre la fin prévue');
      const candidate = { ...movement, plannedEndDate, extensions: movement.extensions + 1 };
      const found = blockers(
        checkMovement(movementContext(state()), typeOf(state(), movement), candidate).filter((f) =>
          f.code.startsWith('MAX_'),
        ),
        'decide',
      );
      if (found.length) throw validation(found.map((f) => f.message).join(' · '), found);
      const execution = executionOf(caseId);
      await atomically(async () => {
        state()
          .assignments.flatMap((item) => item.suspensions ?? [])
          .filter((s) => s.caseId === caseId)
          .forEach((s) => (s.to = plannedEndDate));
        if (execution.createdAssignmentId) {
          await assignments.updateAssignment({ assignmentId: execution.createdAssignmentId, endDate: plannedEndDate });
        }
      });
      // `atomically` peut avoir remplacé l'état : on relit le dossier.
      const saved = findCase(state(), caseId);
      Object.assign(saved, { plannedEndDate, extensions: candidate.extensions });
      log(saved, 'extend', `${current} → ${plannedEndDate} — ${note}`);
      save();
      return saved;
    },

    async endMovement({ caseId, lastDay, note }) {
      const movement = findCase(state(), caseId);
      assertStatus(movement, 'IN_FORCE');
      required(note, 'Le motif');
      const execution = executionOf(caseId);
      if (!lastDay || lastDay < execution.takenOfficeOn)
        throw validation('Le retour ne peut pas précéder la prise de fonction');
      if (lastDay > todayDateOnly()) throw validation('Le retour se constate, il ne peut pas être futur');
      // Un retour saisi après le terme ne prolonge pas l'exercice temporaire.
      const end = movement.plannedEndDate && movement.plannedEndDate < lastDay ? movement.plannedEndDate : lastDay;
      if (execution.createdAssignmentId) {
        await assignments.closeAssignment({
          assignmentId: execution.createdAssignmentId,
          endDate: end,
          reason: movement.reference,
        });
      }
      state()
        .assignments.flatMap((a) => a.suspensions ?? [])
        .filter((s) => s.caseId === caseId)
        .forEach((s) => (s.to = end));
      execution.returnedOn = addDays(end, 1);
      movement.status = 'COMPLETED';
      log(movement, 'return', note);
      save();
      return movement;
    },

    async linkMovements({ caseId, otherCaseId }) {
      const movement = findCase(state(), caseId);
      const other = findCase(state(), otherCaseId);
      if (movement.id === other.id) throw validation('Choisissez un autre dossier');
      for (const item of [movement, other]) assertStatus(item, 'DRAFT', 'IN_REVIEW', 'APPROVED', 'DECIDED');
      const groupId = movement.groupId ?? other.groupId ?? nextId('mv-group');
      const merged = [movement.groupId, other.groupId].filter(Boolean);
      mobilityOf(state())
        .cases.filter((c) => c.groupId && merged.includes(c.groupId))
        .forEach((c) => (c.groupId = groupId));
      movement.groupId = other.groupId = groupId;
      log(movement, 'link', other.reference);
      log(other, 'link', movement.reference);
      save();
      return movement;
    },

    async saveMobilityConfig(config: MobilityConfig) {
      const unique = (codes: string[]) => new Set(codes).size === codes.length;
      for (const list of [config.families, config.origins, config.reasons, config.types]) {
        if (list.some((item) => !item.code.trim() || !item.label.trim()))
          throw validation('Code et libellé obligatoires');
        if (!unique(list.map((item) => item.code))) throw conflict('Deux éléments portent le même code');
      }
      if (config.processes.some((p) => !p.name.trim() || !p.steps.length || p.steps.some((s) => !s.label.trim()))) {
        throw validation('Un circuit a un nom et au moins une étape nommée');
      }
      const processes = new Set(config.processes.map((p) => p.id));
      for (const type of config.types) {
        const used = [type.processId, ...Object.values(type.processByOrigin ?? {})];
        if (used.some((id) => !processes.has(id))) throw validation(`Circuit introuvable pour ${type.label}`);
        if (!config.families.some((f) => f.code === type.family)) throw validation(`Famille inconnue : ${type.family}`);
      }
      const mobility = mobilityOf(state());
      const previous = new Map(mobility.config.types.map((t) => [t.code, t]));
      mobility.config = {
        ...config,
        types: config.types.map((type) => {
          const old = previous.get(type.code);
          const changed = old && JSON.stringify({ ...old, version: 0 }) !== JSON.stringify({ ...type, version: 0 });
          return { ...type, version: (old?.version ?? 0) + (changed || !old ? 1 : 0) };
        }),
      };
      state().auditEvents.push({
        id: nextId('audit'),
        at: new Date().toISOString().slice(0, 16),
        actorEmploymentId: actor(),
        action: 'movement.config',
        entityType: 'mobility-config',
        entityId: 'config',
        summary: 'Paramétrage de la mobilité modifié',
      });
      save();
      return mobility.config;
    },
  };
  return { ...commands, ...createMobilityExtras(store, commands, access) };
}
