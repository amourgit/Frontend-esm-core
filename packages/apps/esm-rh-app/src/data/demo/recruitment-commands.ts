import { liveProposal, proposalStatus, type Proposal } from '../../domain/recrutement/proposal';
import { assertContractDuration, assertContractTerm } from '../../domain/policies';
import type { RecruitmentCommands } from '../ports/recruitment';
import type { AccessPolicy } from '../ports';
import { isDateOnlyWithin, todayDateOnly } from '../../domain/dates';
import { dimensionAncestorsAt, type DimensionSnapshot } from '../../domain/dimensions';
import { conflict, notFound, RhApiError, validation } from '../../domain/errors';
import { DEFAULT_CONTRACT_TYPES } from '../../domain/contract-types';
import { assertValidDefinition, selectDefinition, type ProcessDefinition } from '../../domain/process/definition';
import { definitionOf, recordResult, startInstance } from '../../domain/process/instance';
import { canDecide } from '../../domain/process/steps';
import {
  CHANNEL_STRATEGIES,
  DEFAULT_NEED_PROCESS,
  NEED_PROCESS_KEY,
  needStatus,
  type RecruitmentNeed,
} from '../../domain/recrutement/needs';
import { remainingSeats } from '../../domain/recrutement/channels';
import { assertRetained, channelContext, trunkSources } from './recruitment-channels';
import {
  assertCanEvaluate,
  assertScores,
  assertValidGrid,
  DEFAULT_GRID,
  type Scorecard,
  type EvaluationGrid,
  type OfferGrid,
} from '../../domain/recrutement/evaluation';
import { recruitmentApplications, recruitmentOffers } from '../../domain/recrutement/trunk';
import {
  activeDecision,
  assertValidCommittee,
  assertValidDecision,
  retainedKeys,
  sittingMembers,
  type Committee,
  type Decision,
} from '../../domain/recrutement/deliberation';
import { ranking } from '../../domain/recrutement/evaluation';
import type { DemoRhStore } from './store';

interface Deps {
  store: DemoRhStore;
  snapshot: DimensionSnapshot;
  access?: AccessPolicy;
  nextId: (prefix: string) => string;
  audit: (action: string, entityType: string, entityId: string, summary: string) => void;
}

export function createRecruitmentCommands({ store, snapshot, access, nextId, audit }: Deps): RecruitmentCommands {
  const data = () => store.getState();
  const save = () => store.replace(data());

  const allow = (action: 'create' | 'update' | 'validate') => {
    if (access && !access.can(action, 'recrutement')) {
      throw new RhApiError('FORBIDDEN', 'Action de recrutement non autorisée pour ce rôle', { status: 403 });
    }
  };
  const find = (needId: string): RecruitmentNeed => {
    const need = data().recruitmentNeeds?.find((item) => item.id === needId);
    if (!need) throw notFound('Besoin', needId);
    return need;
  };
  const definitions = (): ProcessDefinition[] => data().processDefinitions ?? [DEFAULT_NEED_PROCESS];

  const grids = (): EvaluationGrid[] => data().evaluationGrids ?? [DEFAULT_GRID];
  const offerGrid = (offerKey: string) => data().offerGrids?.find((item) => item.offerKey === offerKey);
  const competes = (offerKey: string) => {
    const me = access?.subject().employmentId;
    return recruitmentApplications(trunkSources(data())).some((a) => a.offerKey === offerKey && a.employmentId === me);
  };

  const committeeOf = (offerKey: string) => data().committees?.find((item) => item.offerKey === offerKey);
  const offerOf = (offerKey: string) => {
    const offer = recruitmentOffers(trunkSources(data())).find((o) => o.key === offerKey);
    if (!offer) throw notFound('Offre', offerKey);
    if (competes(offerKey)) throw conflict('Un candidat à l’offre ne participe pas à sa décision');
    return offer;
  };
  const assertUndecided = (offerKey: string) => {
    if (activeDecision(data().decisions ?? [], offerKey)) throw conflict('La décision de cette offre est déjà prise');
  };
  const saveCommittee = (committee: Committee) => {
    data().committees = [...(data().committees ?? []).filter((c) => c.offerKey !== committee.offerKey), committee];
    save();
    return structuredClone(committee);
  };

  const findProposal = (proposalId: string): Proposal => {
    const proposal = data().proposals?.find((p) => p.id === proposalId);
    if (!proposal) throw notFound('Proposition', proposalId);
    return proposal;
  };
  const externalOf = (applicationKey: string) => data().applications.find((a) => `EXTERNAL:${a.id}` === applicationKey);
  /** Refus ou retrait : la candidature se clôt et la liste d'attente peut remonter. */
  const closeApplication = (applicationKey: string) => {
    const application = externalOf(applicationKey);
    if (!application || application.stage === 'HIRED') return;
    application.stage = 'WITHDRAWN';
    application.decidedAt = todayDateOnly();
  };

  return {
    async sendProposal({ applicationKey, terms, expiresOn }) {
      allow('update');
      const today = todayDateOnly();
      const application = externalOf(applicationKey);
      if (!application) throw notFound('Candidature externe', applicationKey);
      const offerKey = `EXTERNAL:${application.openingId}`;
      const offer = offerOf(offerKey);
      if (offer.status !== 'OPEN') throw conflict('L’offre n’est pas ouverte');
      if (['HIRED', 'REJECTED', 'WITHDRAWN'].includes(application.stage)) {
        throw conflict('Cette candidature est close');
      }
      assertRetained(data(), applicationKey, offerKey);
      if (liveProposal(data().proposals ?? [], applicationKey, today)) {
        throw conflict('Une proposition est déjà en cours pour cette candidature');
      }
      if (expiresOn < today) throw validation('L’échéance de réponse est passée');
      const type = (data().contractTypes ?? DEFAULT_CONTRACT_TYPES).find(
        (t) => t.code === terms.contractType && t.active,
      );
      if (!type) throw validation('Type de contrat inconnu ou inactif');
      if (!terms.startDate) throw validation('La date de début est obligatoire');
      assertContractTerm(type, terms.endDate ?? null, terms.termReason?.trim());
      assertContractDuration(type, terms.startDate, terms.endDate ?? null);
      if (!(terms.fte > 0 && terms.fte <= 1)) throw validation('La quotité va de 0 à 1');
      const proposal: Proposal = {
        id: nextId('proposal'),
        applicationKey,
        offerKey,
        terms: structuredClone(terms),
        sentOn: today,
        expiresOn,
      };
      application.stage = 'OFFER';
      data().proposals = [...(data().proposals ?? []), proposal];
      audit('proposal.send', 'proposal', proposal.id, `Proposition ${terms.contractType} au ${terms.startDate}`);
      save();
      return structuredClone(proposal);
    },

    async answerProposal({ proposalId, accepted, evidence, comment }) {
      allow('update');
      const today = todayDateOnly();
      const proposal = findProposal(proposalId);
      offerOf(proposal.offerKey);
      if (proposalStatus(proposal, today) !== 'SENT') throw conflict('Cette proposition n’attend plus de réponse');
      if (!evidence.trim()) throw validation('La réponse exige son justificatif');
      proposal.response = { accepted, on: today, evidence: evidence.trim(), comment: comment?.trim() || undefined };
      if (!accepted) closeApplication(proposal.applicationKey);
      audit('proposal.answer', 'proposal', proposal.id, accepted ? 'Proposition acceptée' : 'Proposition refusée');
      save();
      return structuredClone(proposal);
    },

    async withdrawProposal({ proposalId, reason, closeApplication: close }) {
      allow('update');
      const proposal = findProposal(proposalId);
      offerOf(proposal.offerKey);
      if (proposal.withdrawn || proposal.response?.accepted === false) throw conflict('Cette proposition est close');
      if (externalOf(proposal.applicationKey)?.stage === 'HIRED') throw conflict('La personne est déjà embauchée');
      if (!reason.trim()) throw validation('Le retrait se motive');
      proposal.withdrawn = { on: todayDateOnly(), reason: reason.trim() };
      if (close) closeApplication(proposal.applicationKey);
      audit('proposal.withdraw', 'proposal', proposal.id, `Proposition retirée : ${reason.trim()}`);
      save();
      return structuredClone(proposal);
    },

    async setCommittee(input) {
      allow('update');
      offerOf(input.offerKey);
      assertUndecided(input.offerKey);
      const candidates = recruitmentApplications(trunkSources(data()))
        .filter((a) => a.offerKey === input.offerKey)
        .map((a) => a.employmentId);
      assertValidCommittee(input, candidates);
      if (input.memberIds.some((id) => !data().employments.some((e) => e.id === id && e.status === 'ACTIVE'))) {
        throw validation('Chaque membre doit avoir une relation de travail active');
      }
      audit('committee.set', 'committee', input.offerKey, `Commission de ${input.memberIds.length} membre(s)`);
      return saveCommittee({
        offerKey: input.offerKey,
        memberIds: [...input.memberIds],
        chairId: input.chairId,
        recusals: (committeeOf(input.offerKey)?.recusals ?? []).filter((r) => input.memberIds.includes(r.memberId)),
      });
    },

    async recuseMember({ offerKey, memberId, reason }) {
      allow('update');
      offerOf(offerKey);
      assertUndecided(offerKey);
      const committee = committeeOf(offerKey);
      if (!committee || !sittingMembers(committee).includes(memberId)) throw notFound('Membre', memberId);
      if (!reason.trim()) throw validation('La récusation se motive');
      // Ses notes sortent du classement ; la trace de la récusation reste.
      data().scorecards = (data().scorecards ?? []).filter(
        (s) => !(s.offerKey === offerKey && s.evaluatorId === memberId),
      );
      audit('committee.recuse', 'committee', offerKey, `Récusation d’un membre : ${reason.trim()}`);
      return saveCommittee({
        ...committee,
        recusals: [...committee.recusals, { memberId, reason: reason.trim(), on: todayDateOnly() }],
      });
    },

    async recordDecision(input) {
      allow('validate');
      const offer = offerOf(input.offerKey);
      assertUndecided(input.offerKey);
      if (offer.status === 'CANCELLED') throw conflict('L’offre est annulée');
      const actor = access?.subject().employmentId;
      if (!actor) throw validation('Emploi du décideur requis');
      const chosen = offerGrid(input.offerKey);
      if (!chosen) throw validation('Évaluez les candidatures avant de décider');
      const applications = recruitmentApplications(trunkSources(data()));
      const ranked = ranking(chosen, applications, data().scorecards ?? []);
      const need = data().recruitmentNeeds?.find((item) => item.id === offer.needId);
      const seats = need ? Math.min(offer.seats, remainingSeats(need, channelContext(data()))) : offer.seats;
      assertValidDecision({ ...input, seats, ranked });
      const committee = committeeOf(input.offerKey);
      const decision: Decision = {
        id: nextId('decision'),
        offerKey: input.offerKey,
        decidedOn: todayDateOnly(),
        decidedBy: actor,
        retained: [...input.retained],
        waiting: [...input.waiting],
        justification: input.justification?.trim() || undefined,
        ranking: ranked.map((r) => ({ applicationKey: r.application.key, score: r.score, rank: r.rank })),
        committee: committee && {
          memberIds: [...committee.memberIds],
          chairId: committee.chairId,
          recusedIds: committee.recusals.map((r) => r.memberId),
        },
      };
      data().decisions = [...(data().decisions ?? []), decision];
      audit('decision.record', 'decision', decision.id, `Décision : ${decision.retained.length} retenue(s)`);
      save();
      return structuredClone(decision);
    },

    async revokeDecision({ offerKey, reason }) {
      allow('validate');
      offerOf(offerKey);
      const decision = activeDecision(data().decisions ?? [], offerKey);
      if (!decision) throw notFound('Décision', offerKey);
      if (!reason.trim()) throw validation('L’annulation se motive');
      const applications = recruitmentApplications(trunkSources(data()));
      // Un candidat interne retenu a déjà un mouvement, un externe embauché un contrat.
      const engaged = retainedKeys(decision, applications).some((key) => {
        const application = applications.find((a) => a.key === key);
        return application?.stage === 'HIRED' || application?.sourceStage === 'SELECTED';
      });
      if (engaged) throw conflict('Une personne retenue est déjà engagée : la décision ne s’annule plus');
      decision.revoked = { on: todayDateOnly(), by: access?.subject().employmentId ?? '', reason: reason.trim() };
      audit('decision.revoke', 'decision', decision.id, `Décision annulée : ${reason.trim()}`);
      save();
      return structuredClone(decision);
    },

    async getEvaluationBoard() {
      allow('update');
      return structuredClone({
        grids: grids(),
        offerGrids: (data().offerGrids ?? []).filter((item) => !competes(item.offerKey)),
        scorecards: (data().scorecards ?? []).filter((item) => !competes(item.offerKey)),
        committees: (data().committees ?? []).filter((item) => !competes(item.offerKey)),
        decisions: (data().decisions ?? []).filter((item) => !competes(item.offerKey)),
        proposals: (data().proposals ?? []).filter((item) => !competes(item.offerKey)),
      });
    },

    async saveEvaluationGrid(input) {
      allow('update');
      assertValidGrid(input);
      const grid: EvaluationGrid = { ...structuredClone(input), id: input.id ?? nextId('grid') };
      data().evaluationGrids = [...grids().filter((item) => item.id !== grid.id), grid];
      audit('evaluation-grid.save', 'evaluation-grid', grid.id, `Grille ${grid.name}`);
      save();
      return structuredClone(grid);
    },

    async setOfferGrid({ offerKey, gridId }) {
      allow('update');
      if (!recruitmentOffers(trunkSources(data())).some((o) => o.key === offerKey)) throw notFound('Offre', offerKey);
      const grid = grids().find((item) => item.id === gridId);
      if (!grid) throw notFound('Grille', gridId);
      assertUndecided(offerKey);
      if (data().scorecards?.some((item) => item.offerKey === offerKey)) {
        throw conflict('Des notes existent déjà : la grille de cette offre est figée');
      }
      const chosen: OfferGrid = { offerKey, grid: structuredClone(grid) };
      data().offerGrids = [...(data().offerGrids ?? []).filter((item) => item.offerKey !== offerKey), chosen];
      save();
      return structuredClone(chosen);
    },

    async submitEvaluation(input) {
      allow('update');
      const applications = recruitmentApplications(trunkSources(data()));
      const application = applications.find((a) => a.key === input.applicationKey);
      if (!application) throw notFound('Candidature', input.applicationKey);
      if (!data().employments.some((e) => e.id === input.evaluatorId && e.status === 'ACTIVE')) {
        throw validation('L’évaluateur doit avoir une relation de travail active');
      }
      // Celui qui saisit ne doit pas concourir non plus.
      if (competes(application.offerKey)) throw conflict('Un candidat à l’offre ne peut pas l’évaluer');
      assertCanEvaluate(application, input.evaluatorId, applications);
      assertUndecided(application.offerKey);
      const committee = committeeOf(application.offerKey);
      if (committee && !sittingMembers(committee).includes(input.evaluatorId)) {
        throw conflict('Seuls les membres de la commission, non récusés, évaluent cette offre');
      }
      // La première note fige la grille par défaut si aucune n'a été choisie.
      const chosen = offerGrid(application.offerKey) ?? {
        offerKey: application.offerKey,
        grid: structuredClone(grids()[0]),
      };
      assertScores(chosen.grid, input.scores);
      const previous = data().scorecards?.find(
        (e) => e.applicationKey === application.key && e.evaluatorId === input.evaluatorId,
      );
      const evaluation: Scorecard = {
        id: previous?.id ?? nextId('evaluation'),
        applicationKey: application.key,
        offerKey: application.offerKey,
        evaluatorId: input.evaluatorId,
        scores: Object.fromEntries(chosen.grid.criteria.map((c) => [c.id, input.scores[c.id]])),
        comment: input.comment?.trim() || undefined,
        submittedOn: todayDateOnly(),
      };
      if (!offerGrid(application.offerKey)) data().offerGrids = [...(data().offerGrids ?? []), chosen];
      data().scorecards = [...(data().scorecards ?? []).filter((e) => e.id !== evaluation.id), evaluation];
      audit('evaluation.submit', 'evaluation', evaluation.id, `Évaluation de ${application.key}`);
      save();
      return structuredClone(evaluation);
    },

    async listRecruitmentNeeds() {
      return structuredClone(data().recruitmentNeeds ?? []);
    },

    async createRecruitmentNeed(input) {
      allow('create');
      const today = todayDateOnly();
      const position = data().positions.find((item) => item.id === input.positionId);
      if (!position) throw notFound('Poste', input.positionId);
      if (!isDateOnlyWithin(position.validFrom, position.validTo, input.targetStartDate ?? today)) {
        throw validation('Le poste n’est pas en vigueur à la date visée');
      }
      if (!Number.isInteger(input.headcount) || input.headcount < 1) {
        throw validation('Le nombre de places doit être un entier positif');
      }
      if (
        !(data().contractTypes ?? DEFAULT_CONTRACT_TYPES).some(
          (type) => type.code === input.contractType && type.active,
        )
      ) {
        throw validation('Type de contrat inconnu ou inactif');
      }
      if (!CHANNEL_STRATEGIES.includes(input.strategy)) throw validation('Stratégie de voies invalide');
      if (!input.justification.trim()) throw validation('La justification est obligatoire');
      if (!data().employments.some((item) => item.id === input.requestedBy)) {
        throw notFound('Demandeur', input.requestedBy);
      }
      const context = channelContext(data());
      const open = (data().recruitmentNeeds ?? []).some((need) => {
        if (need.positionId !== position.id) return false;
        const status = needStatus(need);
        return status === 'IN_REVIEW' || (status === 'APPROVED' && remainingSeats(need, context) > 0);
      });
      if (open) throw conflict('Un besoin est déjà en cours pour ce poste');

      const chain = [
        position.dimensionId,
        ...dimensionAncestorsAt(snapshot, position.dimensionId, today)
          .map((dimension) => dimension.id)
          .reverse(),
      ];
      const definition = selectDefinition(definitions(), NEED_PROCESS_KEY, chain);
      if (!definition) throw conflict('Aucun circuit d’approbation des besoins n’est actif');

      const count = (data().recruitmentNeeds?.length ?? 0) + 1;
      const need: RecruitmentNeed = {
        id: nextId('need'),
        reference: `BES-${today.slice(0, 4)}-${String(count).padStart(3, '0')}`,
        positionId: position.id,
        headcount: input.headcount,
        contractType: input.contractType,
        justification: input.justification.trim(),
        targetStartDate: input.targetStartDate,
        strategy: input.strategy,
        requestedBy: input.requestedBy,
        createdOn: today,
        process: startInstance(definition, { contractType: input.contractType, strategy: input.strategy }, today),
      };
      data().recruitmentNeeds = [...(data().recruitmentNeeds ?? []), need];
      audit('need.create', 'recruitment-need', need.id, `Besoin ${need.reference} pour ${position.code}`);
      save();
      return structuredClone(need);
    },

    async recordNeedActivity(input) {
      const need = find(input.needId);
      if (needStatus(need) !== 'IN_REVIEW') throw conflict('Ce besoin n’est plus en instruction');
      const activity = definitionOf(need.process, input.activityId);
      // La décision finale relève de l'autorité ; le reste, des gestionnaires.
      allow(activity.owner.type === 'ROLE' && activity.owner.role === 'authority' ? 'validate' : 'update');
      const actor = access?.subject().employmentId ?? null;
      if (!actor) throw validation('Emploi du décideur requis');
      if (
        activity.kind === 'APPROVAL' &&
        !canDecide(
          {
            kind: 'APPROVAL',
            subject: need.requestedBy,
            requestedBy: need.requestedBy,
            approver: null,
            ownConsent: false,
          },
          actor,
        )
      ) {
        throw conflict('Le demandeur n’approuve pas son propre besoin');
      }
      if (!input.succeeded && !input.reason?.trim()) throw validation('Un refus doit être motivé');
      need.process = recordResult(need.process, {
        activityId: input.activityId,
        succeeded: input.succeeded,
        by: actor,
        on: todayDateOnly(),
        evidence: input.evidence,
        reason: input.reason,
      });
      audit(
        'need.activity',
        'recruitment-need',
        need.id,
        `${need.reference} : ${activity.label} — ${input.succeeded ? 'favorable' : 'défavorable'}`,
      );
      save();
      return structuredClone(need);
    },

    async cancelRecruitmentNeed(needId) {
      allow('update');
      const need = find(needId);
      if (need.cancelledOn) throw conflict('Ce besoin est déjà annulé');
      const context = channelContext(data());
      if (context.openings.some((item) => item.needId === needId && item.status !== 'CANCELLED')) {
        throw conflict('Une offre découle de ce besoin : annulez-la d’abord');
      }
      if (context.postings.some((item) => item.needId === needId && item.status !== 'CANCELLED')) {
        throw conflict('Un appel interne découle de ce besoin : annulez-le d’abord');
      }
      need.cancelledOn = todayDateOnly();
      audit('need.cancel', 'recruitment-need', need.id, `Besoin ${need.reference} annulé`);
      save();
      return structuredClone(need);
    },

    async saveProcessDefinition(input) {
      allow('validate');
      if (input.dimensionId && !snapshot.dimensions.some((d) => d.id === input.dimensionId)) {
        throw notFound('Dimension', input.dimensionId);
      }
      const current = definitions();
      const version =
        Math.max(
          0,
          ...current.filter((d) => d.key === input.key && d.dimensionId === input.dimensionId).map((d) => d.version),
        ) + 1;
      const definition: ProcessDefinition = { ...structuredClone(input), version };
      assertValidDefinition(definition);
      data().processDefinitions = [...current, definition];
      audit('process.save', 'process-definition', definition.key, `Processus ${definition.name}, version ${version}`);
      save();
      return structuredClone(definition);
    },
  };
}
