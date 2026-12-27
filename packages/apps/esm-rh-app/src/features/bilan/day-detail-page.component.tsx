import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Badge, Button, Section, animationClass } from '@egen/ui-kit';
import { Textarea } from '@egen/ui-kit/components/ui/textarea';
import type {
  AttendanceRecord,
  AttendanceRequest,
  AttendanceStatus,
  Checkin,
  OvertimeRequest,
} from '../../domain/attendance';
import { addDays, type DateOnly } from '../../domain/dates';
import type { Employment, Person } from '../../domain/hr';
import { personDisplayName } from '../../domain/hr';
import type { LeaveRequest, LeaveType } from '../../domain/leave';
import type { TimeData } from '../../domain/temps/model';
import { useRhAccess, useRhPorts } from '../../shared/rh-data.context';
import { buildAttendanceRow, buildRhLookups, type AttendanceDayRow } from '../../read-models';
import { RhPage } from '../../shared/rh-page.component';
import { RhEmpty, RhError, RhForbidden, RhLoading } from '../../shared/rh-page-state';
import { formatDate } from '../../shared/format';
import { DayStudySection } from './day-study-section.component';
import {
  WINDOW_END_MIN,
  formatMinutes,
  pctOf,
  plannedBandSegments,
  rulerTicks,
  shiftDateOnly,
  todayDateOnly,
} from './day-shared';

interface DayDetailData {
  record: AttendanceRecord;
  employment: Employment | undefined;
  person: Person | undefined;
  leaveTypes: LeaveType[];
  leaveRequests: LeaveRequest[];
  attendanceRequests: AttendanceRequest[];
  overtimeRequests: OvertimeRequest[];
  checkins: Checkin[];
  time: TimeData;
}

const PRESENT_STATUSES: ReadonlySet<AttendanceStatus> = new Set<AttendanceStatus>(['PRESENT', 'HALF_DAY']);

/** Congé approuvé couvrant la date (journée entière ou demi-journée ce jour-là). */
function approvedLeaveCovering(
  requests: LeaveRequest[],
  leaveTypes: LeaveType[],
  date: DateOnly,
): { typeName: string; halfDay: boolean } | null {
  for (const request of requests) {
    if (request.status !== 'APPROVED') continue;
    if (request.fromDate > date || request.toDate < date) continue;
    const coversDay = !request.halfDay || request.halfDayDate === date || request.halfDayDate == null;
    if (!coversDay) continue;
    const type = leaveTypes.find((item) => item.id === request.leaveTypeId);
    return { typeName: type?.name ?? request.leaveTypeId, halfDay: request.halfDay };
  }
  return null;
}

export default function BilanDayDetailPage() {
  const { t } = useTranslation();
  const ports = useRhPorts();
  const access = useRhAccess();
  const navigate = useNavigate();
  const { employmentId = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const date = (searchParams.get('date') ?? todayDateOnly()) as DateOnly;
  const today = todayDateOnly();
  const isToday = date === today;
  const nowMinutes = (() => {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  })();
  const [justification, setJustification] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  const {
    data,
    error: loadError,
    isLoading,
    mutate,
  } = useSWR<DayDetailData | null>(
    access.can('view', 'temps') ? ['rh/bilan-day', employmentId, date] : null,
    async () => {
      const [
        attendances,
        employments,
        persons,
        checkins,
        time,
        leaveTypes,
        leaveRequests,
        attendanceRequests,
        overtimeRequests,
      ] = await Promise.all([
        ports.repositories.attendances.list({ from: date, to: date }),
        ports.repositories.employments.list({ page: 1, pageSize: 500 }),
        ports.repositories.persons.list({ page: 1, pageSize: 500 }),
        // Fenêtre jour J → J+1 : les pointages de nuit restent appariés.
        ports.repositories.checkins.list({
          page: 1,
          pageSize: 10000,
          from: `${date}T00:00`,
          to: `${addDays(date, 1)}T23:59`,
        }),
        ports.repositories.time.get(),
        ports.repositories.leaveTypes.list({ page: 1, pageSize: 100 }),
        ports.repositories.leaveRequests.listByEmployment(employmentId),
        ports.repositories.attendanceRequests.listByEmployment(employmentId),
        ports.repositories.overtimeRequests.list({ employmentId, page: 1, pageSize: 100 }),
      ]);
      const record = attendances.find((item) => item.employmentId === employmentId) ?? null;
      if (!record) return null;
      const employment = employments.items.find((item) => item.id === employmentId);
      const person = persons.items.find((item) => item.id === employment?.personId);
      return {
        record,
        employment,
        person,
        leaveTypes: leaveTypes.items,
        leaveRequests,
        attendanceRequests: attendanceRequests.filter((item) => item.date === date),
        overtimeRequests: overtimeRequests.items,
        checkins: checkins.items,
        time,
      };
    },
  );

  const name = data?.person ? personDisplayName(data.person) : employmentId;

  // Ligne consolidée du jour : pointages appariés, fenêtres « travail » de la
  // journée planifiée, plages présence/absence, fin théorique du jour.
  const row = useMemo<AttendanceDayRow | null>(() => {
    if (!data) return null;
    const workNatures = new Set(data.time.natures.filter((nature) => nature.work).map((nature) => nature.code));
    const lookups = buildRhLookups({
      employments: data.employment ? [data.employment] : [],
      persons: data.person ? [data.person] : [],
    });
    const overtimeMinutes = data.overtimeRequests
      .filter((item) => item.status === 'APPROVED')
      .reduce((sum, item) => sum + item.minutes, 0);
    return buildAttendanceRow(data.record, {
      checkins: data.checkins,
      workNatures,
      lookups,
      date,
      nowMinutes,
      today,
      overtimeMinutes,
    });
  }, [data, date, nowMinutes, today]);

  const derived = useMemo(() => {
    if (!data || !row) return null;
    const gaps = row.ranges.filter((range) => range.kind === 'ABSENCE');
    const presenceRanges = row.ranges.filter((range) => range.kind === 'PRESENCE');
    const leaveCover = approvedLeaveCovering(data.leaveRequests, data.leaveTypes, date);
    const overtimeApproved = data.overtimeRequests.filter((item) => item.status === 'APPROVED');
    const overtimeMinutes = overtimeApproved.reduce((sum, item) => sum + item.minutes, 0);
    return {
      record: row.record,
      planned: row.planned,
      workSegments: row.workSegments,
      punches: row.punches,
      ranges: row.ranges,
      gaps,
      presenceRanges,
      leaveCover,
      dayRequests: data.attendanceRequests,
      overtimeMinutes,
      unclosed: row.unclosed,
      dayEndMin: row.dayEndMin,
    };
  }, [data, row, date]);

  const goToDate = (next: DateOnly) => {
    const params = new URLSearchParams(searchParams);
    params.set('date', next);
    setSearchParams(params);
  };

  const submitJustification = async () => {
    setActionError(null);
    try {
      await ports.commands.requestAttendance({
        employmentId,
        date,
        kind: 'VALIDATION',
        note: justification.trim() || undefined,
      });
      setJustification('');
      await mutate();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : String(err));
    }
  };

  /** Motif d'une plage d'absence, déduit de sa position par rapport aux présences. */
  const absenceReason = (gap: { startMin: number; endMin?: number }): string => {
    const presence = derived?.presenceRanges ?? [];
    if (presence.length === 0) return t('rhBilanAbsenceFullDay');
    const gapEnd = gap.endMin ?? WINDOW_END_MIN;
    const firstStart = presence[0].startMin;
    const lastEnd = presence[presence.length - 1].endMin ?? WINDOW_END_MIN;
    if (gap.startMin <= firstStart && gapEnd >= lastEnd) return t('rhBilanAbsenceFullDay');
    if (gap.startMin <= firstStart) return t('rhBilanAbsenceLateArrival');
    if (gapEnd >= lastEnd) return t('rhBilanAbsenceEarlyDeparture');
    return t('rhBilanAbsenceBreak');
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

  if (!access.can('view', 'temps')) {
    return (
      <RhPage title={name}>
        <RhForbidden />
      </RhPage>
    );
  }
  if (isLoading) {
    return (
      <RhPage title={name}>
        <RhLoading />
      </RhPage>
    );
  }
  if (loadError) {
    return (
      <RhPage title={name}>
        <RhError error={loadError} />
      </RhPage>
    );
  }
  if (!data) {
    return (
      <RhPage title={name}>
        <RhEmpty title={t('rhBilanNoRecord')} />
      </RhPage>
    );
  }

  const record = data.record;
  const dayUnclosed = derived?.unclosed ?? false;
  const hasTimeline = PRESENT_STATUSES.has(record.status) && (derived?.punches.length ?? 0) > 0;

  return (
    <RhPage
      title={`${name} · ${formatDate(date)}`}
      actions={
        <div className="flex items-center gap-2">
          <Button type="button" size="sm" variant="ghost" onClick={() => navigate('/rh/bilan')}>
            {t('rhBilanBack')}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => goToDate(shiftDateOnly(date, -1))}
            aria-label={t('rhBilanPreviousDay')}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => goToDate(shiftDateOnly(date, 1))}
            disabled={date >= today}
            aria-label={t('rhBilanNextDay')}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* ---------- Déroulé de la journée ---------- */}
        <Section title={t('rhBilanDayTimeline')} count={derived?.punches.length ?? 0}>
          <div className="relative h-14 bg-card">
            {derived && derived.workSegments.length > 0
              ? plannedBandSegments(derived.workSegments).map((segment, index) => (
                  <div
                    key={index}
                    className="absolute inset-y-1 rounded-sm bg-primary/10"
                    style={{ left: `${segment.left}%`, width: `${segment.width}%` }}
                  />
                ))
              : null}
            {derived?.punches.map((punch, index) => {
              const inMin = punch.inMin;
              const outMin = punch.outMin ?? (isToday ? nowMinutes : (derived?.dayEndMin ?? WINDOW_END_MIN));
              const left = pctOf(inMin);
              const width = Math.max(0.8, pctOf(outMin) - left);
              const isOpen = punch.outTime === undefined;
              return (
                <div
                  key={index}
                  className={`absolute top-1/2 h-7 -translate-y-1/2 rounded-sm ${isOpen ? animationClass('soft-pulse') : ''}`}
                  style={{
                    left: `${left}%`,
                    width: `${width}%`,
                    background:
                      isOpen && dayUnclosed
                        ? 'color-mix(in oklab, var(--destructive) 70%, transparent)'
                        : 'var(--primary)',
                  }}
                  title={`${punch.inTime.slice(11)} → ${punch.outTime ? punch.outTime.slice(11) : '…'}`}
                />
              );
            })}
            {derived?.gaps.map((gap, index) => (
              <div
                key={`gap-${index}`}
                className="absolute top-1/2 h-7 -translate-y-1/2 rounded-sm"
                style={{
                  left: `${pctOf(gap.startMin)}%`,
                  width: `${Math.max(0.8, pctOf(gap.endMin ?? gap.startMin) - pctOf(gap.startMin))}%`,
                  background: 'color-mix(in oklab, var(--destructive) 45%, transparent)',
                }}
                title={`${gap.startTime} → ${gap.endTime ?? '…'} · ${t('rhBilanAbsenceRange')}`}
              />
            ))}
            <div className="absolute inset-x-0 bottom-0 h-4">
              {rulerTicks().map((tick) => (
                <span
                  key={tick.minute}
                  className="absolute bottom-0 w-px bg-border"
                  style={{ left: `${pctOf(tick.minute)}%`, height: tick.label ? '8px' : '4px' }}
                />
              ))}
            </div>
          </div>
        </Section>

        {/* ---------- Plages de présence ---------- */}
        <Section title={t('rhBilanPresenceRanges')} count={derived?.punches.length ?? 0}>
          {!hasTimeline || !derived ? (
            <RhEmpty title={t('rhCommonEmpty')} />
          ) : (
            <div className="space-y-3">
              {derived.punches.map((punch, index) => {
                const inMin = punch.inMin;
                const outMin = punch.outMin ?? null;
                const duration = outMin !== null ? Math.max(0, outMin - inMin) : null;
                const isOpen = punch.outTime === undefined;
                const isFirst = index === 0;
                const isLast = index === derived.punches.length - 1;
                // Fenêtre de référence : premier/dernier segment « travail » de
                // la journée planifiée, avec ses tolérances.
                const planned = derived.planned;
                const windows = derived.workSegments;
                const firstWindowStart = windows.length ? Math.min(...windows.map((w) => w.start)) : null;
                const lastWindowEnd = windows.length ? Math.max(...windows.map((w) => w.end)) : null;
                let deltaLabel: string | null = null;
                let deltaVariant: 'destructive' | 'secondary' | 'outline' = 'outline';
                let deltaStyle: React.CSSProperties | undefined;
                if (planned && firstWindowStart !== null && lastWindowEnd !== null && outMin !== null) {
                  if (isFirst && inMin > firstWindowStart + planned.tolerance.lateMinutes) {
                    deltaLabel = `${t('rhBilanLateBy')} ${formatMinutes(inMin - firstWindowStart)}`;
                    deltaVariant = 'destructive';
                  } else if (isLast && outMin < lastWindowEnd - planned.tolerance.earlyMinutes) {
                    deltaLabel = `${t('rhBilanEarlyBy')} ${formatMinutes(lastWindowEnd - outMin)}`;
                    deltaStyle = {
                      background: 'var(--info-subtle)',
                      color: 'var(--info-subtle-foreground)',
                      borderColor: 'var(--info-border)',
                    };
                  } else if (isFirst || isLast) {
                    deltaLabel = t('rhBilanOnTime');
                    deltaVariant = 'secondary';
                  } else {
                    deltaLabel = t('rhBilanReturn');
                  }
                } else if (isOpen) {
                  deltaLabel = dayUnclosed ? t('rhTempsDayNotClosed') : t('rhBilanInProgress');
                  deltaVariant = dayUnclosed ? 'destructive' : 'outline';
                }
                return (
                  <div
                    key={index}
                    className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-lg border border-border/60 bg-card px-4 py-3"
                  >
                    <div className="min-w-40">
                      <div className="text-sm font-semibold tabular-nums">
                        {punch.inTime.slice(11)} → {punch.outTime ? punch.outTime.slice(11) : '…'}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {isFirst ? t('rhBilanFirstRange') : isLast ? t('rhBilanLastRange') : t('rhBilanMiddleRange')}
                      </div>
                    </div>
                    <Badge
                      variant={isOpen && dayUnclosed ? 'destructive' : 'secondary'}
                      className={isOpen ? animationClass('soft-pulse') : undefined}
                    >
                      {duration !== null
                        ? formatMinutes(duration)
                        : dayUnclosed
                          ? t('rhTempsDayNotClosed')
                          : t('rhBilanInProgress')}
                    </Badge>
                    {deltaLabel ? (
                      <Badge variant={deltaVariant} style={deltaStyle}>
                        {deltaLabel}
                      </Badge>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </Section>

        {/* ---------- Plages d'absence ---------- */}
        <Section title={t('rhBilanAbsenceRanges')} count={derived?.gaps.length ?? 0}>
          {!derived || derived.gaps.length === 0 ? (
            <RhEmpty title={t('rhBilanNoAbsence')} />
          ) : (
            <div className="space-y-3">
              {derived.gaps.map((gap, index) => {
                const duration = (gap.endMin ?? gap.startMin) - gap.startMin;
                const covered = derived.leaveCover;
                const pendingRequest = derived.dayRequests.find((item) => item.status === 'PENDING');
                return (
                  <div
                    key={index}
                    className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3"
                  >
                    <div className="min-w-40">
                      <div className="text-sm font-semibold tabular-nums text-destructive">
                        {gap.startTime} → {gap.endTime ?? '…'}
                      </div>
                      <div className="text-xs text-muted-foreground">{t('rhBilanAbsenceRange')}</div>
                    </div>
                    <Badge variant="destructive">{formatMinutes(duration)}</Badge>
                    <Badge variant="outline">{absenceReason(gap)}</Badge>
                    {covered ? (
                      <Badge variant="outline">
                        {t('rhBilanCoveredByLeave')}: {covered.typeName}
                      </Badge>
                    ) : pendingRequest ? (
                      <Badge variant="secondary">{t('rhBilanRequestPending')}</Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        style={{ borderColor: 'var(--destructive)', color: 'var(--destructive)' }}
                      >
                        {t('rhBilanNotJustified')}
                      </Badge>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Justifications & demandes du jour */}
          <div className="mt-4 space-y-3 rounded-lg border border-border/60 p-4">
            <div className="text-sm font-medium">{t('rhBilanJustification')}</div>
            {derived && derived.dayRequests.length > 0 ? (
              <div className="space-y-2">
                {derived.dayRequests.map((request) => (
                  <div key={request.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                    <Badge
                      variant={
                        request.status === 'APPROVED'
                          ? 'secondary'
                          : request.status === 'REJECTED'
                            ? 'destructive'
                            : 'outline'
                      }
                    >
                      {request.status}
                    </Badge>
                    <span className="text-muted-foreground">
                      {request.kind === 'VALIDATION' ? t('rhBilanRequestValidation') : t('rhBilanRequestCorrection')}
                      {request.note ? ` — ${request.note}` : ''}
                    </span>
                    {request.decisionComment ? (
                      <span className="text-xs text-muted-foreground">({request.decisionComment})</span>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">{t('rhBilanNoJustification')}</p>
            )}
            <div className="flex items-start gap-2">
              <Textarea
                value={justification}
                onChange={(event) => setJustification(event.target.value)}
                placeholder={t('rhBilanJustificationPlaceholder')}
                className="min-h-16 flex-1"
              />
              <Button
                type="button"
                size="sm"
                onClick={() => void submitJustification()}
                disabled={!justification.trim()}
              >
                {t('rhBilanSendJustification')}
              </Button>
            </div>
            {actionError ? <p className="text-xs text-destructive">{actionError}</p> : null}
          </div>
        </Section>

        {/* ---------- Étude : lecture analytique de la journée ---------- */}
        <Section title={t('rhStudyTitle')}>
          {derived ? (
            <DayStudySection
              data={{
                record,
                planned: derived.planned,
                workSegments: derived.workSegments,
                ranges: derived.ranges,
                gaps: derived.gaps,
                presenceRanges: derived.presenceRanges,
                dayRequests: derived.dayRequests,
                leaveCover: derived.leaveCover,
                overtimeMinutes: derived.overtimeMinutes,
                isToday,
                nowMinutes,
              }}
            />
          ) : null}
        </Section>

        {/* ---------- Debriefing ---------- */}
        <Section title={t('rhBilanDebriefing')}>
          {derived ? (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <DebriefStat label={t('rhCommonStatus')} value={statusLabel(record.status)} />
              <DebriefStat
                label={t('rhBilanPlanned')}
                value={derived.planned ? formatMinutes(derived.planned.workMinutes) : '—'}
              />
              <DebriefStat
                label={t('rhBilanPresenceTotal')}
                value={record.workedMinutes !== undefined ? formatMinutes(record.workedMinutes) : '—'}
              />
              <DebriefStat
                label={t('rhBilanAbsenceTotal')}
                value={formatMinutes(
                  derived.gaps.reduce((sum, gap) => sum + (gap.endMin ?? gap.startMin) - gap.startMin, 0),
                )}
              />
              <DebriefStat label={t('rhBilanPresenceRanges')} value={String(derived.punches.length)} />
              <DebriefStat label={t('rhBilanAbsenceRanges')} value={String(derived.gaps.length)} />
              <DebriefStat
                label={t('rhBilanOvertime')}
                value={derived.overtimeMinutes > 0 ? `+${formatMinutes(derived.overtimeMinutes)}` : '—'}
              />
              <DebriefStat label={t('rhTempsLate')} value={record.lateEntry ? t('rhBilanYes') : t('rhBilanNo')} />
            </div>
          ) : null}
          {derived?.leaveCover ? (
            <p className="mt-3 text-sm text-muted-foreground">
              {t('rhBilanCoveredByLeave')}: {derived.leaveCover.typeName}
              {derived.leaveCover.halfDay ? ` (${t('rhLeaveRequestHalfDay')})` : ''}
            </p>
          ) : null}
        </Section>
      </div>
    </RhPage>
  );
}

function DebriefStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border/60 bg-card px-4 py-3">
      <div className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{label}</div>
      <div className="mt-1 text-sm font-semibold tabular-nums">{value}</div>
    </div>
  );
}
