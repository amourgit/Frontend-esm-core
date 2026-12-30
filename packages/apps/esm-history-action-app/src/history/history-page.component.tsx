import React, { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { AnimatePresence, motion } from 'framer-motion';
import { History, Search, X } from 'lucide-react';
import { Badge, Input } from '@egen/ui-kit';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import type { ActionCategory, ActionStatus, HistoryAction } from '../data/history';
import { listHistoryActions, listHistoryApps } from '../data/repository';
import { ActionCard } from './action-card.component';
import { Timeline } from './timeline.component';
import { CATEGORY_ORDER, STATUS_ORDER, dayKey, formatDayShort, formatTime } from './format';
import styles from './history.module.css';

// =============================================================================
//  HISTORY PAGE — timeline complète des actions du compte courant
//
//  Présentation : le même fil d'étapes que la page « Événements de présence »
//  (une étape par jour, titre sticky, ligne de progression au scroll) — les
//  actions de chaque jour sont les cartes dépliables `ActionCard`.
// =============================================================================

interface DayGroup {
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
  // Tri décroissant par jour : les actions arrivent déjà triées récent →
  // ancien, on ordonne les groupes par clé jour décroissante.
  return [...groups.entries()].sort(([a], [b]) => (a < b ? 1 : -1)).map(([, items]) => ({ actions: items }));
}

/** Indicateur miniature du bilan jour : libellé discret + valeur, sans fond. */
function BilanItem({
  label,
  value,
  danger,
  title,
}: {
  label: string;
  value: string;
  danger?: boolean;
  title?: string;
}) {
  return (
    <div className="min-w-0" title={title}>
      <div className="text-[9px] font-medium tracking-wide text-muted-foreground uppercase">{label}</div>
      <div className={`truncate text-xs font-semibold tabular-nums ${danger ? 'text-destructive' : 'text-foreground'}`}>
        {value}
      </div>
    </div>
  );
}

export function HistoryPage() {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [appId, setAppId] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  // Conteneur scrollable de la page (colonne à scroll interne du shell) : la
  // progression de la timeline suit ce scroll, avec repli sur la fenêtre.
  const mainRef = useRef<HTMLDivElement>(null);
  const scrollRef = useMemo(() => {
    let resolved: HTMLDivElement | null = null;
    return {
      get current() {
        if (resolved) return resolved;
        let el = mainRef.current?.parentElement ?? null;
        while (el) {
          const overflowY = getComputedStyle(el).overflowY;
          if ((overflowY === 'auto' || overflowY === 'scroll') && el.scrollHeight > el.clientHeight + 4) {
            resolved = el as HTMLDivElement;
            return resolved;
          }
          el = el.parentElement;
        }
        return null;
      },
    };
  }, []);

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
          meta.pageUrl,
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
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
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

      {/* Timeline : une étape par jour (fil à progression, comme la page
          « Événements de présence ») */}
      {isLoading ? (
        <div className={styles.empty}>{t('historyLoading')}</div>
      ) : error ? (
        <div className={styles.empty}>{t('historyError')}</div>
      ) : days.length === 0 ? (
        <div className={styles.empty}>{t('historyEmpty')}</div>
      ) : (
        <div ref={mainRef} className="min-w-0">
          <Timeline
            scrollContainer={scrollRef}
            data={days.map(({ actions: dayActions }) => {
              const first = dayActions[dayActions.length - 1]!;
              const last = dayActions[0]!;
              const errors = dayActions.filter(
                (action) => action.meta.status === 'error' || action.meta.status === 'denied',
              ).length;
              const appCount = new Set(dayActions.map((action) => action.meta.app.id)).size;
              return {
                title: `${formatDayShort(first.meta.occurredAt)} · ${dayActions.length}`,
                aside: (
                  <div className="mt-6 grid grid-cols-2 gap-x-5 gap-y-2">
                    <BilanItem label={t('historyDayActions')} value={String(dayActions.length)} />
                    <BilanItem label={t('historyDayErrors')} value={String(errors)} danger={errors > 0} />
                    <BilanItem label={t('historyDayApps')} value={String(appCount)} />
                    <BilanItem
                      label={t('historyDayFirst')}
                      value={`${formatTime(first.meta.occurredAt)} · ${first.meta.app.name}`}
                    />
                    <BilanItem
                      label={t('historyDayLast')}
                      value={`${formatTime(last.meta.occurredAt)} · ${last.meta.app.name}`}
                    />
                  </div>
                ),
                content: (
                  <ol className="space-y-3">
                    <AnimatePresence initial={false}>
                      {dayActions.map((action, index) => (
                        <motion.li
                          key={action.meta.id}
                          layout
                          initial={{ opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.96 }}
                          transition={{ delay: Math.min(index * 0.015, 0.3), duration: 0.25 }}
                        >
                          <ActionCard action={action} />
                        </motion.li>
                      ))}
                    </AnimatePresence>
                  </ol>
                ),
              };
            })}
          />
        </div>
      )}
    </div>
  );
}
