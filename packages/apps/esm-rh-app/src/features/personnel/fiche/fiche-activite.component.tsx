import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Calendar, FileText } from 'lucide-react';
import { formatDate } from '../../../shared/format';
import { RhEmpty } from '../../../shared/rh-page-state';
import type { RhRecordRow } from './use-records';
import { FicheSection } from './fiche-section.component';

const MAX_ITEMS = 6;

interface ActivityItem {
  id: string;
  icon: 'document' | 'leave';
  label: string;
  date?: string;
  value: string;
}

/** Fil d'activité RH de la personne : documents et congés, du plus récent au plus ancien. */
export function FicheActivite({ conges, documents }: { conges: RhRecordRow[]; documents: RhRecordRow[] }) {
  const { t } = useTranslation();

  const items = useMemo<ActivityItem[]>(() => {
    const merged: ActivityItem[] = [
      ...documents.map((row) => ({ id: `doc-${row.id}`, icon: 'document' as const, ...row })),
      ...conges.map((row) => ({ id: `leave-${row.id}`, icon: 'leave' as const, ...row })),
    ];
    return merged.sort((a, b) => (b.date ?? '').localeCompare(a.date ?? '')).slice(0, MAX_ITEMS);
  }, [conges, documents]);

  return (
    <FicheSection title={t('rhFicheActivity')}>
      {items.length === 0 ? (
        <RhEmpty title={t('rhCommonEmpty')} />
      ) : (
        <ul className="flex flex-col gap-1">
          {items.map((item) => (
            <li key={item.id} className="flex items-start gap-3 rounded-lg px-2 py-1.5">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted-foreground">
                {item.icon === 'document' ? <FileText className="h-3.5 w-3.5" /> : <Calendar className="h-3.5 w-3.5" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm text-foreground">{item.label}</span>
                <span className="block text-xs text-muted-foreground">
                  {item.value}
                  {item.date ? ` · ${formatDate(item.date)}` : ''}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </FicheSection>
  );
}
