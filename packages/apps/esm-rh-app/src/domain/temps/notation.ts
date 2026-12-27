// Saisie compacte : « 22:00-02:00, 02:00-02:30:BREAK, 02:30-06:00 » et « MAT,MAT,-,- ».
import { validation } from '../errors';
import { formatMinute, parseMinute, type DayTemplate, type Segment } from './model';

const SEGMENT = /^([01]\d|2[0-3]):([0-5]\d)\s*-\s*([01]\d|2[0-3]):([0-5]\d)(?::([A-Z_]+))?$/;

/** Les heures qui reculent passent au lendemain. */
export function parseSegments(text: string, defaultNature = 'WORK'): Segment[] {
  let previousEnd = 0;
  return text
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const match = SEGMENT.exec(part);
      if (!match) throw validation(`Segment illisible : « ${part} » (attendu HH:MM-HH:MM ou HH:MM-HH:MM:NATURE)`);
      let start = parseMinute(`${match[1]}:${match[2]}`);
      let end = parseMinute(`${match[3]}:${match[4]}`);
      while (start < previousEnd) start += 1440;
      while (end <= start) end += 1440;
      previousEnd = end;
      return { start, end, nature: match[5] ?? defaultNature };
    });
}

export function formatSegments(segments: Segment[]): string {
  return segments
    .map((s) => `${formatMinute(s.start)}-${formatMinute(s.end)}${s.nature === 'WORK' ? '' : `:${s.nature}`}`)
    .join(', ');
}

export function parsePositions(text: string, templates: DayTemplate[]): (string | null)[] {
  return text
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((code) => {
      if (code === '-') return null;
      const template = templates.find((t) => t.code === code);
      if (!template) throw validation(`Gabarit inconnu : ${code}`);
      return template.id;
    });
}

export function formatPositions(positions: (string | null)[], templates: DayTemplate[]): string {
  return positions.map((id) => (id === null ? '-' : (templates.find((t) => t.id === id)?.code ?? id))).join(',');
}

/** Résumé d'une journée : de la première à la dernière heure. */
export function daySummary(segments: Segment[]): string {
  if (!segments.length) return '';
  return `${formatMinute(segments[0].start)}–${formatMinute(segments[segments.length - 1].end)}`;
}
