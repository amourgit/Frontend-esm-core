import { StatusName } from '../../shared/status-name';
import { StepHint } from '../../shared/step-hint.component';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR, { useSWRConfig } from 'swr';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, TriangleAlert } from 'lucide-react';
import {
  Badge,
  Button,
  Input,
  Section,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  UserAvatars,
  animationClass,
} from '@egen/ui-kit';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../../shared/rh-dialog';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@egen/ui-kit/components/ui/tabs';
import {
  datesInMonth,
  datesInMonthRange,
  type AttendanceRecord,
  type AttendanceRequest,
  type AttendanceRequestKind,
  type OvertimePeriod,
  type OvertimeRequest,
  type ShiftAssignment,
  type ShiftType,
} from '../../domain/attendance';
import type { DateOnly } from '../../domain/dates';
import type { Employment, Person } from '../../domain/hr';
import { personDisplayName } from '../../domain/hr';
import { useRhAccess, useRhPorts, useRhRole } from '../../shared/rh-data.context';
import { RhField } from '../../shared/rh-field.component';
import { formatDate } from '../../shared/format';
import { RhPage } from '../../shared/rh-page.component';
import { RhEmpty, RhError, RhForbidden, RhLoading } from '../../shared/rh-page-state';
import { useEmploymentLabel } from '../../shared/use-employment-label';
import { buildAttendanceMonth, buildRhLookups } from '../../read-models';
import { ContractTypeName } from '../../shared/contract-types';
import {
  PopoverRoot,
  PopoverTrigger,
  PopoverTriggerLabel,
  PopoverContent,
  PopoverHeader,
  PopoverLabel,
  PopoverBody,
  PopoverFooter,
  PopoverCloseButton,
  PopoverButton,
} from '../../shared/profile-popover.component';

interface TempsData {
  employments: Employment[];
  persons: Person[];
  shiftTypes: ShiftType[];
  shiftAssignments: ShiftAssignment[];
  attendances: AttendanceRecord[];
  attendanceRequests: AttendanceRequest[];
  overtimeRequests: OvertimeRequest[];
  todayCheckins: { employmentId: string; logType: 'IN' | 'OUT'; at: string }[];
  myEmploymentId?: string;
}

function currentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function monthRange(month: string): { from: DateOnly; to: DateOnly } {
  const dates = datesInMonthRange(`${month}-01`, `${month}-31`);
  return { from: dates[0], to: dates[dates.length - 1] };
}

function todayString(): DateOnly {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function nowTimestamp(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

/** Nombre d'avatars « présences récentes » affichés par ligne. */
const RECENT_PRESENT_MAX = 5;

function wallMinutesOf(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

export default function TempsPage() {
  const { t } = useTranslation();
  const employmentLabel = useEmploymentLabel();
  const ports = useRhPorts();
  const access = useRhAccess();
  const role = useRhRole();
  const navigate = useNavigate();
  const { mutate } = useSWRConfig();
  const subject = access.subject();
  const [month, setMonth] = useState(currentMonth());
  const [employmentFilter, setEmploymentFilter] = useState('');
  const [assignOpen, setAssignOpen] = useState(false);
  const [shiftForm, setShiftForm] = useState({
    code: '',
    name: '',
    startTime: '08:30',
    endTime: '17:00',
    lateGraceMinutes: '15',
    earlyGraceMinutes: '15',
  });
  const [assignForm, setAssignForm] = useState({ employmentId: '', shiftTypeId: '', startDate: '', endDate: '' });
  const [requestForm, setRequestForm] = useState({
    employmentId: '',
    date: '',
    kind: 'VALIDATION' as AttendanceRequestKind,
    note: '',
  });
  const [overtimeForm, setOvertimeForm] = useState({
    date: '',
    minutes: '60',
    period: 'DAY' as OvertimePeriod,
    reason: '',
  });
  const [expandedDates, setExpandedDates] = useState<ReadonlySet<DateOnly>>(() => new Set());
  const [error, setError] = useState<string | null>(null);
  const allowed = access.can('view', 'temps');

  const range = monthRange(month);
  const today = todayString();

  const {
    data,
    error: loadError,
    isLoading,
  } = useSWR<TempsData>(allowed ? ['rh/temps', month, employmentFilter, role] : null, async () => {
    const [
      employments,
      persons,
      shiftTypes,
      shiftAssignments,
      attendances,
      todayCheckins,
      attendanceRequests,
      overtimeRequests,
    ] = await Promise.all([
      ports.repositories.employments.list({ page: 1, pageSize: 500 }),
      ports.repositories.persons.list({ page: 1, pageSize: 500 }),
      ports.repositories.shiftTypes.list({ page: 1, pageSize: 100 }),
      ports.repositories.shiftAssignments.list({ page: 1, pageSize: 500 }),
      ports.repositories.attendances.list({
        from: range.from,
        to: range.to,
        employmentId: employmentFilter || undefined,
      }),
      ports.repositories.checkins.list({
        page: 1,
        pageSize: 200,
        from: `${today}T00:00`,
        to: `${today}T23:59`,
      }),
      ports.repositories.attendanceRequests.list({ page: 1, pageSize: 200 }),
      ports.repositories.overtimeRequests.list({ page: 1, pageSize: 200 }),
    ]);
    return {
      employments: employments.items,
      persons: persons.items,
      shiftTypes: shiftTypes.items,
      shiftAssignments: shiftAssignments.items,
      attendances,
      attendanceRequests: attendanceRequests.items,
      overtimeRequests: overtimeRequests.items,
      todayCheckins: todayCheckins.items,
      myEmploymentId: subject.employmentId,
    };
  });

  const refresh = () => void mutate((key) => Array.isArray(key) && String(key[0]).startsWith('rh/'));

  // Lookups RH : index de croisement construits une fois (emplois, personnes).
  const lookups = buildRhLookups({ employments: data?.employments ?? [], persons: data?.persons ?? [] });
  const shiftName = (shiftTypeId?: string) => {
    const shift = data?.shiftTypes.find((item) => item.id === shiftTypeId);
    return shift ? `${shift.code} (${shift.startTime}–${shift.endTime})` : '—';
  };

  const employmentOf = (employmentId: string) => lookups.employmentOf(employmentId);
  const personOfEmployment = (employmentId: string) => lookups.personOfEmployment(employmentId);
  const displayNameOf = (employmentId: string) => {
    const person = personOfEmployment(employmentId);
    return person ? personDisplayName(person) : employmentLabel(employmentId);
  };

  const toggleDateExpanded = (date: DateOnly) => {
    setExpandedDates((previous) => {
      const next = new Set(previous);
      if (next.has(date)) next.delete(date);
      else next.add(date);
      return next;
    });
  };

  // Jamais de jour futur : la plus récente est toujours aujourd'hui.
  const monthDates = datesInMonth(month)
    .reverse()
    .filter((date) => date <= today);

  const nowMinutes = (() => {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  })();
  const dayEndMinutes = Math.max(
    17 * 60,
    ...(data?.shiftTypes.filter((shift) => shift.active).map((shift) => wallMinutesOf(shift.endTime)) ?? []),
  );
  const closingTimePassed = (date: DateOnly) => date < today || nowMinutes >= dayEndMinutes;

  // Consolidation : le read model croise assiduité → horaire → emploi →
  // personne → alerte de journée non clôturée pour chaque jour du mois.
  const monthDays = buildAttendanceMonth({
    attendances: data?.attendances ?? [],
    shiftTypes: data?.shiftTypes ?? [],
    lookups,
    dates: monthDates,
    nowMinutes,
    today,
    nameOf: displayNameOf,
  });
  const monthDayByDate = new Map(monthDays.map((day) => [day.date, day]));

  /** Personnes présentes du jour, triées par heure de pointage la plus récente. */
  const presentAvatarUsers = (date: DateOnly) =>
    (monthDayByDate.get(date)?.present ?? []).slice(0, RECENT_PRESENT_MAX).map((row) => {
      // Journée non clôturée (créneau dépassé) → anneau destructif ;
      // sortie anticipée → info ; présence en cours → pas d'anneau.
      return {
        id: row.record.employmentId,
        name: row.name,
        image: row.photoUrl,
        alert: row.unclosed || row.record.earlyExit,
        alertTone: row.unclosed ? undefined : ('info' as const),
      };
    });

  const punch = async (logType: 'IN' | 'OUT') => {
    setError(null);
    const employmentId = employmentFilter || subject.employmentId;
    if (!employmentId) return;
    try {
      const at = nowTimestamp();
      if (logType === 'IN') {
        await ports.commands.checkIn({ employmentId, logType, at });
      } else {
        await ports.commands.checkOut({ employmentId, logType, at });
      }
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const submitShiftType = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    try {
      await ports.commands.createShiftType({
        code: shiftForm.code,
        name: shiftForm.name,
        startTime: shiftForm.startTime,
        endTime: shiftForm.endTime,
        lateGraceMinutes: Number(shiftForm.lateGraceMinutes) || 0,
        earlyGraceMinutes: Number(shiftForm.earlyGraceMinutes) || 0,
      });
      setShiftForm({
        code: '',
        name: '',
        startTime: '08:30',
        endTime: '17:00',
        lateGraceMinutes: '15',
        earlyGraceMinutes: '15',
      });
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const submitAssign = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    try {
      await ports.commands.assignShift({
        employmentId: assignForm.employmentId,
        shiftTypeId: assignForm.shiftTypeId,
        startDate: assignForm.startDate,
        endDate: assignForm.endDate || null,
      });
      setAssignForm({ employmentId: '', shiftTypeId: '', startDate: '', endDate: '' });
      setAssignOpen(false);
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const endAssignment = async (assignment: ShiftAssignment) => {
    try {
      await ports.commands.endShiftAssignment({ shiftAssignmentId: assignment.id, endDate: today });
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const submitRequest = async () => {
    setError(null);
    try {
      await ports.commands.requestAttendance({
        employmentId: requestForm.employmentId || employmentFilter || subject.employmentId || '',
        date: requestForm.date || today,
        kind: requestForm.kind,
        note: requestForm.note || undefined,
      });
      setRequestForm({ employmentId: '', date: '', kind: 'VALIDATION', note: '' });
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const decideRequest = async (request: AttendanceRequest, decision: 'approve' | 'reject') => {
    setError(null);
    try {
      await ports.commands.decideAttendanceRequest({
        requestId: request.id,
        decision,
        actorEmploymentId: subject.employmentId,
      });
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const submitOvertime = async () => {
    setError(null);
    try {
      await ports.commands.requestOvertime({
        employmentId: requestForm.employmentId || employmentFilter || subject.employmentId || '',
        date: overtimeForm.date || today,
        minutes: Number(overtimeForm.minutes) || 0,
        period: overtimeForm.period,
        reason: overtimeForm.reason || undefined,
      });
      setOvertimeForm({ date: '', minutes: '60', period: 'DAY', reason: '' });
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const decideOvertime = async (request: OvertimeRequest, decision: 'approve' | 'reject') => {
    setError(null);
    try {
      await ports.commands.decideOvertimeRequest({
        requestId: request.id,
        decision,
        actorEmploymentId: subject.employmentId,
      });
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const overtimePeriodLabel = (period: OvertimePeriod) =>
    period === 'DAY'
      ? t('rhTempsOvertimePeriodDay')
      : period === 'NIGHT'
        ? t('rhTempsOvertimePeriodNight')
        : t('rhTempsOvertimePeriodWeekend');

  if (!allowed)
    return (
      <RhPage title={t('navPresenceDays')} subtitle={t('navPresenceDaysDesc')}>
        <RhForbidden />
      </RhPage>
    );
  if (isLoading)
    return (
      <RhPage title={t('navPresenceDays')} subtitle={t('navPresenceDaysDesc')}>
        <RhLoading />
      </RhPage>
    );
  if (loadError)
    return (
      <RhPage title={t('navPresenceDays')} subtitle={t('navPresenceDaysDesc')}>
        <RhError error={loadError} />
      </RhPage>
    );
  if (!data)
    return (
      <RhPage title={t('navPresenceDays')} subtitle={t('navPresenceDaysDesc')}>
        <RhEmpty title={t('rhCommonEmpty')} />
      </RhPage>
    );

  const myCheckins = data.todayCheckins.filter(
    (item) => item.employmentId === (employmentFilter || subject.employmentId),
  );
  const ins = myCheckins.filter((item) => item.logType === 'IN').length;
  const outs = myCheckins.filter((item) => item.logType === 'OUT').length;
  const hasOpenEntry = ins > outs;

  return (
    <RhPage title={t('navPresenceDays')} subtitle={t('navPresenceDaysDesc')}>
      <Tabs defaultValue="attendance">
        <TabsList backdrop="blur">
          <TabsTrigger value="attendance">{t('rhTempsAttendance')}</TabsTrigger>
          <TabsTrigger value="requests">{t('rhTempsRequests')}</TabsTrigger>
          <TabsTrigger value="schedules">{t('rhTempsSchedules')}</TabsTrigger>
        </TabsList>
        <TabsContent value="attendance" className="space-y-6">
          <Section
            title={t('rhTempsPunch')}
            description={employmentFilter ? employmentLabel(employmentFilter) : undefined}
            actions={
              <div className="flex gap-2">
                <Button type="button" size="sm" disabled={hasOpenEntry} onClick={() => void punch('IN')}>
                  {t('rhTempsCheckIn')}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!hasOpenEntry}
                  onClick={() => void punch('OUT')}
                >
                  {t('rhTempsCheckOut')}
                </Button>
              </div>
            }
          >
            {error ? <p className="mb-3 text-sm text-destructive">{error}</p> : null}
            {myCheckins.length === 0 ? (
              <RhEmpty title={t('rhTempsNoCheckin')} />
            ) : (
              <div className="flex flex-wrap gap-2">
                {myCheckins.map((checkin) => (
                  <Badge
                    key={`${checkin.logType}-${checkin.at}`}
                    variant={checkin.logType === 'IN' ? 'secondary' : 'outline'}
                  >
                    {checkin.logType === 'IN' ? t('rhTempsIn') : t('rhTempsOut')} — {checkin.at.slice(11)}
                  </Badge>
                ))}
              </div>
            )}
          </Section>

          <Section title={t('rhTempsAttendance')} count={monthDates.length}>
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <Input
                type="month"
                value={month}
                onChange={(event) => setMonth(event.target.value)}
                className="w-44"
                aria-label={t('rhTempsMonth')}
              />
              <NativeSelect
                value={employmentFilter}
                onChange={(event) => setEmploymentFilter(event.target.value)}
                aria-label={t('rhLeaveRequestEmployment')}
                wrapperClassName="w-72"
              >
                <NativeSelectOption value="">{t('rhCommonAll')}</NativeSelectOption>
                {data.employments.map((employment) => (
                  <NativeSelectOption key={employment.id} value={employment.id}>
                    {employmentLabel(employment.id)}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </div>
            {monthDates.length === 0 || data.attendances.length === 0 ? (
              <RhEmpty title={t('rhCommonEmpty')} />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('rhTempsDay')}</TableHead>
                    <TableHead>{t('rhTempsPresent')}</TableHead>
                    <TableHead>{t('rhTempsLates')}</TableHead>
                    <TableHead>{t('rhTempsEarlyLeaves')}</TableHead>
                    <TableHead>{t('rhTempsRecentPresent')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {monthDates.map((date) => {
                    const day = monthDayByDate.get(date);
                    const records = day?.rows ?? [];
                    const present = day?.present ?? [];
                    const lateCount = day?.lates ?? 0;
                    const earlyCount = day?.earlyLeaves ?? 0;
                    const expanded = expandedDates.has(date);
                    const openAlert = day?.openAlert ?? false;
                    const isTodayRow = date === today;
                    const rowBg = openAlert
                      ? `color-mix(in oklab, var(--warning) 14%, ${expanded ? 'color-mix(in oklab, var(--background) 45%, transparent)' : 'transparent'})`
                      : expanded
                        ? 'color-mix(in oklab, var(--background) 45%, transparent)'
                        : undefined;
                    return (
                      <React.Fragment key={date}>
                        <TableRow
                          className={`border-b-0 [&>td]:pb-3 ${present.length > 0 ? 'cursor-pointer' : ''}`}
                          aria-expanded={present.length > 0 ? expanded : undefined}
                          onClick={present.length > 0 ? () => toggleDateExpanded(date) : undefined}
                          onKeyDown={
                            present.length > 0
                              ? (event) => {
                                  if (event.key === 'Enter' || event.key === ' ') {
                                    event.preventDefault();
                                    toggleDateExpanded(date);
                                  }
                                }
                              : undefined
                          }
                          tabIndex={present.length > 0 ? 0 : undefined}
                          style={rowBg ? { background: rowBg } : undefined}
                        >
                          <TableCell className="font-medium">
                            {formatDate(date)}
                            {openAlert && closingTimePassed(date) ? (
                              <TriangleAlert
                                className="ml-2 inline h-4 w-4 align-[-0.15em] text-warning"
                                aria-label={t('rhTempsDayNotClosed')}
                              />
                            ) : null}
                            {isTodayRow ? (
                              <Badge
                                variant="outline"
                                className={`ml-2 ${openAlert ? animationClass('soft-pulse') : ''}`}
                                style={{
                                  background: 'var(--success-subtle)',
                                  color: 'var(--success-subtle-foreground)',
                                  borderColor: 'var(--success-border)',
                                }}
                              >
                                {t('rhTempsTodayBadge')}
                              </Badge>
                            ) : null}
                          </TableCell>
                          <TableCell>
                            <span className="font-medium">{present.length}</span>
                            <span className="text-muted-foreground"> / {records.length}</span>
                          </TableCell>
                          <TableCell>
                            <Badge variant={lateCount > 0 ? 'destructive' : 'outline'}>{lateCount}</Badge>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              style={
                                earlyCount > 0
                                  ? {
                                      background: 'var(--info-subtle)',
                                      color: 'var(--info-subtle-foreground)',
                                      borderColor: 'var(--info-border)',
                                    }
                                  : undefined
                              }
                            >
                              {earlyCount}
                            </Badge>
                          </TableCell>
                          <TableCell onClick={(event) => event.stopPropagation()}>
                            {present.length > 0 ? (
                              <span className="inline-flex items-center gap-1.5">
                                <UserAvatars
                                  users={presentAvatarUsers(date)}
                                  size={32}
                                  tooltipPlacement="bottom"
                                  onUserClick={(user) => {
                                    const personId = employmentOf(String(user.id))?.personId;
                                    if (personId) navigate(`/rh/personnes/${personId}`);
                                  }}
                                />
                                <ChevronDown
                                  className={`h-4 w-4 text-muted-foreground transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
                                />
                              </span>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </TableCell>
                        </TableRow>
                        <AnimatePresence initial={false}>
                          {expanded ? (
                            <TableRow className="border-b-0" key={`detail-${date}`}>
                              <TableCell
                                colSpan={5}
                                className="p-0"
                                style={{ background: 'color-mix(in oklab, var(--background) 45%, transparent)' }}
                              >
                                <motion.div
                                  initial={{ height: 0, opacity: 0 }}
                                  animate={{ height: 'auto', opacity: 1 }}
                                  exit={{ height: 0, opacity: 0 }}
                                  transition={{ duration: 0.28, ease: [0.32, 0.72, 0, 1] }}
                                  className="overflow-hidden"
                                >
                                  <div className="px-4 pt-1 pb-4">
                                    <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                                      {t('rhTempsPresentList')}
                                    </span>
                                    <div className="mt-2 flex flex-wrap">
                                      {present.map((row) => {
                                        const { record } = row;
                                        const person = personOfEmployment(record.employmentId);
                                        const employment = employmentOf(record.employmentId);
                                        const personId = employment?.personId;
                                        // Drapeaux par personne : journée non clôturée (destructif,
                                        // créneau dépassé) ou sortie anticipée (info) — mutuellement exclusifs.
                                        const alertTone = row.unclosed
                                          ? ('destructive' as const)
                                          : record.earlyExit
                                            ? ('info' as const)
                                            : null;
                                        const avatarRing =
                                          alertTone === 'destructive'
                                            ? 'ring-2 ring-destructive'
                                            : alertTone === 'info'
                                              ? 'ring-2 ring-info-500'
                                              : '';
                                        const cellClass =
                                          'flex items-center gap-2 rounded-md px-3 py-1.5 transition-colors hover:bg-accent/60';
                                        const cellStyle = alertTone
                                          ? {
                                              background: `color-mix(in oklab, var(--${alertTone === 'info' ? 'info' : 'destructive'}) 10%, transparent)`,
                                            }
                                          : undefined;
                                        const name = row.name;
                                        const subjectLabel = employmentLabel(record.employmentId);
                                        const positionLabel = subjectLabel.includes(' — ')
                                          ? subjectLabel.split(' — ').slice(1).join(' — ')
                                          : subjectLabel;
                                        const dayRanges = row.ranges;
                                        return (
                                          <PopoverRoot key={record.employmentId}>
                                            <PopoverTrigger className={cellClass} style={cellStyle}>
                                              {person?.photoUrl ? (
                                                <img
                                                  src={person.photoUrl}
                                                  alt=""
                                                  className={`h-8 w-8 rounded-full object-cover ${avatarRing}`}
                                                />
                                              ) : (
                                                <span
                                                  className={`flex h-8 w-8 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground ${avatarRing}`}
                                                >
                                                  {row.initials}
                                                </span>
                                              )}
                                              <span className="flex flex-col">
                                                <PopoverTriggerLabel className="text-sm font-medium">
                                                  {name}
                                                </PopoverTriggerLabel>
                                                <span className="text-xs text-muted-foreground">
                                                  {record.inTime ? record.inTime.slice(11) : '—'}
                                                  {record.status === 'HALF_DAY'
                                                    ? ` · ${t('rhLeaveRequestHalfDay')}`
                                                    : ''}
                                                  {record.status === 'DEPARTED'
                                                    ? ` · ${t('rhBilanStatusDeparted')}`
                                                    : ''}
                                                  {alertTone === 'destructive' ? ` · ${t('rhTempsDayNotClosed')}` : ''}
                                                  {alertTone === 'info' ? ` · ${t('rhTempsEarly')}` : ''}
                                                </span>
                                              </span>
                                            </PopoverTrigger>
                                            <PopoverContent className="w-80">
                                              <PopoverHeader>
                                                <PopoverLabel className="font-medium text-foreground">
                                                  {name}
                                                </PopoverLabel>
                                              </PopoverHeader>
                                              <PopoverBody className="space-y-3">
                                                <div className="flex items-center gap-3">
                                                  {person?.photoUrl ? (
                                                    <img
                                                      src={person.photoUrl}
                                                      alt=""
                                                      className={`h-12 w-12 rounded-full object-cover ${avatarRing}`}
                                                    />
                                                  ) : (
                                                    <span
                                                      className={`flex h-12 w-12 items-center justify-center rounded-full bg-muted text-sm font-semibold text-muted-foreground ${avatarRing}`}
                                                    >
                                                      {row.initials}
                                                    </span>
                                                  )}
                                                  <div className="min-w-0">
                                                    <div className="truncate text-sm font-medium">{name}</div>
                                                    <div className="truncate text-xs text-muted-foreground">
                                                      {positionLabel}
                                                    </div>
                                                  </div>
                                                </div>
                                                <dl className="grid grid-cols-[6rem_1fr] gap-x-3 gap-y-1 text-xs">
                                                  {person?.matricule ? (
                                                    <>
                                                      <dt className="text-muted-foreground">{t('rhFicheStaffId')}</dt>
                                                      <dd>{person.matricule}</dd>
                                                    </>
                                                  ) : null}
                                                  {person?.email ? (
                                                    <>
                                                      <dt className="text-muted-foreground">{t('rhCommonEmail')}</dt>
                                                      <dd className="truncate">{person.email}</dd>
                                                    </>
                                                  ) : null}
                                                  {person?.phone ? (
                                                    <>
                                                      <dt className="text-muted-foreground">{t('rhPersonnesPhone')}</dt>
                                                      <dd>{person.phone}</dd>
                                                    </>
                                                  ) : null}
                                                  {employment ? (
                                                    <>
                                                      <dt className="text-muted-foreground">
                                                        {t('rhCommonContractType')}
                                                      </dt>
                                                      <dd>
                                                        <ContractTypeName code={employment.contractType} />
                                                      </dd>
                                                    </>
                                                  ) : null}
                                                  <dt className="text-muted-foreground">{t('rhTempsIn')}</dt>
                                                  <dd>{record.inTime ? record.inTime.slice(11) : '—'}</dd>
                                                  <dt className="text-muted-foreground">{t('rhTempsOut')}</dt>
                                                  <dd>{record.outTime ? record.outTime.slice(11) : '—'}</dd>
                                                </dl>
                                                {dayRanges.length > 0 ? (
                                                  <div>
                                                    <div className="mb-1 text-xs text-muted-foreground">
                                                      {t('rhTempsPunches')}
                                                    </div>
                                                    <div className="flex flex-wrap gap-1.5">
                                                      {dayRanges.map((range, rangeIndex) => {
                                                        const isPresence = range.kind === 'PRESENCE';
                                                        const label = `${range.startTime} → ${range.endTime ?? '…'}`;
                                                        const chipClass = isPresence
                                                          ? 'inline-flex items-center rounded-md border border-border/60 bg-muted/40 px-2 py-0.5 text-xs font-medium transition-colors hover:bg-accent'
                                                          : 'inline-flex items-center rounded-md border border-destructive/40 bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive/15';
                                                        const target = isPresence
                                                          ? personId
                                                            ? `/rh/personnes/${personId}`
                                                            : null
                                                          : `/rh/bilan/${record.employmentId}?date=${date}`;
                                                        return target ? (
                                                          <button
                                                            key={rangeIndex}
                                                            type="button"
                                                            className={chipClass}
                                                            title={isPresence ? undefined : t('rhBilanAbsenceRange')}
                                                            onClick={() => navigate(target)}
                                                          >
                                                            {label}
                                                          </button>
                                                        ) : (
                                                          <span key={rangeIndex} className={chipClass}>
                                                            {label}
                                                          </span>
                                                        );
                                                      })}
                                                    </div>
                                                  </div>
                                                ) : null}
                                                {alertTone ? (
                                                  <p
                                                    className={`text-xs font-medium ${
                                                      alertTone === 'destructive' ? 'text-destructive' : 'text-info-500'
                                                    }`}
                                                  >
                                                    {alertTone === 'destructive'
                                                      ? t('rhTempsDayNotClosed')
                                                      : t('rhTempsEarly')}
                                                  </p>
                                                ) : null}
                                              </PopoverBody>
                                              <PopoverFooter>
                                                {personId ? (
                                                  <PopoverButton onClick={() => navigate(`/rh/personnes/${personId}`)}>
                                                    {t('rhRosterMemberLink')}
                                                  </PopoverButton>
                                                ) : (
                                                  <span />
                                                )}
                                                <PopoverCloseButton />
                                              </PopoverFooter>
                                            </PopoverContent>
                                          </PopoverRoot>
                                        );
                                      })}
                                    </div>
                                  </div>
                                </motion.div>
                              </TableCell>
                            </TableRow>
                          ) : null}
                        </AnimatePresence>
                      </React.Fragment>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </Section>
        </TabsContent>
        <TabsContent value="requests" className="space-y-6">
          <Section
            title={t('rhTempsRequests')}
            count={data.attendanceRequests.length}
            actions={
              <div className="flex flex-wrap items-end gap-2">
                <NativeSelect
                  value={requestForm.kind}
                  onChange={(e) => setRequestForm({ ...requestForm, kind: e.target.value as AttendanceRequestKind })}
                  aria-label={t('rhTempsRequestKind')}
                  wrapperClassName="w-40"
                >
                  <NativeSelectOption value="VALIDATION">{t('rhTempsKindValidation')}</NativeSelectOption>
                  <NativeSelectOption value="CORRECTION">{t('rhTempsKindCorrection')}</NativeSelectOption>
                </NativeSelect>
                <Input
                  type="date"
                  value={requestForm.date}
                  onChange={(e) => setRequestForm({ ...requestForm, date: e.target.value })}
                  aria-label={t('rhCommonStartDate')}
                  className="w-40"
                />
                <Input
                  placeholder={t('rhTempsRequestNote')}
                  value={requestForm.note}
                  onChange={(e) => setRequestForm({ ...requestForm, note: e.target.value })}
                  className="w-56"
                />
                <Button type="button" size="sm" onClick={() => void submitRequest()}>
                  {t('rhTempsRequestSubmit')}
                </Button>
              </div>
            }
          >
            {data.attendanceRequests.length === 0 ? (
              <RhEmpty title={t('rhCommonEmpty')} />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('rhLeaveRequestEmployment')}</TableHead>
                    <TableHead>{t('rhCommonStartDate')}</TableHead>
                    <TableHead>{t('rhTempsRequestKind')}</TableHead>
                    <TableHead>{t('rhTempsRequestNote')}</TableHead>
                    <TableHead>{t('rhCommonStatus')}</TableHead>
                    <TableHead>{t('rhCommonActions')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.attendanceRequests.map((request) => (
                    <TableRow key={request.id}>
                      <TableCell className="font-medium">
                        {employmentLabel(request.employmentId)}
                        <StepHint request={request} />
                      </TableCell>
                      <TableCell>{formatDate(request.date)}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{request.kind}</Badge>
                      </TableCell>
                      <TableCell>{request.note ?? '—'}</TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            request.status === 'APPROVED'
                              ? 'secondary'
                              : request.status === 'REJECTED'
                                ? 'destructive'
                                : 'outline'
                          }
                        >
                          <StatusName code={request.status} />
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {request.status === 'PENDING' ? (
                          <div className="flex gap-2">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => void decideRequest(request, 'approve')}
                            >
                              {t('rhValidationsApprove')}
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => void decideRequest(request, 'reject')}
                            >
                              {t('rhValidationsReject')}
                            </Button>
                          </div>
                        ) : null}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Section>

          <Section
            title={t('rhTempsOvertime')}
            count={data.overtimeRequests.length}
            actions={
              <div className="flex flex-wrap items-end gap-2">
                <Input
                  type="date"
                  value={overtimeForm.date}
                  onChange={(e) => setOvertimeForm({ ...overtimeForm, date: e.target.value })}
                  aria-label={t('rhCommonStartDate')}
                  className="w-40"
                />
                <Input
                  type="number"
                  min="1"
                  value={overtimeForm.minutes}
                  onChange={(e) => setOvertimeForm({ ...overtimeForm, minutes: e.target.value })}
                  aria-label={t('rhTempsOvertimeMinutes')}
                  className="w-32"
                />
                <NativeSelect
                  value={overtimeForm.period}
                  onChange={(e) => setOvertimeForm({ ...overtimeForm, period: e.target.value as OvertimePeriod })}
                  aria-label={t('rhTempsOvertimePeriod')}
                  wrapperClassName="w-44"
                >
                  <NativeSelectOption value="DAY">{t('rhTempsOvertimePeriodDay')}</NativeSelectOption>
                  <NativeSelectOption value="NIGHT">{t('rhTempsOvertimePeriodNight')}</NativeSelectOption>
                  <NativeSelectOption value="WEEKEND">{t('rhTempsOvertimePeriodWeekend')}</NativeSelectOption>
                </NativeSelect>
                <Input
                  placeholder={t('rhTempsOvertimeReason')}
                  value={overtimeForm.reason}
                  onChange={(e) => setOvertimeForm({ ...overtimeForm, reason: e.target.value })}
                  className="w-56"
                />
                <Button type="button" size="sm" onClick={() => void submitOvertime()}>
                  {t('rhTempsOvertimeSubmit')}
                </Button>
              </div>
            }
          >
            {data.overtimeRequests.length === 0 ? (
              <RhEmpty title={t('rhCommonEmpty')} />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('rhLeaveRequestEmployment')}</TableHead>
                    <TableHead>{t('rhCommonStartDate')}</TableHead>
                    <TableHead>{t('rhTempsOvertimeDuration')}</TableHead>
                    <TableHead>{t('rhTempsOvertimePeriod')}</TableHead>
                    <TableHead>{t('rhTempsOvertimeRate')}</TableHead>
                    <TableHead>{t('rhTempsOvertimeReason')}</TableHead>
                    <TableHead>{t('rhCommonStatus')}</TableHead>
                    <TableHead>{t('rhCommonActions')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.overtimeRequests.map((request) => (
                    <TableRow key={request.id}>
                      <TableCell className="font-medium">
                        {employmentLabel(request.employmentId)}
                        <StepHint request={request} />
                      </TableCell>
                      <TableCell>{formatDate(request.date)}</TableCell>
                      <TableCell>
                        {Math.floor(request.minutes / 60)}h{String(request.minutes % 60).padStart(2, '0')}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{overtimePeriodLabel(request.period)}</Badge>
                      </TableCell>
                      <TableCell>+{Math.round(request.rate * 100)} %</TableCell>
                      <TableCell>{request.reason ?? '—'}</TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            request.status === 'APPROVED'
                              ? 'secondary'
                              : request.status === 'REJECTED'
                                ? 'destructive'
                                : 'outline'
                          }
                        >
                          <StatusName code={request.status} />
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {request.status === 'PENDING' ? (
                          <div className="flex gap-2">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => void decideOvertime(request, 'approve')}
                            >
                              {t('rhValidationsApprove')}
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => void decideOvertime(request, 'reject')}
                            >
                              {t('rhValidationsReject')}
                            </Button>
                          </div>
                        ) : null}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Section>
        </TabsContent>
        <TabsContent value="schedules" className="space-y-6">
          <Section
            title={t('rhTempsShifts')}
            count={data.shiftTypes.length}
            actions={
              <Dialog>
                <DialogTrigger asChild>
                  <Button type="button" size="sm">
                    {t('rhTempsShiftNew')}
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-lg">
                  <form onSubmit={submitShiftType}>
                    <DialogHeader>
                      <DialogTitle>{t('rhTempsShiftNew')}</DialogTitle>
                      <DialogDescription>{t('rhTempsShiftNewDescription')}</DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                      <div className="grid grid-cols-2 gap-4">
                        <RhField label={t('rhLeaveTypeCode')} htmlFor="st-code" required>
                          <Input
                            id="st-code"
                            value={shiftForm.code}
                            onChange={(e) => setShiftForm({ ...shiftForm, code: e.target.value })}
                            required
                          />
                        </RhField>
                        <RhField label={t('rhLeaveTypeName')} htmlFor="st-name" required>
                          <Input
                            id="st-name"
                            value={shiftForm.name}
                            onChange={(e) => setShiftForm({ ...shiftForm, name: e.target.value })}
                            required
                          />
                        </RhField>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <RhField label={t('rhTempsStartTime')} htmlFor="st-start" required>
                          <Input
                            id="st-start"
                            type="time"
                            value={shiftForm.startTime}
                            onChange={(e) => setShiftForm({ ...shiftForm, startTime: e.target.value })}
                            required
                          />
                        </RhField>
                        <RhField label={t('rhTempsEndTime')} htmlFor="st-end" required>
                          <Input
                            id="st-end"
                            type="time"
                            value={shiftForm.endTime}
                            onChange={(e) => setShiftForm({ ...shiftForm, endTime: e.target.value })}
                            required
                          />
                        </RhField>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <RhField label={t('rhTempsLateGrace')} htmlFor="st-late">
                          <Input
                            id="st-late"
                            type="number"
                            min="0"
                            value={shiftForm.lateGraceMinutes}
                            onChange={(e) => setShiftForm({ ...shiftForm, lateGraceMinutes: e.target.value })}
                          />
                        </RhField>
                        <RhField label={t('rhTempsEarlyGrace')} htmlFor="st-early">
                          <Input
                            id="st-early"
                            type="number"
                            min="0"
                            value={shiftForm.earlyGraceMinutes}
                            onChange={(e) => setShiftForm({ ...shiftForm, earlyGraceMinutes: e.target.value })}
                          />
                        </RhField>
                      </div>
                      {error ? <p className="text-sm text-destructive">{error}</p> : null}
                    </div>
                    <DialogFooter>
                      <DialogClose asChild>
                        <Button type="button" variant="outline">
                          {t('rhCommonCancel')}
                        </Button>
                      </DialogClose>
                      <Button type="submit">{t('rhCommonSave')}</Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            }
          >
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('rhLeaveTypeCode')}</TableHead>
                  <TableHead>{t('rhLeaveTypeName')}</TableHead>
                  <TableHead>{t('rhTempsStartTime')}</TableHead>
                  <TableHead>{t('rhTempsEndTime')}</TableHead>
                  <TableHead>{t('rhCommonStatus')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.shiftTypes.map((shiftType) => (
                  <TableRow key={shiftType.id}>
                    <TableCell className="font-medium">{shiftType.code}</TableCell>
                    <TableCell>{shiftType.name}</TableCell>
                    <TableCell>{shiftType.startTime}</TableCell>
                    <TableCell>{shiftType.endTime}</TableCell>
                    <TableCell>
                      <Badge variant={shiftType.active ? 'secondary' : 'outline'}>
                        {shiftType.active ? t('rhCommonActive') : t('rhMetiersInactive')}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Section>

          <Section
            title={t('rhTempsAssignments')}
            count={data.shiftAssignments.length}
            actions={
              <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
                <DialogTrigger asChild>
                  <Button type="button" size="sm">
                    {t('rhTempsAssign')}
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-lg">
                  <form onSubmit={submitAssign}>
                    <DialogHeader>
                      <DialogTitle>{t('rhTempsAssign')}</DialogTitle>
                      <DialogDescription>{t('rhTempsAssignDescription')}</DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                      <RhField label={t('rhLeaveRequestEmployment')} htmlFor="sa-employment" required>
                        <NativeSelect
                          id="sa-employment"
                          value={assignForm.employmentId}
                          onChange={(e) => setAssignForm({ ...assignForm, employmentId: e.target.value })}
                          required
                        >
                          <NativeSelectOption value="">{t('rhCommonChoose')}</NativeSelectOption>
                          {data.employments.map((employment) => (
                            <NativeSelectOption key={employment.id} value={employment.id}>
                              {employmentLabel(employment.id)}
                            </NativeSelectOption>
                          ))}
                        </NativeSelect>
                      </RhField>
                      <RhField label={t('rhTempsShift')} htmlFor="sa-shift" required>
                        <NativeSelect
                          id="sa-shift"
                          value={assignForm.shiftTypeId}
                          onChange={(e) => setAssignForm({ ...assignForm, shiftTypeId: e.target.value })}
                          required
                        >
                          <NativeSelectOption value="">{t('rhCommonChoose')}</NativeSelectOption>
                          {data.shiftTypes
                            .filter((s) => s.active)
                            .map((shiftType) => (
                              <NativeSelectOption key={shiftType.id} value={shiftType.id}>
                                {shiftType.code} — {shiftType.name}
                              </NativeSelectOption>
                            ))}
                        </NativeSelect>
                      </RhField>
                      <div className="grid grid-cols-2 gap-4">
                        <RhField label={t('rhCommonStartDate')} htmlFor="sa-start" required>
                          <Input
                            id="sa-start"
                            type="date"
                            value={assignForm.startDate}
                            onChange={(e) => setAssignForm({ ...assignForm, startDate: e.target.value })}
                            required
                          />
                        </RhField>
                        <RhField label={t('rhCommonEndDate')} htmlFor="sa-end">
                          <Input
                            id="sa-end"
                            type="date"
                            value={assignForm.endDate}
                            onChange={(e) => setAssignForm({ ...assignForm, endDate: e.target.value })}
                          />
                        </RhField>
                      </div>
                      {error ? <p className="text-sm text-destructive">{error}</p> : null}
                    </div>
                    <DialogFooter>
                      <DialogClose asChild>
                        <Button type="button" variant="outline">
                          {t('rhCommonCancel')}
                        </Button>
                      </DialogClose>
                      <Button type="submit">{t('rhCommonSave')}</Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            }
          >
            {data.shiftAssignments.length === 0 ? (
              <RhEmpty title={t('rhCommonEmpty')} />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('rhLeaveRequestEmployment')}</TableHead>
                    <TableHead>{t('rhTempsShift')}</TableHead>
                    <TableHead>{t('rhCommonStartDate')}</TableHead>
                    <TableHead>{t('rhCommonEndDate')}</TableHead>
                    <TableHead>{t('rhCommonStatus')}</TableHead>
                    <TableHead>{t('rhCommonActions')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.shiftAssignments.map((assignment) => (
                    <TableRow key={assignment.id}>
                      <TableCell>{employmentLabel(assignment.employmentId)}</TableCell>
                      <TableCell>{shiftName(assignment.shiftTypeId)}</TableCell>
                      <TableCell>{formatDate(assignment.startDate)}</TableCell>
                      <TableCell>{formatDate(assignment.endDate)}</TableCell>
                      <TableCell>
                        <Badge variant={assignment.status === 'ACTIVE' ? 'secondary' : 'outline'}>
                          <StatusName code={assignment.status} />
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {assignment.status === 'ACTIVE' ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => void endAssignment(assignment)}
                          >
                            {t('rhTempsEndAssignment')}
                          </Button>
                        ) : null}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Section>
        </TabsContent>
      </Tabs>
    </RhPage>
  );
}
