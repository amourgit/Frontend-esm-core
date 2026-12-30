// Notifications dans l'application et échéances à relancer. Aucun envoi externe sans serveur.
import { addDays, type DateOnly } from '../dates';
import type { MobilityState } from './model';

export interface MobilityNotification {
  id: string;
  recipientEmploymentId: string;
  caseId?: string;
  postingId?: string;
  message: string;
  createdAt: string;
  readAt?: string;
}

export type ReminderKind = 'STEP_OVERDUE' | 'TAKE_OFFICE' | 'RETURN_DUE' | 'ENDING_SOON' | 'POSTING_CLOSING';

export interface Reminder {
  kind: ReminderKind;
  date: DateOnly;
  caseId?: string;
  postingId?: string;
  /** Personne à relancer, s'il y en a une désignée. */
  recipient: string | null;
}

/** Calculées à la consultation : rien ne tourne en arrière-plan. */
export function reminders(state: MobilityState, today: DateOnly): Reminder[] {
  const horizon = addDays(today, state.config.reminderDays);
  const found: Reminder[] = [];
  for (const c of state.cases) {
    if (c.status === 'IN_REVIEW') {
      const step = state.steps.find((s) => s.caseId === c.id && s.round === c.round && s.order === c.currentStep);
      if (step?.dueDate && step.dueDate < today) {
        found.push({ kind: 'STEP_OVERDUE', date: step.dueDate, caseId: c.id, recipient: step.approverEmploymentId });
      }
    } else if (c.status === 'DECIDED' && c.effectiveDate <= today) {
      found.push({ kind: 'TAKE_OFFICE', date: c.effectiveDate, caseId: c.id, recipient: null });
    } else if (c.status === 'IN_FORCE' && c.plannedEndDate && c.plannedEndDate <= horizon) {
      const kind = c.plannedEndDate < today ? 'RETURN_DUE' : 'ENDING_SOON';
      found.push({ kind, date: c.plannedEndDate, caseId: c.id, recipient: c.employmentId });
    }
  }
  for (const p of state.postings) {
    if (p.status === 'OPEN' && p.closesOn <= horizon) {
      found.push({ kind: 'POSTING_CLOSING', date: p.closesOn, postingId: p.id, recipient: null });
    }
  }
  return found.sort((a, b) => a.date.localeCompare(b.date));
}
