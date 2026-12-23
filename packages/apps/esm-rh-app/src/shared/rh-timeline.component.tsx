import React from 'react';
import { useTranslation } from 'react-i18next';
import type { TimelineEntry, TimelineEntryKind } from '../domain/hr';
import { formatDate } from './format';

const KIND_LABEL_KEYS: Record<TimelineEntryKind, string> = {
  'employment-start': 'rhTimelineEmploymentStart',
  'employment-end': 'rhTimelineEmploymentEnd',
  'assignment-start': 'rhTimelineAssignmentStart',
  'assignment-end': 'rhTimelineAssignmentEnd',
  'mandate-start': 'rhTimelineMandateStart',
  'mandate-end': 'rhTimelineMandateEnd',
};

/** Frise chronologique verticale : emplois, affectations et mandats. */
export function RhTimeline({ entries }: { entries: TimelineEntry[] }) {
  const { t } = useTranslation();
  if (entries.length === 0) return null;
  return (
    <ol className="relative ml-3 space-y-4 border-l border-border pl-6">
      {entries.map((entry) => (
        <li key={entry.id} className="relative">
          <span className="absolute -left-[1.9rem] top-1 h-2.5 w-2.5 rounded-full bg-primary" aria-hidden />
          <p className="text-sm font-medium">{t(KIND_LABEL_KEYS[entry.kind])}</p>
          <p className="text-xs text-muted-foreground">
            {formatDate(entry.date)} · {entry.label}
          </p>
        </li>
      ))}
    </ol>
  );
}
