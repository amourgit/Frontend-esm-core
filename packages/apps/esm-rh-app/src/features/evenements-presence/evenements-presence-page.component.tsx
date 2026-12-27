import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  LogIn,
  LogOut,
  MonitorSmartphone,
  Search,
  TriangleAlert,
  UserRound,
} from 'lucide-react';
import { Badge, Button, Input } from '@egen/ui-kit';
import type { AttendanceRecord } from '../../domain/attendance';
import type { PresenceEvent, PresenceSource, PresenceSourceKind } from '../../domain/presence';
import { todayDateOnly, type DateOnly } from '../../domain/dates';
import type { Employment, Person } from '../../domain/hr';
import { useRhAccess, useRhPorts } from '../../shared/rh-data.context';
import { formatDate } from '../../shared/format';
import { RhPage } from '../../shared/rh-page.component';
import { RhEmpty, RhError, RhForbidden, RhLoading } from '../../shared/rh-page-state';
import {
  buildPresenceFeed,
  buildRhLookups,
  filterPresenceFeed,
  presenceFeedSources,
  presenceFeedStats,
  type PresenceFeedItem,
} from '../../read-models';
import { Timeline } from './timeline.component';

interface EventsData {
  events: PresenceEvent[];
  sources: PresenceSource[];
  attendances: AttendanceRecord[];
  employments: Employment[];
  persons: Person[];
}

const SOURCE_ICONS: Record<PresenceSourceKind, React.ComponentType<{ className?: string }>> = {
  RECEPTION: UserRound,
  BADGE_READER: BadgeCheck,
  MOBILE: MonitorSmartphone,
  KIOSK: MonitorSmartphone,
  IMPORT: MonitorSmartphone,
};

function monthRange(month: string): { from: DateOnly; to: DateOnly } {
  const [year, mon] = month.split('-').map(Number);
  const lastDay = new Date(year, mon, 0).getDate();
  const pad = (value: number) => String(value).padStart(2, '0');
  return {
    from: `${year}-${pad(mon)}-01`,
    to: `${year}-${pad(mon)}-${pad(lastDay)}`,
  };
}

function shiftMonth(month: string, delta: number): string {
  const [year, mon] = month.split('-').map(Number);
  const value = new Date(year, mon - 1 + delta, 1);
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}`;
}

function PresenceEventCard({ event, day }: { event: PresenceFeedItem; day: DateOnly }) {
  const { t } = useTranslation();
  const SourceIcon = event.source ? SOURCE_ICONS[event.source.kind] : MonitorSmartphone;
  const isIn = event.kind === 'IN';
  const pending = event.status === 'RECORDED';
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-foreground/10 bg-card px-4 py-3 transition-colors hover:border-foreground/25">
      <div className="w-14 shrink-0 text-center">
        <div className="text-lg font-semibold tabular-nums leading-none">{event.time}</div>
        <div className="mt-1 text-[10px] uppercase tracking-wide text-muted-foreground">
          {formatDate(day).split('/').slice(0, 2).join('/')}
        </div>
      </div>

      <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted text-sm font-semibold">
        {event.photoUrl ? (
          <img src={event.photoUrl} alt={event.name} className="h-full w-full object-cover" />
        ) : (
          event.initials
        )}
      </div>

      <div className="min-w-40 flex-1">
        <Link to={`/rh/personnes/${event.personId}`} className="font-medium hover:underline">
          {event.name}
        </Link>
        {event.positionTitle && <div className="text-xs text-muted-foreground">{event.positionTitle}</div>}
        {event.recordedByName && (
          <div className="text-[11px] text-muted-foreground">
            {t('rhEventsRecordedBy', { name: event.recordedByName })}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={isIn ? 'default' : 'secondary'} className={isIn ? 'bg-emerald-600' : 'bg-sky-600'}>
          {isIn ? t('rhEventsArrival') : t('rhEventsDeparture')}
        </Badge>
        {event.lateArrival && (
          <Badge variant="outline" className="border-amber-500/50 text-amber-600">
            <TriangleAlert className="mr-1 h-3 w-3" />
            {t('rhEventsLateArrival')}
          </Badge>
        )}
        {event.earlyDeparture && (
          <Badge variant="outline" className="border-amber-500/50 text-amber-600">
            <TriangleAlert className="mr-1 h-3 w-3" />
            {t('rhEventsEarlyDeparture')}
          </Badge>
        )}
        {pending && (
          <Badge variant="outline" className="border-amber-500/50 text-amber-600">
            {t('rhEventsPendingConsolidation')}
          </Badge>
        )}
        {event.source && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-foreground/5 px-2.5 py-1 text-xs text-muted-foreground">
            <SourceIcon className="h-3.5 w-3.5" />
            {event.source.name}
            {event.source.location ? ` · ${event.source.location}` : ''}
          </span>
        )}
      </div>
    </div>
  );
}

export default function EvenementsPresencePage() {
  const { t } = useTranslation();
  const ports = useRhPorts();
  const access = useRhAccess();
  const allowed = access.can('view', 'temps');
  const [month, setMonth] = useState<string>(() => todayDateOnly().slice(0, 7));
  const [query, setQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<'all' | 'IN' | 'OUT'>('all');
  const [sourceFilter, setSourceFilter] = useState('all');

  const { from, to } = monthRange(month);

  const {
    data,
    error: loadError,
    isLoading,
  } = useSWR<EventsData>(allowed ? ['rh/evenements-presence', month] : null, async () => {
    const [events, sources, attendances, employments, persons] = await Promise.all([
      ports.repositories.presenceEvents.list({ page: 1, pageSize: 20000, from: `${from}T00:00`, to: `${to}T23:59` }),
      ports.repositories.presenceSources.list({ page: 1, pageSize: 100 }),
      ports.repositories.attendances.list({ from, to }),
      ports.repositories.employments.list({ page: 1, pageSize: 500 }),
      ports.repositories.persons.list({ page: 1, pageSize: 500 }),
    ]);
    return {
      events: events.items,
      sources: sources.items,
      attendances,
      employments: employments.items,
      persons: persons.items,
    };
  });

  // Consolidation : le read model croise événements → sources → emplois →
  // personnes → assiduité une seule fois ; la page ne fait que filtrer/afficher.
  const feed = useMemo<PresenceFeedItem[]>(() => {
    if (!data) return [];
    const lookups = buildRhLookups({ employments: data.employments, persons: data.persons });
    return buildPresenceFeed({
      events: data.events,
      sources: data.sources,
      attendances: data.attendances,
      lookups,
    });
  }, [data]);

  const sources = useMemo(() => (data ? presenceFeedSources(feed, data.sources) : []), [data, feed]);

  const filtered = useMemo(
    () => filterPresenceFeed(feed, { query, kind: kindFilter, sourceId: sourceFilter }),
    [feed, query, kindFilter, sourceFilter],
  );

  const stats = useMemo(() => presenceFeedStats(filtered), [filtered]);

  // Une étape de timeline par jour ayant au moins un événement filtré,
  // triées de la plus récente à la plus ancienne.
  const days = useMemo(() => {
    const byDay = new Map<DateOnly, PresenceFeedItem[]>();
    for (const event of filtered) {
      const day = event.at.slice(0, 10) as DateOnly;
      const list = byDay.get(day) ?? [];
      list.push(event);
      byDay.set(day, list);
    }
    return [...byDay.entries()].sort(([a], [b]) => (a < b ? 1 : -1)).map(([day, events]) => ({ day, events }));
  }, [filtered]);

  if (!allowed)
    return (
      <RhPage title={t('navPresenceEvents')} subtitle={t('navPresenceEventsDesc')}>
        <RhForbidden />
      </RhPage>
    );
  if (loadError)
    return (
      <RhPage title={t('navPresenceEvents')} subtitle={t('navPresenceEventsDesc')}>
        <RhError error={loadError} />
      </RhPage>
    );
  if (isLoading || !data)
    return (
      <RhPage title={t('navPresenceEvents')} subtitle={t('navPresenceEventsDesc')}>
        <RhLoading />
      </RhPage>
    );

  const currentMonth = todayDateOnly().slice(0, 7);
  const isCurrentMonth = month === currentMonth;

  return (
    <RhPage title={t('navPresenceEvents')} subtitle={t('navPresenceEventsDesc')}>
      {/* Barre de contrôle : navigation mois, recherche, filtres */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1 rounded-lg border border-foreground/15 bg-card p-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t('rhEventsPrevDay')}
            onClick={() => setMonth(shiftMonth(month, -1))}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <input
            type="month"
            value={month}
            onChange={(e) => e.target.value && setMonth(e.target.value)}
            className="bg-transparent px-2 py-1 text-sm font-medium outline-none"
            aria-label={t('rhEventsPickDay')}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t('rhEventsNextDay')}
            onClick={() => setMonth(shiftMonth(month, 1))}
            disabled={isCurrentMonth}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
          {!isCurrentMonth && (
            <Button type="button" variant="outline" size="sm" onClick={() => setMonth(currentMonth)}>
              {t('rhEventsToday')}
            </Button>
          )}
        </div>

        <div className="relative min-w-52 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('rhEventsSearch')}
            className="pl-9"
            aria-label={t('rhEventsSearch')}
          />
        </div>

        <div
          className="flex items-center gap-1 rounded-lg border border-foreground/15 bg-card p-1"
          role="group"
          aria-label={t('rhEventsKindFilter')}
        >
          {(['all', 'IN', 'OUT'] as const).map((kind) => (
            <button
              key={kind}
              type="button"
              onClick={() => setKindFilter(kind)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                kindFilter === kind ? 'bg-foreground text-background' : 'text-muted-foreground hover:bg-foreground/5'
              }`}
            >
              {kind === 'all' ? t('rhEventsAll') : kind === 'IN' ? t('rhEventsArrivals') : t('rhEventsDepartures')}
            </button>
          ))}
        </div>

        <select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value)}
          className="rounded-lg border border-foreground/15 bg-card px-3 py-2 text-sm outline-none"
          aria-label={t('rhEventsSourceFilter')}
        >
          <option value="all">{t('rhEventsAllSources')}</option>
          {sources.map((source) => (
            <option key={source.id} value={source.id}>
              {source.name}
            </option>
          ))}
        </select>
      </div>

      {/* Statistiques de la période filtrée */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: t('rhEventsArrivals'), value: stats.arrivals, icon: LogIn, tone: 'text-emerald-600' },
          { label: t('rhEventsDepartures'), value: stats.departures, icon: LogOut, tone: 'text-sky-600' },
          { label: t('rhEventsPeople'), value: stats.people, icon: UserRound, tone: 'text-foreground' },
          { label: t('rhEventsSources'), value: stats.sources, icon: MonitorSmartphone, tone: 'text-foreground' },
        ].map(({ label, value, icon: Icon, tone }) => (
          <div key={label} className="flex items-center gap-3 rounded-xl border border-foreground/10 bg-card px-4 py-3">
            <Icon className={`h-5 w-5 ${tone}`} />
            <div>
              <div className="text-xl font-semibold leading-none">{value}</div>
              <div className="mt-1 text-xs text-muted-foreground">{label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Timeline : une étape par jour */}
      {days.length === 0 ? (
        <RhEmpty title={t('rhEventsEmpty')} />
      ) : (
        <Timeline
          data={days.map(({ day, events }) => ({
            title: `${formatDate(day)} · ${events.length}`,
            content: (
              <ol className="space-y-3">
                <AnimatePresence initial={false}>
                  {events.map((event, index) => (
                    <motion.li
                      key={event.id}
                      layout
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      transition={{ delay: Math.min(index * 0.015, 0.3), duration: 0.25 }}
                    >
                      <PresenceEventCard event={event} day={day} />
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ol>
            ),
          }))}
        />
      )}
    </RhPage>
  );
}
