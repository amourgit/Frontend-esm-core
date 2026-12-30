// Étapes humaines d'un circuit : qui décide, et ce que vaut sa réponse.
import { addDays, type DateOnly } from '../dates';

/** Un avis ou un entretien n'arrête pas le dossier ; un accord ou une validation défavorable le rejette. */
export type StepKind = 'OPINION' | 'INTERVIEW' | 'CONSENT' | 'APPROVAL';
export type StepOutcome = 'FAVOURABLE' | 'UNFAVOURABLE' | 'RETURNED';

export const dueOn = (from: DateOnly, slaDays?: number): DateOnly | undefined =>
  slaDays ? addDays(from, slaDays) : undefined;

/**
 * Valideur d'une étape : personne ne se valide soi-même. Sans valideur (`null`),
 * l'étape reste ouverte aux gestionnaires, elle n'est jamais sautée.
 */
export const excludingSubject = (approver: string | null, subject: string): string | null =>
  approver === subject ? null : approver;

export interface StepDecisionContext {
  kind: StepKind;
  /** Personne concernée par le dossier. */
  subject: string;
  requestedBy: string | null;
  approver: string | null;
  /** L'étape est l'accord de la personne concernée elle-même. */
  ownConsent: boolean;
}

/** Personne ne décide de son propre dossier, hors accord personnel ; l'initiateur ne le valide pas. */
export function canDecide(step: StepDecisionContext, actor: string): boolean {
  if (step.ownConsent) return actor === step.subject;
  if (actor === step.subject) return false;
  if (step.kind === 'APPROVAL' && actor === step.requestedBy) return false;
  return step.approver === null || step.approver === actor;
}

export const rejectsCase = (kind: StepKind, outcome: StepOutcome): boolean =>
  outcome === 'UNFAVOURABLE' && (kind === 'APPROVAL' || kind === 'CONSENT');
