// Appels à candidatures, actes, relances et réorganisations en masse.
import { channelBlocker, remainingSeats } from '../../domain/recrutement/channels';
import { assertRetained, channelContext } from './recruitment-channels';
import { todayDateOnly, type DateOnly } from '../../domain/dates';
import { conflict, forbidden, notFound, validation } from '../../domain/errors';
import { renderTemplate, type ActValues } from '../../domain/mobilite/acts';
import { ineligibility, type Candidacy, type Posting } from '../../domain/mobilite/calls';
import type { MovementCase } from '../../domain/mobilite/model';
import { reminders } from '../../domain/mobilite/notifications';
import { sourceAssignmentAt } from '../../domain/mobilite/rules';
import { personDisplayName } from '../../domain/hr';
import type { AccessPolicy } from '../ports';
import type { BatchInput, BatchResult, MobilityCommands, MobilityExtraCommands } from '../ports/mobility';
import { putFile } from './file-store';
import { dimensionSnapshot, findCase, mobilityOf, typeOf } from './mobility-context';
import { dimensionById } from '../../domain/dimensions';
import type { DemoRhStore } from './store';

let sequence = 0;
const nextId = (prefix: string) => `${prefix}-x${Date.now().toString(36)}-${++sequence}`;

export function createMobilityExtras(
  store: DemoRhStore,
  core: Omit<MobilityCommands, keyof MobilityExtraCommands>,
  access?: AccessPolicy,
): MobilityExtraCommands {
  const state = () => store.getState();
  const save = () => store.replace(state());
  const actor = () => access?.subject().employmentId ?? null;
  const manages = () => !access || access.can('update', 'mobilite');
  const assertManager = () => {
    if (!manages()) throw forbidden('Réservé aux gestionnaires RH');
  };

  const notify = (recipient: string, message: string, link: { caseId?: string; postingId?: string }) =>
    mobilityOf(state()).notifications.push({
      id: nextId('mv-note'),
      recipientEmploymentId: recipient,
      message,
      createdAt: new Date().toISOString().slice(0, 16),
      ...link,
    });

  const posting = (id: string) => {
    const found = mobilityOf(state()).postings.find((p) => p.id === id);
    if (!found) throw notFound('Appel à candidatures', id);
    return found;
  };
  const candidacy = (id: string) => {
    const found = mobilityOf(state()).candidacies.find((c) => c.id === id);
    if (!found) throw notFound('Candidature', id);
    return found;
  };

  const assertNotCompeting = (postingId: string) => {
    const me = actor();
    const competing = mobilityOf(state()).candidacies.some(
      (c) => c.postingId === postingId && c.employmentId === me && c.status !== 'WITHDRAWN',
    );
    if (me && competing) throw forbidden('Vous concourez à cet appel : un autre gestionnaire doit l’arbitrer');
  };

  /** Applique une action à chaque dossier ; un refus n'arrête pas les autres et se rapporte. */
  const each = async (cases: MovementCase[], action: (c: MovementCase) => Promise<unknown>): Promise<BatchResult> => {
    const result: BatchResult = { done: 0, errors: [] };
    for (const { id, reference } of cases) {
      try {
        await action(findCase(state(), id));
        result.done += 1;
      } catch (error) {
        result.errors.push({ reference, message: error instanceof Error ? error.message : String(error) });
      }
    }
    return result;
  };
  const batch = (batchId: string, status: MovementCase['status']) =>
    mobilityOf(state()).cases.filter((c) => c.batchId === batchId && c.status === status);

  const actValues = (movement: MovementCase): ActValues => {
    const data = state();
    const mobility = mobilityOf(data);
    const employment = data.employments.find((e) => e.id === movement.employmentId);
    const person = data.persons.find((p) => p.id === employment?.personId);
    const source = data.assignments.find((a) => a.id === movement.sourceAssignmentId);
    const before = data.positions.find((p) => p.id === source?.positionId);
    const after = data.positions.find((p) => p.id === movement.target.positionId);
    const decision = mobility.decisions.find((d) => d.caseId === movement.id);
    return {
      reference: movement.reference,
      agent: person ? personDisplayName(person) : movement.employmentId,
      matricule: person?.matricule ?? '—',
      type: typeOf(data, movement).label,
      motif: mobility.config.reasons.find((r) => r.code === movement.reasonCode)?.label ?? movement.reasonCode,
      ancien_poste: before?.title ?? '—',
      nouveau_poste: after?.title ?? '—',
      nouvelle_dimension: after ? (dimensionById(dimensionSnapshot, after.dimensionId)?.name ?? '—') : '—',
      date_effet: movement.effectiveDate,
      date_fin: movement.plannedEndDate ?? '—',
      acte_reference: decision?.reference ?? movement.reference,
      autorite: decision?.authority ?? '—',
      date_acte: decision?.decidedOn ?? '—',
      date_du_jour: todayDateOnly(),
    };
  };

  return {
    async issueAct({ caseId, templateId }) {
      assertManager();
      const movement = findCase(state(), caseId);
      if (!['DECIDED', 'IN_FORCE', 'COMPLETED'].includes(movement.status)) {
        throw conflict('Un acte s’émet une fois le mouvement décidé');
      }
      const template = mobilityOf(state()).config.actTemplates.find((t) => t.id === templateId);
      if (!template) throw notFound('Modèle d’acte', templateId);
      const values = actValues(movement);
      const act = {
        id: nextId('mv-act'),
        caseId,
        title: renderTemplate(template.title, values),
        body: renderTemplate(template.body, values),
        issuedOn: todayDateOnly(),
        issuedBy: actor(),
      };
      mobilityOf(state()).acts.push(act);
      mobilityOf(state()).events.push({
        id: nextId('mv-event'),
        caseId,
        at: new Date().toISOString().slice(0, 16),
        actorEmploymentId: actor(),
        action: 'act',
        note: act.title,
      });
      save();
      return act;
    },

    async remindMovement({ caseId }) {
      assertManager();
      const movement = findCase(state(), caseId);
      const due = reminders(mobilityOf(state()), todayDateOnly()).find((r) => r.caseId === caseId);
      if (!due?.recipient) throw conflict('Aucune personne à relancer sur ce dossier');
      notify(due.recipient, `Relance : ${movement.reference}`, { caseId });
      mobilityOf(state()).events.push({
        id: nextId('mv-event'),
        caseId,
        at: new Date().toISOString().slice(0, 16),
        actorEmploymentId: actor(),
        action: 'remind',
      });
      save();
    },

    async markNotificationRead({ notificationId }) {
      const note = mobilityOf(state()).notifications.find((n) => n.id === notificationId);
      if (!note) throw notFound('Notification', notificationId);
      if (actor() && note.recipientEmploymentId !== actor())
        throw forbidden('Cette notification ne vous est pas adressée');
      note.readAt = new Date().toISOString().slice(0, 16);
      save();
    },

    async createPosting(input) {
      assertManager();
      const mobility = mobilityOf(state());
      if (!input.title.trim()) throw validation('L’intitulé est obligatoire');
      if (!state().positions.some((p) => p.id === input.positionId)) throw validation('Poste requis');
      const type = mobility.config.types.find((t) => t.code === input.typeCode && t.active);
      if (!type || type.effect === 'NONE' || type.confidential) throw validation('Type de mouvement non proposable');
      if (type.origins.length && !type.origins.includes('APPLICATION')) {
        throw validation('Ce type n’admet pas les candidatures internes');
      }
      if (!input.opensOn || !input.closesOn || input.closesOn < input.opensOn) {
        throw validation('La clôture doit suivre l’ouverture');
      }
      if (!Number.isInteger(input.seats) || input.seats < 1) throw validation('Au moins une place');
      if (input.needId) {
        const need = state().recruitmentNeeds?.find((item) => item.id === input.needId);
        if (!need) throw notFound('Besoin', input.needId);
        if (need.positionId !== input.positionId) throw validation('L’appel doit porter sur le poste du besoin');
        const context = channelContext(state());
        const blocker = channelBlocker(need, 'INTERNAL', context);
        if (blocker) throw conflict(blocker);
        const left = remainingSeats(need, context);
        if (input.seats > left) throw validation(`Le besoin n’a plus que ${left} places`);
      }
      mobility.sequence += 1;
      const created: Posting = {
        ...input,
        id: nextId('posting'),
        reference: `AC-${todayDateOnly().slice(0, 4)}-${String(mobility.sequence).padStart(4, '0')}`,
        status: 'DRAFT',
      };
      mobility.postings.push(created);
      save();
      return created;
    },

    async setPostingStatus({ postingId, status }) {
      assertManager();
      const found = posting(postingId);
      const allowed: Record<Posting['status'], Posting['status'][]> = {
        DRAFT: ['OPEN', 'CANCELLED'],
        OPEN: ['CLOSED', 'CANCELLED'],
        CLOSED: ['OPEN', 'CANCELLED'],
        FILLED: [],
        CANCELLED: [],
      };
      if (!allowed[found.status].includes(status)) throw conflict('Changement de statut impossible');
      found.status = status;
      if (status === 'CANCELLED') {
        mobilityOf(state())
          .candidacies.filter((c) => c.postingId === postingId && c.status !== 'WITHDRAWN')
          .forEach((c) => notify(c.employmentId, `Appel ${found.reference} annulé`, { postingId }));
      }
      save();
      return found;
    },

    async applyToPosting({ postingId, employmentId, motivation, file }) {
      if (!manages() && employmentId !== actor()) throw forbidden('Vous ne pouvez candidater que pour vous-même');
      const found = posting(postingId);
      const today = todayDateOnly();
      const reason = ineligibility(
        found,
        state().employments.find((e) => e.id === employmentId),
        sourceAssignmentAt(state().assignments, employmentId, today)?.positionId,
        mobilityOf(state()).candidacies,
        today,
      );
      if (reason) throw validation(reason);
      if (!motivation.trim()) throw validation('La motivation est obligatoire');
      const stored = file ? await putFile(file, mobilityOf(state()).config.maxFileMb) : {};
      const created: Candidacy = {
        id: nextId('candidacy'),
        postingId,
        employmentId,
        motivation: motivation.trim(),
        appliedOn: today,
        status: 'SUBMITTED',
        ...stored,
      };
      mobilityOf(state()).candidacies.push(created);
      notify(employmentId, `Candidature reçue pour ${found.reference}`, { postingId });
      save();
      return created;
    },

    async withdrawCandidacy({ candidacyId }) {
      const found = candidacy(candidacyId);
      if (!manages() && found.employmentId !== actor()) throw forbidden('Cette candidature n’est pas la vôtre');
      if (['SELECTED', 'NOT_SELECTED', 'WITHDRAWN'].includes(found.status)) throw conflict('Candidature close');
      found.status = 'WITHDRAWN';
      save();
      return found;
    },

    async assessCandidacy({ candidacyId, status, score, assessment }) {
      assertManager();
      const found = candidacy(candidacyId);
      assertNotCompeting(found.postingId);
      if (found.status === 'WITHDRAWN' || found.status === 'SELECTED') throw conflict('Candidature close');
      if (score !== undefined && !(score >= 0 && score <= 20)) throw validation('La note va de 0 à 20');
      Object.assign(found, { status, score, assessment });
      if (status !== 'SUBMITTED') {
        notify(found.employmentId, `Votre candidature ${posting(found.postingId).reference} a évolué`, {
          postingId: found.postingId,
        });
      }
      save();
      return found;
    },

    async selectCandidacy({ candidacyId, effectiveDate }) {
      assertManager();
      const found = candidacy(candidacyId);
      const call = posting(found.postingId);
      assertNotCompeting(found.postingId);
      if (found.status === 'WITHDRAWN' || found.status === 'SELECTED') throw conflict('Candidature close');
      if (call.status !== 'OPEN' && call.status !== 'CLOSED') throw conflict('L’appel n’accepte plus de sélection');
      assertRetained(state(), `INTERNAL:${found.id}`, `INTERNAL:${call.id}`);
      const need = state().recruitmentNeeds?.find((item) => item.id === call.needId);
      if (need && !remainingSeats(need, channelContext(state()))) {
        throw conflict('Toutes les places du besoin sont pourvues');
      }
      const source = sourceAssignmentAt(state().assignments, found.employmentId, effectiveDate);
      const movement = await core.createMovement({
        employmentId: found.employmentId,
        typeCode: call.typeCode,
        originCode: 'APPLICATION',
        reasonCode: 'CAREER',
        target: { positionId: call.positionId, fte: source?.fte ?? 1 },
        effectiveDate,
        justification: `${call.reference} — ${call.title}`,
      });
      Object.assign(found, { status: 'SELECTED', movementId: movement.id });
      const peers = mobilityOf(state()).candidacies.filter((c) => c.postingId === call.id);
      if (peers.filter((c) => c.status === 'SELECTED').length >= call.seats) {
        call.status = 'FILLED';
        peers
          .filter((c) => !['SELECTED', 'WITHDRAWN', 'NOT_SELECTED'].includes(c.status))
          .forEach((c) => {
            c.status = 'NOT_SELECTED';
            notify(c.employmentId, `Appel ${call.reference} pourvu : candidature non retenue`, { postingId: call.id });
          });
      }
      notify(found.employmentId, `Candidature retenue : ${call.reference}`, { postingId: call.id });
      save();
      return movement;
    },

    async createMovementBatch(input: BatchInput) {
      assertManager();
      if (!input.lines.length) throw validation('Ajoutez au moins une ligne');
      if (new Set(input.lines.map((l) => l.employmentId)).size !== input.lines.length) {
        throw validation('Une personne ne figure qu’une fois dans une réorganisation');
      }
      if (!input.name.trim()) throw validation('Nommez la réorganisation');
      const batchId = nextId('mv-batch');
      const before = structuredClone(state());
      try {
        for (const line of input.lines) {
          const movement = await core.createMovement({
            employmentId: line.employmentId,
            typeCode: input.typeCode,
            originCode: input.originCode,
            reasonCode: input.reasonCode,
            target: { positionId: line.positionId, fte: line.fte },
            effectiveDate: input.effectiveDate,
            plannedEndDate: input.plannedEndDate,
            justification: input.name.trim(),
          });
          Object.assign(findCase(state(), movement.id), {
            batchId,
            batchName: input.name.trim(),
            groupId: input.together ? batchId : undefined,
          });
        }
      } catch (error) {
        store.replace(before);
        throw error;
      }
      save();
      return batchId;
    },

    submitBatch: ({ batchId }) => each(batch(batchId, 'DRAFT'), (c) => core.submitMovement({ caseId: c.id })),

    approveBatchSteps: ({ batchId, actorEmploymentId }) =>
      each(batch(batchId, 'IN_REVIEW'), (c) =>
        core.decideMovementStep({ caseId: c.id, outcome: 'FAVOURABLE', actorEmploymentId }),
      ),

    decideBatch: ({ batchId, ...decision }) =>
      each(batch(batchId, 'APPROVED'), (c) => core.recordMovementDecision({ caseId: c.id, ...decision })),

    async executeBatch({ batchId, takenOfficeOn }: { batchId: string; takenOfficeOn: DateOnly }) {
      const all = batch(batchId, 'DECIDED');
      const today = todayDateOnly();
      // Une action groupée n'anticipe jamais : un lot indivisible attend sa dernière date d'effet.
      const notDue = new Set(all.filter((c) => c.effectiveDate > today));
      const blockedGroups = new Set([...notDue].map((c) => c.groupId).filter(Boolean));
      const decided = all.filter((c) => !notDue.has(c) && !(c.groupId && blockedGroups.has(c.groupId)));
      const grouped = decided.filter((c) => c.groupId);
      // Un groupe s'exécute en une fois, à partir d'un seul de ses dossiers.
      const result = await each(
        decided.filter((c) => !c.groupId || c.groupId !== grouped[0]?.groupId || c.id === grouped[0].id),
        (c) => core.executeMovement({ caseId: c.id, takenOfficeOn }),
      );
      if (grouped.length && findCase(state(), grouped[0].id).status !== 'DECIDED') result.done += grouped.length - 1;
      for (const c of all.filter((item) => !decided.includes(item))) {
        result.errors.push({ reference: c.reference, message: 'La date d’effet n’est pas encore atteinte' });
      }
      return result;
    },
  };
}
