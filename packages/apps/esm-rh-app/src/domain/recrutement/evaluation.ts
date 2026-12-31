// Évaluation commune aux deux voies : une grille pondérée par offre, un avis noté par évaluateur.
import type { DateOnly } from '../dates';
import { conflict, validation } from '../errors';
import type { RecruitmentApplication } from './trunk';

export interface Criterion {
  id: string;
  label: string;
  weight: number;
}

export interface EvaluationGrid {
  id: string;
  name: string;
  criteria: Criterion[];
}

/** La grille d'une offre est une copie : la modifier ensuite ne change pas les notes acquises. */
export interface OfferGrid {
  offerKey: string;
  grid: EvaluationGrid;
}

export interface Scorecard {
  id: string;
  applicationKey: string;
  offerKey: string;
  evaluatorId: string;
  /** Note sur 20 par critère. */
  scores: Record<string, number>;
  comment?: string;
  submittedOn: DateOnly;
}

export const SCORE_MAX = 20;

export const DEFAULT_GRID: EvaluationGrid = {
  id: 'grid-default',
  name: 'Grille générale',
  criteria: [
    { id: 'skills', label: 'Compétences techniques', weight: 3 },
    { id: 'experience', label: 'Expérience', weight: 2 },
    { id: 'behaviour', label: 'Aptitudes comportementales', weight: 2 },
    { id: 'motivation', label: 'Motivation', weight: 1 },
  ],
};

export function assertValidGrid(grid: Omit<EvaluationGrid, 'id'>): void {
  if (!grid.name.trim()) throw validation('Nommez la grille');
  if (!grid.criteria.length) throw validation('Une grille a au moins un critère');
  if (grid.criteria.some((c) => !c.label.trim())) throw validation('Chaque critère a un intitulé');
  if (grid.criteria.some((c) => !Number.isFinite(c.weight) || c.weight <= 0)) {
    throw validation('Le poids d’un critère est strictement positif');
  }
  if (new Set(grid.criteria.map((c) => c.id)).size !== grid.criteria.length) {
    throw validation('Critère en double');
  }
}

/**
 * Personne n'évalue sa propre candidature ni une offre où il concourt, et une
 * candidature close ou déjà en fonction ne se note plus.
 */
export function assertCanEvaluate(
  application: RecruitmentApplication,
  evaluatorId: string,
  applications: RecruitmentApplication[],
): void {
  if (application.stage === 'CLOSED' || application.stage === 'HIRED') {
    throw conflict('Cette candidature ne s’évalue plus');
  }
  const competing = applications.some((a) => a.offerKey === application.offerKey && a.employmentId === evaluatorId);
  if (competing) throw conflict('Un candidat à l’offre ne peut pas l’évaluer');
}

export function assertScores(grid: EvaluationGrid, scores: Record<string, number>): void {
  for (const { id, label } of grid.criteria) {
    const score = scores[id];
    if (!Number.isFinite(score) || score < 0 || score > SCORE_MAX) {
      throw validation(`Notez « ${label} » de 0 à ${SCORE_MAX}`);
    }
  }
}

export const weightedScore = (grid: EvaluationGrid, scores: Record<string, number>): number =>
  grid.criteria.reduce((sum, c) => sum + scores[c.id] * c.weight, 0) /
  grid.criteria.reduce((sum, c) => sum + c.weight, 0);

export interface RankedApplication {
  application: RecruitmentApplication;
  /** Moyenne des évaluateurs, au centième. */
  score: number;
  evaluators: number;
  /** Les ex aequo partagent leur rang. */
  rank: number;
}

/** Classement des candidatures évaluées d'une offre ; les closes en sortent. */
export function ranking(
  offer: OfferGrid,
  applications: RecruitmentApplication[],
  scorecards: Scorecard[],
): RankedApplication[] {
  const scored = applications
    .filter((a) => a.offerKey === offer.offerKey && a.stage !== 'CLOSED')
    .flatMap((application) => {
      const own = scorecards.filter((e) => e.applicationKey === application.key);
      if (!own.length) return [];
      const mean = own.reduce((sum, e) => sum + weightedScore(offer.grid, e.scores), 0) / own.length;
      return [{ application, score: Math.round(mean * 100) / 100, evaluators: own.length }];
    })
    .sort((a, b) => b.score - a.score);
  return scored.map((row) => ({ ...row, rank: scored.findIndex((other) => other.score === row.score) + 1 }));
}
