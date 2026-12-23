import dayjs from 'dayjs';
import type { DateOnly } from '../domain/dates';

export function formatDate(value?: DateOnly | null, fallback = '—'): string {
  if (!value) return fallback;
  const parsed = dayjs(value);
  return parsed.isValid() ? parsed.format('DD/MM/YYYY') : value;
}

export function formatDateTime(value?: string | null, fallback = '—'): string {
  if (!value) return fallback;
  const parsed = dayjs(value);
  return parsed.isValid() ? parsed.format('DD/MM/YYYY HH:mm') : value;
}

export function formatFte(value: number): string {
  return `${Math.round(value * 100)} %`;
}
