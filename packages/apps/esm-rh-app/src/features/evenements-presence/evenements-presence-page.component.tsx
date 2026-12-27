import React, { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import useSWR from 'swr';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BadgeCheck,
  Briefcase,
  CalendarRange,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  LogIn,
  LogOut,
  MonitorSmartphone,
  Search,
  TriangleAlert,
  UserRound,
} from 'lucide-react';
import { Badge, Button, HomePictogram, Input, PageHeader, PageHeaderContent } from '@egen/ui-kit';
import { InteractiveCard } from '@egen/ui-kit/components/layout/interactive-card';
import {
  FilterBar,
  createFilterPredicate,
  useFilterSchema,
  type Filter,
  type FilterSchema,
} from '@egen/ui-kit/internal';
import { ChapterScrubber, type Chapter } from '@egen/ui-kit/components/navigation/chapter-scrubber';
import { RhRoleSwitcher } from '../../shared/role-switcher.component';
import { EvenementsLayout } from './evenements-layout.component';
import type { AttendanceRecord } from '../../domain/attendance';
import type { PresenceEvent, PresenceSource, PresenceSourceKind } from '../../domain/presence';
import { todayDateOnly, type DateOnly } from '../../domain/dates';
import type { Employment, Person } from '../../domain/hr';
import type { TimeData } from '../../domain/temps/model';
import { useRhAccess, useRhPorts } from '../../shared/rh-data.context';
import { formatDate } from '../../shared/format';
import { RhPage } from '../../shared/rh-page.component';
import { RhEmpty, RhError, RhForbidden, RhLoading } from '../../shared/rh-page-state';
import {
  buildPresenceFeed,
  buildRhLookups,
  filterPresenceFeed,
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
  time: TimeData;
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

/** Heure `HH` d'un item du flux (`time` = `HH:MM`), pour les rails horaires. */
function hourOf(item: PresenceFeedItem): number {
  return Number(item.time.slice(0, 2));
}

/**
 * Schéma du filtre avancé (FilterBar) — traduit, une entrée par critère
 * métier des événements. `sources` vient des données chargées.
 */
function buildEventsFilterSchema(t: TFunction, sources: PresenceSource[]): FilterSchema {
  return {
    fields: [
      {
        id: 'kind',
        label: t('rhEventsKindFilter'),
        type: 'select',
        icon: <Clock className="h-3.5 w-3.5" />,
        options: [
          { value: 'IN', label: t('rhEventsArrival') },
          { value: 'OUT', label: t('rhEventsDeparture') },
        ],
      },
      {
        id: 'source',
        label: t('rhEventsSourceFilter'),
        type: 'select',
        icon: <MonitorSmartphone className="h-3.5 w-3.5" />,
        options: sources.map((source) => ({ value: source.id, label: source.name })),
      },
      {
        id: 'alert',
        label: t('rhEventsFAlert'),
        type: 'boolean',
        icon: <TriangleAlert className="h-3.5 w-3.5" />,
      },
      {
        id: 'position',
        label: t('rhEventsFPosition'),
        type: 'text',
        icon: <Briefcase className="h-3.5 w-3.5" />,
      },
      {
        id: 'recordedBy',
        label: t('rhEventsFRecordedBy'),
        type: 'text',
        icon: <UserRound className="h-3.5 w-3.5" />,
      },
      {
        id: 'date',
        label: t('rhEventsFDate'),
        type: 'date',
        icon: <CalendarRange className="h-3.5 w-3.5" />,
      },
    ],
  };
}

/** Accesseur `getValue` du moteur de filtres : un champ = une propriété de l'item. */
function getPresenceEventFieldValue(item: PresenceFeedItem, fieldId: string): unknown {
  switch (fieldId) {
    case 'kind':
      return item.kind;
    case 'source':
      return item.source?.id ?? '';
    case 'alert':
      return item.lateArrival || item.earlyDeparture || item.status === 'RECORDED';
    case 'position':
      return item.positionTitle ?? '';
    case 'recordedBy':
      return item.recordedByName ?? '';
    case 'date':
      return item.at;
    default:
      return undefined;
  }
}

/**
 * Menu contextuel de l'événement — entièrement géré côté consommateur :
 * la carte ne fait qu'ouvrir/fermer le conteneur, le contenu et ses états
 * (ici l'état « copié ») appartiennent à ce composant.
 */
function PresenceEventMenu({ event }: { event: PresenceFeedItem }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);

  const copyName = () => {
    void navigator.clipboard?.writeText(event.name);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="w-52 overflow-hidden rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-lg">
      <button
        type="button"
        onClick={() => navigate(`/rh/personnes/${event.personId}`)}
        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-accent"
      >
        <UserRound className="h-4 w-4 text-muted-foreground" />
        {t('rhEventsMenuViewProfile')}
      </button>
      <button
        type="button"
        onClick={copyName}
        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-accent"
      >
        {copied ? <Check className="h-4 w-4 text-success-500" /> : <Copy className="h-4 w-4 text-muted-foreground" />}
        {copied ? t('rhEventsCopied') : t('rhEventsMenuCopyName')}
      </button>
    </div>
  );
}

function PresenceEventCard({
  event,
  day,
  tone,
}: {
  event: PresenceFeedItem;
  day: DateOnly;
  tone: 'danger' | 'info' | 'warning' | 'success';
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const SourceIcon = event.source ? SOURCE_ICONS[event.source.kind] : MonitorSmartphone;
  const isIn = event.kind === 'IN';
  const pending = event.status === 'RECORDED';
  return (
    <InteractiveCard
      className="w-full"
      align="start"
      tone={tone}
      media={
        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted text-sm font-semibold">
          {event.photoUrl ? (
            <img src={event.photoUrl} alt={event.name} className="h-full w-full object-cover" />
          ) : (
            event.initials
          )}
        </div>
      }
      onNavigate={() => navigate(`/rh/personnes/${event.personId}`)}
      contextMenuContent={<PresenceEventMenu event={event} />}
    >
      <div className="flex w-full items-stretch gap-4">
        {/* Gauche : heure + profil */}
        <div className="flex min-w-0 flex-1 items-center gap-4">
          <div className="w-14 shrink-0 text-center">
            <div className="text-lg font-semibold tabular-nums leading-none">{event.time}</div>
            <div className="mt-1 text-[10px] uppercase tracking-wide text-muted-foreground">
              {formatDate(day).split('/').slice(0, 2).join('/')}
            </div>
          </div>

          <div className="min-w-40 flex-1">
            <div className="font-medium">{event.name}</div>
            {event.positionTitle && <div className="text-xs text-muted-foreground">{event.positionTitle}</div>}
            {event.recordedByName && (
              <div className="text-[11px] text-muted-foreground">
                {t('rhEventsRecordedBy', { name: event.recordedByName })}
              </div>
            )}
          </div>
        </div>

        {/* Droite : source en haut, statut (type + alertes) en bas */}
        <div className="flex shrink-0 flex-col items-end gap-2 self-stretch">
          {event.source && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-foreground/5 px-2.5 py-1 text-xs text-muted-foreground">
              <SourceIcon className="h-3.5 w-3.5" />
              {event.source.name}
              {event.source.location ? ` · ${event.source.location}` : ''}
            </span>
          )}
          <div className="mt-auto flex flex-wrap items-center justify-end gap-2">
            <Badge variant={isIn ? 'default' : 'secondary'} className={isIn ? 'bg-success-500' : 'bg-info-500'}>
              {isIn ? t('rhEventsArrival') : t('rhEventsDeparture')}
            </Badge>
            {event.lateArrival && (
              <Badge variant="outline" className="border-warning-500/50 text-warning-500">
                <TriangleAlert className="mr-1 h-3 w-3" />
                {t('rhEventsLateArrival')}
              </Badge>
            )}
            {event.earlyDeparture && (
              <Badge variant="outline" className="border-warning-500/50 text-warning-500">
                <TriangleAlert className="mr-1 h-3 w-3" />
                {t('rhEventsEarlyDeparture')}
              </Badge>
            )}
            {pending && (
              <Badge variant="outline" className="border-warning-500/50 text-warning-500">
                {t('rhEventsPendingConsolidation')}
              </Badge>
            )}
          </div>
        </div>
      </div>
    </InteractiveCard>
  );
}

export default function EvenementsPresencePage() {
  const { t } = useTranslation();
  const ports = useRhPorts();
  const access = useRhAccess();
  const allowed = access.can('view', 'temps');
  const [month, setMonth] = useState<string>(() => todayDateOnly().slice(0, 7));
  const [query, setQuery] = useState('');
  // Filtre horaire centralisé : rail ChapterScrubber (comme l'annuaire),
  // 'all' = toute la journée, sinon l'heure `HH` sélectionnée.
  const [hourSel, setHourSel] = useState('all');
  // Filtre avancé (FilterBar) : critère métier supplémentaires, combinés en
  // ET avec la recherche rapide et le rail horaire sur le même flux.
  const [filters, setFilters] = useState<Filter[]>([]);
  // Conteneur scrollable de la colonne principale : la progression de la
  // timeline suit ce scroll (scroll interne), avec repli sur la fenêtre.
  const scrollRef = useRef<HTMLDivElement>(null);

  const { from, to } = monthRange(month);

  const {
    data,
    error: loadError,
    isLoading,
  } = useSWR<EventsData>(allowed ? ['rh/evenements-presence', month] : null, async () => {
    const [events, sources, attendances, employments, persons, time] = await Promise.all([
      ports.repositories.presenceEvents.list({ page: 1, pageSize: 20000, from: `${from}T00:00`, to: `${to}T23:59` }),
      ports.repositories.presenceSources.list({ page: 1, pageSize: 100 }),
      ports.repositories.attendances.list({ from, to }),
      ports.repositories.employments.list({ page: 1, pageSize: 500 }),
      ports.repositories.persons.list({ page: 1, pageSize: 500 }),
      ports.repositories.time.get(),
    ]);
    return {
      events: events.items,
      sources: sources.items,
      attendances,
      employments: employments.items,
      persons: persons.items,
      time,
    };
  });

  // Consolidation : le read model croise événements → sources → emplois →
  // personnes → assiduité une seule fois ; la page ne fait que filtrer/afficher.
  const lookups = useMemo(
    () => (data ? buildRhLookups({ employments: data.employments, persons: data.persons }) : null),
    [data],
  );
  const feed = useMemo<PresenceFeedItem[]>(() => {
    if (!data || !lookups) return [];
    return buildPresenceFeed({
      events: data.events,
      sources: data.sources,
      attendances: data.attendances,
      lookups,
    });
  }, [data, lookups]);

  // Rail horaire : « Toute la journée » + 24 heures, chaque tick porte
  // l'effectif d'événements de l'heure sur le mois (tous jours confondus).
  const hourChapters = useMemo<Chapter[]>(() => {
    const counts = new Map<number, number>();
    for (const event of feed) counts.set(hourOf(event), (counts.get(hourOf(event)) ?? 0) + 1);
    return [
      { id: 'all', title: t('rhEventsAllDay'), meta: String(feed.length) },
      ...Array.from({ length: 24 }, (_, hour) => {
        const id = String(hour).padStart(2, '0');
        return { id, title: `${id}:00`, meta: String(counts.get(hour) ?? 0) };
      }),
    ];
  }, [feed, t]);

  const hourIndex = Math.max(
    0,
    hourChapters.findIndex((chapter) => chapter.id === hourSel),
  );

  const filterSchema = useMemo(() => buildEventsFilterSchema(t, data?.sources ?? []), [t, data?.sources]);
  const { fields: filterFields, onChange: onFiltersChange } = useFilterSchema(filterSchema, filters, setFilters);

  // Filtrage combiné : recherche rapide + heure choisie (tous jours confondus)
  // + critères du filtre avancé — un seul ensemble filtré pour stats et timeline.
  const filtered = useMemo(() => {
    const matchesAdvanced = createFilterPredicate(filters, filterSchema, getPresenceEventFieldValue);
    return filterPresenceFeed(feed, { query }).filter(
      (item) => (hourSel === 'all' || hourOf(item) === Number(hourSel)) && matchesAdvanced(item),
    );
  }, [feed, query, hourSel, filters, filterSchema]);

  const stats = useMemo(() => presenceFeedStats(filtered), [filtered]);

  const today = todayDateOnly();
  const nowMinutes = (() => {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  })();

  // Une étape de timeline par jour ayant au moins un événement filtré,
  // triées de la plus récente à la plus ancienne, avec le mini-bilan du jour.
  const days = useMemo(() => {
    if (!data || !lookups) return [];
    const workNatures = new Set(data.time.natures.filter((nature) => nature.work).map((nature) => nature.code));
    const byDay = new Map<DateOnly, PresenceFeedItem[]>();
    for (const event of filtered) {
      const day = event.at.slice(0, 10) as DateOnly;
      const list = byDay.get(day) ?? [];
      list.push(event);
      byDay.set(day, list);
    }
    return [...byDay.entries()]
      .sort(([a], [b]) => (a < b ? 1 : -1))
      .map(([day, events]) => {
        const arrivals = events.filter((event) => event.kind === 'IN').length;
        const first = events[0];
        const last = events[events.length - 1];
        // Personnes sans sortie déclarée : pointage resté ouvert alors que la
        // fin de leur fenêtre « travail » est dépassée (jour passé, ou aujourd'hui).
        const noExit = data.attendances.filter((record) => {
          if (record.date !== day || !record.inTime || record.outTime) return false;
          const ends = (record.planned?.segments ?? [])
            .filter((segment) => workNatures.has(segment.nature))
            .map((segment) => segment.end);
          const plannedEnd = ends.length > 0 ? Math.max(...ends) : null;
          if (day < today) return true;
          if (day === today) return plannedEnd !== null && nowMinutes >= plannedEnd;
          return false;
        });
        // Ton du profil pour la journée (bordure haute de la carte) :
        // non clôturée → danger, sortie anticipée → info, arrivée tardive
        // → warning, sinon propre → success.
        const alerts = new Map<string, { early: boolean; late: boolean }>();
        for (const event of events) {
          const flags = alerts.get(event.employmentId) ?? { early: false, late: false };
          flags.early ||= event.earlyDeparture;
          flags.late ||= event.lateArrival;
          alerts.set(event.employmentId, flags);
        }
        const tones = new Map<string, 'danger' | 'info' | 'warning' | 'success'>();
        for (const record of noExit) tones.set(record.employmentId, 'danger');
        for (const [employmentId, flags] of alerts) {
          if (tones.has(employmentId)) continue;
          tones.set(employmentId, flags.early ? 'info' : flags.late ? 'warning' : 'success');
        }
        return {
          day,
          events,
          tones,
          bilan: {
            people: new Set(events.map((event) => event.employmentId)).size,
            arrivals,
            departures: events.length - arrivals,
            first,
            last,
            noExitCount: noExit.length,
            noExitNames: noExit.map((record) => lookups.employmentName(record.employmentId)),
          },
        };
      });
  }, [filtered, data, lookups, today, nowMinutes]);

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
    <EvenementsLayout
      mainScrollRef={scrollRef}
      header={
        <PageHeader>
          <PageHeaderContent
            title={t('navPresenceEvents')}
            subtitle={t('navPresenceEventsDesc')}
            illustration={<HomePictogram size={56} />}
          />
          <div className="flex flex-wrap items-center justify-end gap-3">
            <FilterBar
              fields={filterFields}
              value={filters}
              onChange={onFiltersChange}
              addLabel={t('rhEventsFilterAdd')}
              emptyLabel={t('rhEventsFilterEmpty')}
              clearLabel={t('rhEventsFilterClear')}
              aria-label={t('rhEventsFilterAria')}
            />
            <RhRoleSwitcher />
          </div>
        </PageHeader>
      }
      main={
        <>
          {/* Barre de contrôle : navigation mois, recherche */}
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
          </div>

          {/* Statistiques de la période filtrée */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: t('rhEventsArrivals'), value: stats.arrivals, icon: LogIn, tone: 'text-success-500' },
              { label: t('rhEventsDepartures'), value: stats.departures, icon: LogOut, tone: 'text-info-500' },
              { label: t('rhEventsPeople'), value: stats.people, icon: UserRound, tone: 'text-foreground' },
              { label: t('rhEventsSources'), value: stats.sources, icon: MonitorSmartphone, tone: 'text-foreground' },
            ].map(({ label, value, icon: Icon, tone }) => (
              <div
                key={label}
                className="flex items-center gap-3 rounded-xl border border-foreground/10 bg-card px-4 py-3 text-card-foreground"
              >
                <Icon className={`h-5 w-5 ${tone}`} />
                <div>
                  <div className="text-xl font-semibold leading-none">{value}</div>
                  <div className="mt-1 text-xs text-muted-foreground">{label}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Timeline : une étape par jour (colonne principale, scroll interne) */}
          {days.length === 0 ? (
            <RhEmpty title={t('rhEventsEmpty')} />
          ) : (
            <Timeline
              scrollContainer={scrollRef}
              data={days.map(({ day, events, bilan, tones }) => ({
                title: `${formatDate(day)} · ${events.length}`,
                titleHref: `/rh/bilan?date=${day}`,
                titleLinkLabel: t('rhEventsOpenDayBilan', { date: formatDate(day) }),
                aside: (
                  <div className="mt-6 grid grid-cols-2 gap-x-5 gap-y-2">
                    <BilanItem label={t('rhEventsBilanPeople')} value={String(bilan.people)} />
                    <BilanItem label={t('rhEventsArrivals')} value={String(bilan.arrivals)} />
                    <BilanItem label={t('rhEventsDepartures')} value={String(bilan.departures)} />
                    <BilanItem
                      label={t('rhEventsFirstPointage')}
                      value={bilan.first ? `${bilan.first.time} · ${bilan.first.name}` : '—'}
                    />
                    <BilanItem
                      label={t('rhEventsLastPointage')}
                      value={bilan.last ? `${bilan.last.time} · ${bilan.last.name}` : '—'}
                    />
                    <BilanItem
                      label={t('rhEventsNoExit')}
                      value={String(bilan.noExitCount)}
                      danger={bilan.noExitCount > 0}
                      title={bilan.noExitNames.join(', ') || undefined}
                    />
                  </div>
                ),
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
                          <PresenceEventCard
                            event={event}
                            day={day}
                            tone={tones.get(event.employmentId) ?? 'success'}
                          />
                        </motion.li>
                      ))}
                    </AnimatePresence>
                  </ol>
                ),
              }))}
            />
          )}
        </>
      }
      filter={
        <ChapterScrubber
          chapters={hourChapters}
          currentIndex={hourIndex}
          side="left"
          rowHeight={13}
          label={t('rhEventsFilterAria')}
          onSelect={(chapter) => setHourSel((current) => (chapter.id === current ? 'all' : chapter.id))}
        />
      }
    />
  );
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
