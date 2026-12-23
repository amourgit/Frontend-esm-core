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
  /** Heures supplémentaires : +25 % jour, +50 % nuit (21h–6h) et week-end. */
  overtimeDayRate: 0.25,
  overtimeNightWeekendRate: 0.5,
  nightStartHour: 21,
  nightEndHour: 6,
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

/**
 * Durée maximale d'un CDD au Gabon : 24 mois renouvellement inclus.
 * `derogationApproved` simule la dérogation administrative prévue par la loi.
 */
export function assertContractDuration(
  contractType: 'CDI' | 'CDD' | 'STAGE' | 'INTERIM' | 'CONTRACTOR',
  startDate: DateOnly,
  endDate: DateOnly | null,
  derogationApproved = false,
): void {
  if (contractType !== 'CDD' || endDate === null) return;
  const months = monthsBetween(startDate, endDate);
  if (months > GABON_LABOR_RULES.cddMaxMonths && !derogationApproved) {
    throw validation(
      `Un CDD ne peut excéder ${GABON_LABOR_RULES.cddMaxMonths} mois (renouvellement inclus) sans dérogation`,
    );
  }
}
