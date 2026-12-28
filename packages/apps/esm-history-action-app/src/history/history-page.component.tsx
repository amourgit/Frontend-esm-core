import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { AnimatePresence, motion } from 'framer-motion';
import { History, Search, X } from 'lucide-react';
import { Badge, Input } from '@egen/ui-kit';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import type { ActionCategory, ActionStatus, HistoryAction } from '../data/history';
import { listHistoryActions, listHistoryApps } from '../data/repository';
import { ActionCard } from './action-card.component';
import { CATEGORY_ORDER, STATUS_ORDER, dayKey, formatDay } from './format';
import styles from './history.module.css';

// =============================================================================
//  HISTORY PAGE — timeline complète des actions du compte courant
// =============================================================================

interface DayGroup {
  key: string;
  label: string;
  actions: HistoryAction[];
}

function groupByDay(actions: HistoryAction[]): DayGroup[] {
  const groups = new Map<string, HistoryAction[]>();
  for (const action of actions) {
    const key = dayKey(action.meta.occurredAt);
    const bucket = groups.get(key);
    if (bucket) bucket.push(action);
    else groups.set(key, [action]);
  }
  return [...groups.entries()].map(([key, items]) => ({
    key,
    label: formatDay(items[0]!.meta.occurredAt),
    actions: items,
  }));
}

export function HistoryPage() {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [appId, setAppId] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');

  const { data: actions, error, isLoading } = useSWR('history-actions', listHistoryActions);
  const apps = useMemo(() => listHistoryApps(actions ?? []), [actions]);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return (actions ?? []).filter((action) => {
      const { meta, details } = action;
      if (appId && meta.app.id !== appId) return false;
      if (category && meta.category !== category) return false;
      if (status && meta.status !== status) return false;
      if (needle) {
        const haystack = [
          meta.action,
          meta.actionLabel,
          meta.app.name,
          meta.actor.name,
          details?.summary,
          details?.target?.label,
          details?.target?.id,
          meta.requestId,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(needle)) return false;
      }
      return true;
    });
  }, [actions, search, appId, category, status]);

  const days = useMemo(() => groupByDay(filtered), [filtered]);
  const activeFilters = [appId, category, status, search.trim()].filter(Boolean).length;

  const resetFilters = () => {
    setSearch('');
    setAppId('');
    setCategory('');
    setStatus('');
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6">
      {/* En-tête */}
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <History className="h-5 w-5" />
            </span>
            <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">{t('historyTitle')}</h1>
          </div>
          <p className="mt-1.5 text-sm text-muted-foreground">{t('historySubtitle')}</p>
        </div>
        <Badge variant="outline" className="text-xs">
          {t('historyCount', { count: filtered.length })}
        </Badge>
      </header>

      {/* Filtres */}
      <div className="mb-6 flex flex-wrap items-center gap-2.5 rounded-2xl border border-border bg-card/60 p-3">
        <div className="relative min-w-52 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t('historySearchPlaceholder')}
            className="pl-9"
            aria-label={t('historySearchPlaceholder')}
          />
        </div>
        <NativeSelect
          value={appId}
          onChange={(event) => setAppId(event.target.value)}
          aria-label={t('historyFilterApp')}
          wrapperClassName="w-44"
        >
          <NativeSelectOption value="">{t('historyFilterAppAll')}</NativeSelectOption>
          {apps.map((app) => (
            <NativeSelectOption key={app.id} value={app.id}>
              {app.name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <NativeSelect
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          aria-label={t('historyFilterCategory')}
          wrapperClassName="w-44"
        >
          <NativeSelectOption value="">{t('historyFilterCategoryAll')}</NativeSelectOption>
          {CATEGORY_ORDER.map((item) => (
            <NativeSelectOption key={item} value={item}>
              {t(`historyCategory_${item}`)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <NativeSelect
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          aria-label={t('historyFilterStatus')}
          wrapperClassName="w-40"
        >
          <NativeSelectOption value="">{t('historyFilterStatusAll')}</NativeSelectOption>
          {STATUS_ORDER.map((item) => (
            <NativeSelectOption key={item} value={item}>
              {t(`historyStatus_${item}`)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        {activeFilters > 0 ? (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
            {t('historyResetFilters')}
          </button>
        ) : null}
      </div>

      {/* Timeline */}
      {isLoading ? (
        <div className={styles.empty}>{t('historyLoading')}</div>
      ) : error ? (
        <div className={styles.empty}>{t('historyError')}</div>
      ) : days.length === 0 ? (
        <div className={styles.empty}>{t('historyEmpty')}</div>
      ) : (
        <AnimatePresence mode="popLayout">
          {days.map((day) => (
            <motion.section
              key={day.key}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              <div className={styles['day-separator']}>
                <span className={styles['day-label']}>{day.label}</span>
              </div>
              <ul className={styles.timeline}>
                {day.actions.map((action, index) => (
                  <ActionCard key={action.meta.id} action={action} index={index} />
                ))}
              </ul>
            </motion.section>
          ))}
        </AnimatePresence>
      )}
    </div>
  );
}
