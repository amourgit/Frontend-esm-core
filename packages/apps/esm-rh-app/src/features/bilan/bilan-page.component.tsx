import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Badge, Button, Input, Section, animationClass } from '@egen/ui-kit';
import { InteractiveCard } from '@egen/ui-kit/components/layout/interactive-card';
import type { AttendanceRecord, AttendanceStatus, Checkin, OvertimeRequest } from '../../domain/attendance';
import { addDays, isDateOnly, type DateOnly } from '../../domain/dates';
import type { Employment, Person } from '../../domain/hr';
import type { TimeData } from '../../domain/temps/model';
import { useRhAccess, useRhPorts } from '../../shared/rh-data.context';
import { buildAttendanceDay, buildRhLookups } from '../../read-models';
import { RhPage } from '../../shared/rh-page.component';
import { RhEmpty, RhError, RhForbidden, RhLoading } from '../../shared/rh-page-state';
import { formatDate } from '../../shared/format';
import { formatMinutes, pctOf, plannedBandSegments, rulerTicks, shiftDateOnly, todayDateOnly } from './day-shared';

interface BilanData {
  attendances: AttendanceRecord[];
  employments: Employment[];
  persons: Person[];
  checkins: Checkin[];
  time: TimeData;
  overtimeRequests: OvertimeRequest[];
}

const EMPTY_COUNTS: Record<AttendanceStatus, number> = {
  PRESENT: 0,
  HALF_DAY: 0,
  ABSENT: 0,
  ON_LEAVE: 0,
  HOLIDAY: 0,
  REST: 0,
  NOT_SCHEDULED: 0,
};

export default function BilanPage() {
  const { t } = useTranslation();
  const ports = useRhPorts();
  const access = useRhAccess();
  const navigate = useNavigate();
  // Le jour courant est porté par l'URL (?date=YYYY-MM-DD) : la page est
  // partageable et le sélecteur reste synchronisé avec le paramètre.
  const [searchParams, setSearchParams] = useSearchParams();
  const dateParam = searchParams.get('date');
  const date: DateOnly = isDateOnly(dateParam) ? dateParam : todayDateOnly();
  const setDate = (next: DateOnly) => {
    const params = new URLSearchParams(searchParams);
    params.set('date', next);
    setSearchParams(params);
  };
  const today = todayDateOnly();
  const isToday = date === today;
  const nowMinutes = (() => {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  })();

  const {
    data,
    error: loadError,
    isLoading,
  } = useSWR<BilanData>(access.can('view', 'temps') ? ['rh/bilan', date] : null, async () => {
    const [attendances, employments, persons, checkins, time, overtimeRequests] = await Promise.all([
      ports.repositories.attendances.list({ from: date, to: date }),
      ports.repositories.employments.list({ page: 1, pageSize: 500 }),
      ports.repositories.persons.list({ page: 1, pageSize: 500 }),
      // Fenêtre jour J → J+1 : les pointages de nuit (sortie après minuit)
      // restent appariés correctement.
      ports.repositories.checkins.list({
        page: 1,
        pageSize: 10000,
        from: `${date}T00:00`,
        to: `${addDays(date, 1)}T23:59`,
      }),
      ports.repositories.time.get(),
      ports.repositories.overtimeRequests.list({ page: 1, pageSize: 500 }),
    ]);
    return {
      attendances,
      employments: employments.items,
      persons: persons.items,
      checkins: checkins.items,
      time,
      overtimeRequests: overtimeRequests.items,
    };
  });

  // Consolidation : le read model croise assiduité → journée planifiée →
  // pointages → plages → emploi → personne → HS une seule fois ; la page affiche.
  const lookups = useMemo(
    () => buildRhLookups({ employments: data?.employments ?? [], persons: data?.persons ?? [] }),
    [data],
  );
  const day = useMemo(() => {
    if (!data) return null;
    const workNatures = new Set(data.time.natures.filter((nature) => nature.work).map((nature) => nature.code));
    return buildAttendanceDay({
      attendances: data.attendances,
      checkins: data.checkins,
      workNatures,
      overtimeRequests: data.overtimeRequests,
      lookups,
      date,
      nowMinutes,
      today,
    });
  }, [data, lookups, date, nowMinutes, today]);
  const records = day?.rows ?? [];
  const summary = day?.summary ?? {
    counts: EMPTY_COUNTS,
    workedMinutes: 0,
    unclosedDays: 0,
    overtimeMinutes: 0,
  };

  const statusLabel = (status: AttendanceStatus): string => {
    switch (status) {
      case 'PRESENT':
        return t('rhBilanStatusPresent');
      case 'HALF_DAY':
        return t('rhLeaveRequestHalfDay');
      case 'ABSENT':
        return t('rhBilanStatusAbsent');
      case 'ON_LEAVE':
        return t('rhBilanStatusOnLeave');
      case 'HOLIDAY':
        return t('rhBilanStatusHoliday');
      case 'REST':
        return t('rhTimeRest');
      case 'NOT_SCHEDULED':
        return t('rhBilanStatusNotScheduled');
    }
  };

  const statusBadgeVariant = (status: AttendanceStatus) =>
    status === 'PRESENT' || status === 'HALF_DAY' ? 'secondary' : status === 'ABSENT' ? 'destructive' : 'outline';

  if (!access.can('view', 'temps')) {
    return (
      <RhPage title={t('navWorkTime')} subtitle={t('navWorkTimeDesc')}>
        <RhForbidden />
      </RhPage>
    );
  }
  if (isLoading) {
    return (
      <RhPage title={t('navWorkTime')} subtitle={t('navWorkTimeDesc')}>
        <RhLoading />
      </RhPage>
    );
  }
  if (loadError) {
    return (
      <RhPage title={t('navWorkTime')} subtitle={t('navWorkTimeDesc')}>
        <RhError error={loadError} />
      </RhPage>
    );
  }
  if (!data) {
    return (
      <RhPage title={t('navWorkTime')} subtitle={t('navWorkTimeDesc')}>
        <RhEmpty title={t('rhCommonEmpty')} />
      </RhPage>
    );
  }

  return (
    <RhPage title={t('navWorkTime')} subtitle={t('navWorkTimeDesc')}>
      <Section
        title={formatDate(date)}
        count={records.length}
        actions={
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setDate(shiftDateOnly(date, -1))}
              aria-label={t('rhBilanPreviousDay')}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Input
              type="date"
              value={date}
              onChange={(event) => event.target.value && setDate(event.target.value)}
              className="w-40"
              aria-label={t('rhBilanDay')}
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setDate(shiftDateOnly(date, 1))}
              disabled={date >= today}
              aria-label={t('rhBilanNextDay')}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
            {!isToday ? (
              <Button type="button" size="sm" variant="ghost" onClick={() => setDate(today)}>
                {t('rhTempsTodayBadge')}
              </Button>
            ) : null}
          </div>
        }
      >
        <div className="mb-4 flex flex-wrap gap-2">
          <Badge variant="secondary">
            {t('rhBilanPresent')}: {summary.counts.PRESENT + summary.counts.HALF_DAY}
          </Badge>
          <Badge variant="outline">
            {t('rhBilanAbsent')}: {summary.counts.ABSENT}
          </Badge>
          <Badge variant="outline">
            {t('rhBilanOnLeave')}: {summary.counts.ON_LEAVE}
          </Badge>
          {summary.counts.REST > 0 ? (
            <Badge variant="outline">
              {t('rhTimeRest')}: {summary.counts.REST}
            </Badge>
          ) : null}
          {summary.unclosedDays > 0 ? (
            <Badge variant="destructive">
              {t('rhBilanUnclosedDays')}: {summary.unclosedDays}
            </Badge>
          ) : null}
          <Badge variant="outline">
            {t('rhBilanWorked')}: {formatMinutes(summary.workedMinutes)}
          </Badge>
          {summary.overtimeMinutes > 0 ? (
            <Badge variant="outline">
              {t('rhBilanOvertime')}: +{formatMinutes(summary.overtimeMinutes)}
            </Badge>
          ) : null}
        </div>

        <div className="mb-2 flex items-center gap-4 text-xs font-medium tracking-wide text-muted-foreground uppercase">
          <span className="w-52 shrink-0">{t('rhBilanPerson')}</span>
          <span className="flex flex-1 items-center justify-between gap-3">
            <span>{t('rhBilanDayColumn')}</span>
            <span className="flex items-center gap-3 text-[10px] font-medium tracking-normal normal-case">
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-sm" style={{ background: 'var(--primary)' }} />
                {t('rhBilanKindPresence')}
              </span>
              <span className="flex items-center gap-1">
                <span
                  className="h-2 w-2 rounded-sm"
                  style={{ background: 'color-mix(in oklab, var(--destructive) 55%, transparent)' }}
                />
                {t('rhBilanKindAbsence')}
              </span>
            </span>
          </span>
          <span className="w-48 shrink-0 text-right">{t('rhBilanSummary')}</span>
        </div>

        {/* Règle graduée : tick toutes les 30 min, label chaque heure. */}
        <div className="mb-1 flex items-stretch gap-4">
          <span className="w-52 shrink-0" />
          <div className="relative h-6 min-w-0 flex-1 bg-card">
            {rulerTicks().map((tick) => (
              <React.Fragment key={tick.minute}>
                <span
                  className="absolute bottom-0 w-px bg-border"
                  style={{ left: `${pctOf(tick.minute)}%`, height: tick.label ? '10px' : '5px' }}
                />
                {tick.label ? (
                  <span
                    className="absolute top-0 text-[9px] leading-none font-medium text-muted-foreground"
                    style={{
                      left: `${pctOf(tick.minute)}%`,
                      transform: tick.minute === 0 ? 'none' : 'translateX(-50%)',
                    }}
                  >
                    {tick.label}
                  </span>
                ) : null}
              </React.Fragment>
            ))}
          </div>
          <span className="w-48 shrink-0" />
        </div>

        {records.length === 0 ? (
          <RhEmpty title={t('rhCommonEmpty')} />
        ) : (
          <div className="divide-y divide-border/50">
            {records.map((row) => {
              const {
                record,
                name,
                photoUrl,
                initials,
                positionTitle,
                workSegments,
                punches,
                ranges: dayRanges,
                unclosed: dayUnclosed,
                dayEndMin,
                overtimeMinutes,
              } = row;
              const absenceRanges = dayRanges.filter((range) => range.kind === 'ABSENCE');
              const detailUrl = `/rh/bilan/${record.employmentId}?date=${date}`;
              // Fiche de la personne (prioritaire sur la carte profil) ;
              // le déroulé du jour reste la cible de la zone horaire.
              const personId = lookups.employmentOf(record.employmentId)?.personId;
              const profileUrl = personId ? `/rh/personnes/${personId}` : detailUrl;
              // Timeline dès qu'il existe une plage typée : une journée sans
              // aucun pointage affiche sa plage d'absence sur les fenêtres planifiées.
              const hasTimeline = dayRanges.length > 0;

              const bilanCell = (
                <div className="flex w-48 shrink-0 flex-col items-end gap-1">
                  {record.workedMinutes !== undefined ? (
                    <span className="text-sm font-semibold tabular-nums">{formatMinutes(record.workedMinutes)}</span>
                  ) : null}
                  <span className="flex flex-wrap justify-end gap-1">
                    {record.lateEntry ? <Badge variant="destructive">{t('rhTempsLate')}</Badge> : null}
                    {record.earlyExit ? (
                      <Badge
                        variant="outline"
                        style={{
                          background: 'var(--info-subtle)',
                          color: 'var(--info-subtle-foreground)',
                          borderColor: 'var(--info-border)',
                        }}
                      >
                        {t('rhTempsEarly')}
                      </Badge>
                    ) : null}
                    {dayUnclosed ? <Badge variant="destructive">{t('rhTempsDayNotClosed')}</Badge> : null}
                    {overtimeMinutes > 0 ? (
                      <Badge variant="outline" title={t('rhBilanOvertime')}>
                        +{formatMinutes(overtimeMinutes)}
                      </Badge>
                    ) : null}
                  </span>
                </div>
              );

              return (
                <div key={record.employmentId} className="flex items-center gap-4 py-3">
                  {/* Profil : InteractiveCard — photo, nom, affectation, statut.
                      Clic gauche ET clic droit → fiche de la personne.
                      Prioritaire : la zone horaire garde le déroulé du jour. */}
                  <InteractiveCard
                    className="w-52 shrink-0 border-t-0"
                    align="start"
                    media={
                      photoUrl ? (
                        <img src={photoUrl} alt="" className="h-10 w-10 rounded-full object-cover" />
                      ) : (
                        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-sm font-semibold text-muted-foreground">
                          {initials}
                        </span>
                      )
                    }
                    onNavigate={() => navigate(profileUrl)}
                    onContextMenu={(event) => {
                      event.preventDefault();
                      navigate(profileUrl);
                    }}
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium">{name}</div>
                      {positionTitle ? (
                        <div className="truncate text-xs text-muted-foreground">{positionTitle}</div>
                      ) : null}
                      <Badge variant={statusBadgeVariant(record.status)} className="mt-0.5">
                        {statusLabel(record.status)}
                      </Badge>
                    </div>
                  </InteractiveCard>

                  {/* Zone horaire + bilan : clic → même fiche du jour. */}
                  <div
                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-4"
                    onClick={() => navigate(detailUrl)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        navigate(detailUrl);
                      }
                    }}
                  >
                    <div className="relative h-10 min-w-0 flex-1 bg-card">
                      {hasTimeline ? (
                        <>
                          {plannedBandSegments(workSegments).map((segment, segmentIndex) => (
                            <div
                              key={segmentIndex}
                              className="absolute inset-y-0.5 rounded-sm bg-primary/10"
                              style={{ left: `${segment.left}%`, width: `${segment.width}%` }}
                            />
                          ))}
                          {punches.map((punch, index) => {
                            const inMin = punch.inMin;
                            const outMin = punch.outMin ?? (isToday ? nowMinutes : dayEndMin);
                            const left = pctOf(inMin);
                            const width = Math.max(0.8, pctOf(outMin) - left);
                            const isOpen = !punch.outTime;
                            const duration = Math.max(0, outMin - inMin);
                            // Plage ouverte : pulsing always ; destructive seulement
                            // si la journée est réellement non clôturée (créneau dépassé).
                            const barUnclosed = isOpen && dayUnclosed;
                            const showLabel = width >= 9 && (punch.outTime !== undefined || isToday);
                            return (
                              <div
                                key={index}
                                className={`absolute top-1/2 h-6 -translate-y-1/2 cursor-pointer rounded-sm ${isOpen ? animationClass('soft-pulse') : ''}`}
                                style={{
                                  left: `${left}%`,
                                  width: `${width}%`,
                                  background: barUnclosed
                                    ? 'color-mix(in oklab, var(--destructive) 70%, transparent)'
                                    : 'var(--primary)',
                                }}
                                title={`${punch.inTime.slice(11)} → ${punch.outTime ? punch.outTime.slice(11) : '…'}${showLabel ? ` (${formatMinutes(duration)})` : ''}`}
                                onClick={(event) => {
                                  event.stopPropagation();
                                  navigate(detailUrl);
                                }}
                              >
                                {showLabel ? (
                                  <span className="flex h-full items-center justify-center text-[10px] font-semibold text-primary-foreground">
                                    {formatMinutes(duration)}
                                  </span>
                                ) : null}
                              </div>
                            );
                          })}
                          {absenceRanges.map((gap, gapIndex) => {
                            const left = pctOf(gap.startMin);
                            const width = Math.max(0.8, pctOf(gap.endMin ?? gap.startMin) - left);
                            return (
                              <div
                                key={`gap-${gapIndex}`}
                                className="absolute top-1/2 h-6 -translate-y-1/2 cursor-pointer rounded-sm"
                                style={{
                                  left: `${left}%`,
                                  width: `${width}%`,
                                  background: 'color-mix(in oklab, var(--destructive) 45%, transparent)',
                                }}
                                title={`${gap.startTime} → ${gap.endTime ?? '…'} · ${t('rhBilanAbsenceRange')}`}
                                onClick={(event) => {
                                  event.stopPropagation();
                                  navigate(detailUrl);
                                }}
                              />
                            );
                          })}
                        </>
                      ) : (
                        <div className="flex h-full items-center justify-center">
                          <Badge variant={statusBadgeVariant(record.status)}>{statusLabel(record.status)}</Badge>
                        </div>
                      )}
                    </div>
                    {bilanCell}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Section>
    </RhPage>
  );
}
