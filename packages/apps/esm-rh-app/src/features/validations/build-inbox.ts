import type { ExpenseClaim } from '../../domain/admin';
import type { AttendanceRequest, OvertimeRequest } from '../../domain/attendance';
import type { LeaveRequest } from '../../domain/leave';
import type { SteppedRequest } from '../../domain/workflow';

export type InboxKind = 'leave' | 'expense' | 'attendance' | 'overtime';

export interface InboxItem extends SteppedRequest {
  id: string;
  kind: InboxKind;
  employmentId: string;
  date: string;
  detail: string;
  reason?: string;
}

export interface InboxSources {
  leave: LeaveRequest[];
  expenses: ExpenseClaim[];
  attendance: AttendanceRequest[];
  overtime: OvertimeRequest[];
}

/**
 * Tout ce qui attend une décision de `me`. Les étapes sans valideur désigné ne
 * sont montrées qu’aux gestionnaires (`unassigned`) ; jamais mes propres demandes.
 */
export function buildInbox(sources: InboxSources, me: string, unassigned: boolean): InboxItem[] {
  const items: InboxItem[] = [
    ...sources.leave
      .filter((r) => r.status === 'PENDING')
      .map((r) => ({ ...r, kind: 'leave' as const, date: r.fromDate, detail: `${r.totalDays} j` })),
    ...sources.expenses
      .filter((r) => r.status === 'SUBMITTED')
      .map((r) => ({ ...r, kind: 'expense' as const, date: r.incurredAt, detail: `${r.amount} ${r.currency}`, reason: r.label })),
    ...sources.attendance
      .filter((r) => r.status === 'PENDING')
      .map((r) => ({ ...r, kind: 'attendance' as const, detail: '' })),
    ...sources.overtime
      .filter((r) => r.status === 'PENDING')
      .map((r) => ({ ...r, kind: 'overtime' as const, detail: `${r.minutes} min` })),
  ];
  return items
    .filter((r) => r.employmentId !== me && (r.approverEmploymentId === me || (!r.approverEmploymentId && unassigned)))
    .sort((a, b) => a.date.localeCompare(b.date));
}
