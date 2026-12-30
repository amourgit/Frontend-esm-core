import { pendingProbationEnd, DEFAULT_CONTRACT_TYPES } from '../../domain/contract-types';
import { todayDateOnly } from '../../domain/dates';
import { canAssignDimensionAt, dimensionById, parseDimensionSnapshot } from '../../domain/dimensions';
import { emptyMobilityState } from '../../domain/mobilite/catalog';
import type { MobilityState, MovementCase, MovementType } from '../../domain/mobilite/model';
import type { MovementContext } from '../../domain/mobilite/rules';
import { notFound } from '../../domain/errors';
import rawSnapshot from './dimensions.snapshot.json';
import type { DemoRhData } from './seed';

const snapshot = parseDimensionSnapshot(rawSnapshot);
export const dimensionSnapshot = snapshot;

/** Complète un état enregistré par une version antérieure, sans rien écraser. */
export function mobilityOf(data: DemoRhData): MobilityState {
  const current = (data.mobility ??= emptyMobilityState());
  if (!current.notifications || !current.config.actTemplates) {
    const empty = emptyMobilityState();
    data.mobility = { ...empty, ...current, config: { ...empty.config, ...current.config } };
  }
  return data.mobility!;
}

export function movementContext(data: DemoRhData, caseId?: string): MovementContext {
  const mobility = mobilityOf(data);
  const contractTypes = data.contractTypes ?? DEFAULT_CONTRACT_TYPES;
  return {
    today: todayDateOnly(),
    employments: data.employments,
    assignments: data.assignments,
    positions: data.positions,
    jobs: data.jobs,
    jobFunctions: data.jobFunctions,
    profiles: data.posteProfiles ?? [],
    cases: mobility.cases,
    levelOrder: mobility.config.levelOrder,
    documentKinds: mobility.documents.filter((d) => d.caseId === caseId).map((d) => d.kind),
    dimensionName: (id) => dimensionById(snapshot, id)?.name ?? id,
    dimensionAssignable: (id, at) => canAssignDimensionAt(snapshot, id, at).allowed,
    onProbation: (employment, at) => {
      const end = pendingProbationEnd(employment, contractTypes);
      return end !== null && end >= at;
    },
  };
}

export function findCase(data: DemoRhData, id: string): MovementCase {
  const movement = mobilityOf(data).cases.find((c) => c.id === id);
  if (!movement) throw notFound('Mouvement', id);
  return movement;
}

/** Règles figées du dossier, ou celles en vigueur tant qu'il est en brouillon. */
export function typeOf(data: DemoRhData, movement: Pick<MovementCase, 'typeCode' | 'frozen'>): MovementType {
  const type = movement.frozen?.type ?? mobilityOf(data).config.types.find((t) => t.code === movement.typeCode);
  if (!type) throw notFound('Type de mouvement', movement.typeCode);
  return type;
}
