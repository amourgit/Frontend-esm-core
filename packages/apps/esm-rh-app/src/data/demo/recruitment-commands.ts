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
import { channelContext, trunkSources } from './recruitment-channels';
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

  return {
    async getEvaluationBoard() {
      allow('update');
      return structuredClone({
        grids: grids(),
        offerGrids: (data().offerGrids ?? []).filter((item) => !competes(item.offerKey)),
        scorecards: (data().scorecards ?? []).filter((item) => !competes(item.offerKey)),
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
