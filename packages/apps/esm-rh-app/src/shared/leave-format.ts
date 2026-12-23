import { formatDate } from './format';
import type { LeaveRequestStatus } from '../domain/leave';

export function leaveStatusVariant(status: LeaveRequestStatus): 'secondary' | 'outline' | 'destructive' | 'default' {
  switch (status) {
    case 'APPROVED':
      return 'secondary';
    case 'REJECTED':
      return 'destructive';
    case 'PENDING':
      return 'default';
    default:
      return 'outline';
  }
}

export function formatLeaveDays(days: number): string {
  return Number.isInteger(days) ? String(days) : days.toFixed(1).replace('.', ',');
}

export function formatLeaveRange(fromDate: string, toDate: string): string {
  return `${formatDate(fromDate)} → ${formatDate(toDate)}`;
}
