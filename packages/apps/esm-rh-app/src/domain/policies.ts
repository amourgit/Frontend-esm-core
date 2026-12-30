import type { ContractTypeDef } from './contract-types';
import { isDateOnly, type DateOnly } from './dates';
import { validation } from './errors';

// -----------------------------------------------------------------------------
// Journal d'audit — « qui, quoi, quand, pourquoi » (§2, §4, §5, §9 du rapport)
// -----------------------------------------------------------------------------

export interface AuditEvent {
  id: string;
  at: string; // horodatage YYYY-MM-DDTHH:MM
  /** Emploi de l'auteur de l'action ; null = système. */
  actorEmploymentId?: string | null;
  action: string; // 'person.create', 'leave.validate', ...
  entityType: string; // 'person', 'employment', 'leave-request', ...
  entityId: string;
  /** Résumé lisible, sans données personnelles sensibles. */
  summary: string;
}

export function assertAuditEvent(event: Pick<AuditEvent, 'action' | 'entityType' | 'entityId' | 'summary'>): void {
  if (!event.action.trim()) throw validation('action requise');
  if (!event.entityType.trim()) throw validation('entityType requis');
  if (!event.entityId.trim()) throw validation('entityId requis');
  if (!event.summary.trim()) throw validation('summary requis');
}

// -----------------------------------------------------------------------------
// Règles gabonaises paramétrées (deep-research §3.1)
//   Valeurs issues du Code du travail (loi n°022/2021) — elles restent des
//   constantes de référence ; la politique effective reste configurable par
//   entité via les catalogues (types de congé, fériés, horaires).
// -----------------------------------------------------------------------------

export const GABON_LABOR_RULES = {
  /** Durée légale : 40 h/semaine, 8 h/jour. */
  weeklyHours: 40,
  dailyHours: 8,
  /** CDD : 2 ans renouvellement inclus, sauf dérogation. */
  cddMaxMonths: 24,
  /** Congés payés : 2 jours ouvrables par mois de travail effectif. */
  paidLeaveDaysPerMonth: 2,
  /** Congé maternité : 14 semaines (6 avant + 8 après). */
  maternityWeeks: 14,
  /** Jours fériés légaux : 16 par an. */
  publicHolidaysPerYear: 16,
  /** Repos hebdomadaire : 24 h consécutives. */
  weeklyRestHours: 24,
  /** Déclaration d'accident du travail à la CNSS : 2 jours. */
  workAccidentDeclarationDays: 2,
} as const;

export function monthsBetween(startDate: DateOnly, endDate: DateOnly): number {
  if (!isDateOnly(startDate) || !isDateOnly(endDate) || endDate <= startDate) return 0;
  const [sy, sm] = startDate.split('-').map(Number);
  const [ey, em] = endDate.split('-').map(Number);
  return (ey - sy) * 12 + (em - sm);
}

/** Limite de durée du type de contrat ; `derogationApproved` simule une dérogation. */
/**
 * Terme d'un contrat à l'embauche : un CDI n'en a pas ; un contrat à durée limitée
 * porte une date de fin, ou le motif d'un terme incertain.
 */
export function assertContractTerm(contractType: ContractTypeDef, endDate: DateOnly | null, termReason?: string): void {
  const { code, label, maxMonths } = contractType;
  if (code === 'CDI' && endDate) throw validation('Un CDI n’a pas de date de fin');
  if (maxMonths && !endDate && !termReason) {
    throw validation(`Contrat « ${label} » : précisez le terme, ou le motif d’un terme incertain`);
  }
}

export function assertContractDuration(
  contractType: ContractTypeDef,
  startDate: DateOnly,
  endDate: DateOnly | null,
  derogationApproved = false,
): void {
  const { maxMonths, label } = contractType;
  if (!maxMonths || endDate === null || derogationApproved) return;
  if (monthsBetween(startDate, endDate) > maxMonths) {
    throw validation(`Un contrat « ${label} » ne peut excéder ${maxMonths} mois sans dérogation`);
  }
}
