import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR, { useSWRConfig } from 'swr';
import { Link } from 'react-router-dom';
import { Badge, Button, Input, Section, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@egen/ui-kit';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '../../shared/rh-dialog';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import { datesInMonthRange, type AttendanceRecord, type AttendanceRequest, type AttendanceRequestKind, type OvertimePeriod, type OvertimeRequest, type ShiftAssignment, type ShiftType } from '../../domain/attendance';
import type { DateOnly } from '../../domain/dates';
import type { Employment, Person } from '../../domain/hr';
import { personDisplayName } from '../../domain/hr';
import { useRhAccess, useRhPorts, useRhRole } from '../../shared/rh-data.context';
import { RhField } from '../../shared/rh-field.component';
import { formatDate } from '../../shared/format';
import { RhPage } from '../../shared/rh-page.component';
import { RhEmpty, RhError, RhForbidden, RhLoading } from '../../shared/rh-page-state';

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

const ATTENDANCE_VARIANT: Record<AttendanceRecord['status'], 'secondary' | 'outline' | 'destructive' | 'default'> = {
  PRESENT: 'secondary',
  ABSENT: 'destructive',
  HALF_DAY: 'default',
  ON_LEAVE: 'outline',
  HOLIDAY: 'outline',
  NOT_SCHEDULED: 'outline',
};

export default function TempsPage() {
  const { t } = useTranslation();
  const ports = useRhPorts();
  const access = useRhAccess();
  const role = useRhRole();
  const { mutate } = useSWRConfig();
  const subject = access.subject();
  const [month, setMonth] = useState(currentMonth());
  const [employmentFilter, setEmploymentFilter] = useState('');
  const [assignOpen, setAssignOpen] = useState(false);
  const [shiftForm, setShiftForm] = useState({ code: '', name: '', startTime: '08:30', endTime: '17:00', lateGraceMinutes: '15', earlyGraceMinutes: '15' });
  const [assignForm, setAssignForm] = useState({ employmentId: '', shiftTypeId: '', startDate: '', endDate: '' });
  const [requestForm, setRequestForm] = useState({ employmentId: '', date: '', kind: 'VALIDATION' as AttendanceRequestKind, note: '' });
  const [overtimeForm, setOvertimeForm] = useState({ date: '', minutes: '60', period: 'DAY' as OvertimePeriod, reason: '' });
  const [error, setError] = useState<string | null>(null);
  const allowed = access.can('view', 'temps');

  const range = monthRange(month);
  const today = todayString();

  const { data, error: loadError, isLoading } = useSWR<TempsData>(
    allowed ? ['rh/temps', month, employmentFilter, role] : null,
    async () => {
      const [employments, persons, shiftTypes, shiftAssignments, attendances, todayCheckins, attendanceRequests, overtimeRequests] = await Promise.all([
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
    },
  );

  const refresh = () => void mutate((key) => Array.isArray(key) && String(key[0]).startsWith('rh/'));

  const personName = (personId: string) => {
    const person = data?.persons.find((item) => item.id === personId);
    return person ? personDisplayName(person) : personId;
  };
  const employmentLabel = (employmentId: string) => {
    const employment = data?.employments.find((item) => item.id === employmentId);
    return employment ? `${personName(employment.personId)} — ${employment.positionTitle ?? employment.contractType}` : employmentId;
  };
  const shiftName = (shiftTypeId?: string) => {
    const shift = data?.shiftTypes.find((item) => item.id === shiftTypeId);
    return shift ? `${shift.code} (${shift.startTime}–${shift.endTime})` : '—';
  };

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
      setShiftForm({ code: '', name: '', startTime: '08:30', endTime: '17:00', lateGraceMinutes: '15', earlyGraceMinutes: '15' });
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
    period === 'DAY' ? t('rhTempsOvertimePeriodDay') : period === 'NIGHT' ? t('rhTempsOvertimePeriodNight') : t('rhTempsOvertimePeriodWeekend');

  if (!allowed) return <RhPage title={t('rhTempsTitle')}><RhForbidden /></RhPage>;
  if (isLoading) return <RhPage title={t('rhTempsTitle')}><RhLoading /></RhPage>;
  if (loadError) return <RhPage title={t('rhTempsTitle')}><RhError error={loadError} /></RhPage>;
  if (!data) return <RhPage title={t('rhTempsTitle')}><RhEmpty title={t('rhCommonEmpty')} /></RhPage>;

  const myCheckins = data.todayCheckins.filter(
    (item) => item.employmentId === (employmentFilter || subject.employmentId),
  );
  const ins = myCheckins.filter((item) => item.logType === 'IN').length;
  const outs = myCheckins.filter((item) => item.logType === 'OUT').length;
  const hasOpenEntry = ins > outs;

  return (
    <RhPage title={t('rhTempsTitle')}>
      <Section
        title={t('rhTempsPunch')}
        description={employmentFilter ? employmentLabel(employmentFilter) : undefined}
        actions={
          <div className="flex gap-2">
            <Button type="button" size="sm" disabled={hasOpenEntry} onClick={() => void punch('IN')}>
              {t('rhTempsCheckIn')}
            </Button>
            <Button type="button" size="sm" variant="outline" disabled={!hasOpenEntry} onClick={() => void punch('OUT')}>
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
              <Badge key={`${checkin.logType}-${checkin.at}`} variant={checkin.logType === 'IN' ? 'secondary' : 'outline'}>
                {checkin.logType === 'IN' ? t('rhTempsIn') : t('rhTempsOut')} — {checkin.at.slice(11)}
              </Badge>
            ))}
          </div>
        )}
      </Section>

      <Section title={t('rhTempsAttendance')} count={data.attendances.length}>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Input type="month" value={month} onChange={(event) => setMonth(event.target.value)} className="w-44" aria-label={t('rhTempsMonth')} />
          <NativeSelect value={employmentFilter} onChange={(event) => setEmploymentFilter(event.target.value)} aria-label={t('rhLeaveRequestEmployment')} wrapperClassName="w-72">
            <NativeSelectOption value="">{t('rhCommonAll')}</NativeSelectOption>
            {data.employments.map((employment) => (
              <NativeSelectOption key={employment.id} value={employment.id}>
                {employmentLabel(employment.id)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
        {data.attendances.length === 0 ? (
          <RhEmpty title={t('rhCommonEmpty')} />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('rhLeaveRequestEmployment')}</TableHead>
                <TableHead>{t('rhCommonAtDate')}</TableHead>
                <TableHead>{t('rhCommonStatus')}</TableHead>
                <TableHead>{t('rhTempsShift')}</TableHead>
                <TableHead>{t('rhTempsIn')}</TableHead>
                <TableHead>{t('rhTempsOut')}</TableHead>
                <TableHead>{t('rhTempsWorked')}</TableHead>
                <TableHead>{t('rhTempsFlags')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.attendances.map((record) => (
                <TableRow key={`${record.employmentId}:${record.date}`}>
                  <TableCell>
                    <Link className="font-medium text-primary underline-offset-4 hover:underline" to={`/rh/personnes/${data.employments.find((e) => e.id === record.employmentId)?.personId ?? ''}`}>
                      {employmentLabel(record.employmentId)}
                    </Link>
                  </TableCell>
                  <TableCell>{formatDate(record.date)}</TableCell>
                  <TableCell><Badge variant={ATTENDANCE_VARIANT[record.status]}>{record.status}</Badge></TableCell>
                  <TableCell>{shiftName(record.shiftTypeId)}</TableCell>
                  <TableCell>{record.inTime ? record.inTime.slice(11) : '—'}</TableCell>
                  <TableCell>{record.outTime ? record.outTime.slice(11) : '—'}</TableCell>
                  <TableCell>{record.workedMinutes !== undefined ? `${Math.floor(record.workedMinutes / 60)}h${String(record.workedMinutes % 60).padStart(2, '0')}` : '—'}</TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      {record.lateEntry ? <Badge variant="outline">{t('rhTempsLate')}</Badge> : null}
                      {record.earlyExit ? <Badge variant="outline">{t('rhTempsEarly')}</Badge> : null}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Section>

      <Section
        title={t('rhTempsRequests')}
        count={data.attendanceRequests.length}
        actions={
          <div className="flex flex-wrap items-end gap-2">
            <NativeSelect value={requestForm.kind} onChange={(e) => setRequestForm({ ...requestForm, kind: e.target.value as AttendanceRequestKind })} aria-label={t('rhTempsRequestKind')} wrapperClassName="w-40">
              <NativeSelectOption value="VALIDATION">{t('rhTempsKindValidation')}</NativeSelectOption>
              <NativeSelectOption value="CORRECTION">{t('rhTempsKindCorrection')}</NativeSelectOption>
            </NativeSelect>
            <Input type="date" value={requestForm.date} onChange={(e) => setRequestForm({ ...requestForm, date: e.target.value })} aria-label={t('rhCommonStartDate')} className="w-40" />
            <Input placeholder={t('rhTempsRequestNote')} value={requestForm.note} onChange={(e) => setRequestForm({ ...requestForm, note: e.target.value })} className="w-56" />
            <Button type="button" size="sm" onClick={() => void submitRequest()}>{t('rhTempsRequestSubmit')}</Button>
          </div>
        }
      >
        {data.attendanceRequests.length === 0 ? <RhEmpty title={t('rhCommonEmpty')} /> : (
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
                  <TableCell className="font-medium">{employmentLabel(request.employmentId)}</TableCell>
                  <TableCell>{formatDate(request.date)}</TableCell>
                  <TableCell><Badge variant="outline">{request.kind}</Badge></TableCell>
                  <TableCell>{request.note ?? '—'}</TableCell>
                  <TableCell><Badge variant={request.status === 'APPROVED' ? 'secondary' : request.status === 'REJECTED' ? 'destructive' : 'outline'}>{request.status}</Badge></TableCell>
                  <TableCell>
                    {request.status === 'PENDING' ? (
                      <div className="flex gap-2">
                        <Button type="button" size="sm" variant="outline" onClick={() => void decideRequest(request, 'approve')}>{t('rhValidationsApprove')}</Button>
                        <Button type="button" size="sm" variant="ghost" onClick={() => void decideRequest(request, 'reject')}>{t('rhValidationsReject')}</Button>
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
            <Input type="date" value={overtimeForm.date} onChange={(e) => setOvertimeForm({ ...overtimeForm, date: e.target.value })} aria-label={t('rhCommonStartDate')} className="w-40" />
            <Input type="number" min="1" value={overtimeForm.minutes} onChange={(e) => setOvertimeForm({ ...overtimeForm, minutes: e.target.value })} aria-label={t('rhTempsOvertimeMinutes')} className="w-32" />
            <NativeSelect value={overtimeForm.period} onChange={(e) => setOvertimeForm({ ...overtimeForm, period: e.target.value as OvertimePeriod })} aria-label={t('rhTempsOvertimePeriod')} wrapperClassName="w-44">
              <NativeSelectOption value="DAY">{t('rhTempsOvertimePeriodDay')}</NativeSelectOption>
              <NativeSelectOption value="NIGHT">{t('rhTempsOvertimePeriodNight')}</NativeSelectOption>
              <NativeSelectOption value="WEEKEND">{t('rhTempsOvertimePeriodWeekend')}</NativeSelectOption>
            </NativeSelect>
            <Input placeholder={t('rhTempsOvertimeReason')} value={overtimeForm.reason} onChange={(e) => setOvertimeForm({ ...overtimeForm, reason: e.target.value })} className="w-56" />
            <Button type="button" size="sm" onClick={() => void submitOvertime()}>{t('rhTempsOvertimeSubmit')}</Button>
          </div>
        }
      >
        {data.overtimeRequests.length === 0 ? <RhEmpty title={t('rhCommonEmpty')} /> : (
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
                  <TableCell className="font-medium">{employmentLabel(request.employmentId)}</TableCell>
                  <TableCell>{formatDate(request.date)}</TableCell>
                  <TableCell>{Math.floor(request.minutes / 60)}h{String(request.minutes % 60).padStart(2, '0')}</TableCell>
                  <TableCell><Badge variant="outline">{overtimePeriodLabel(request.period)}</Badge></TableCell>
                  <TableCell>+{Math.round(request.rate * 100)} %</TableCell>
                  <TableCell>{request.reason ?? '—'}</TableCell>
                  <TableCell><Badge variant={request.status === 'APPROVED' ? 'secondary' : request.status === 'REJECTED' ? 'destructive' : 'outline'}>{request.status}</Badge></TableCell>
                  <TableCell>
                    {request.status === 'PENDING' ? (
                      <div className="flex gap-2">
                        <Button type="button" size="sm" variant="outline" onClick={() => void decideOvertime(request, 'approve')}>{t('rhValidationsApprove')}</Button>
                        <Button type="button" size="sm" variant="ghost" onClick={() => void decideOvertime(request, 'reject')}>{t('rhValidationsReject')}</Button>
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
        title={t('rhTempsShifts')}
        count={data.shiftTypes.length}
        actions={
          <Dialog>
            <DialogTrigger asChild>
              <Button type="button" size="sm">{t('rhTempsShiftNew')}</Button>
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
                      <Input id="st-code" value={shiftForm.code} onChange={(e) => setShiftForm({ ...shiftForm, code: e.target.value })} required />
                    </RhField>
                    <RhField label={t('rhLeaveTypeName')} htmlFor="st-name" required>
                      <Input id="st-name" value={shiftForm.name} onChange={(e) => setShiftForm({ ...shiftForm, name: e.target.value })} required />
                    </RhField>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <RhField label={t('rhTempsStartTime')} htmlFor="st-start" required>
                      <Input id="st-start" type="time" value={shiftForm.startTime} onChange={(e) => setShiftForm({ ...shiftForm, startTime: e.target.value })} required />
                    </RhField>
                    <RhField label={t('rhTempsEndTime')} htmlFor="st-end" required>
                      <Input id="st-end" type="time" value={shiftForm.endTime} onChange={(e) => setShiftForm({ ...shiftForm, endTime: e.target.value })} required />
                    </RhField>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <RhField label={t('rhTempsLateGrace')} htmlFor="st-late">
                      <Input id="st-late" type="number" min="0" value={shiftForm.lateGraceMinutes} onChange={(e) => setShiftForm({ ...shiftForm, lateGraceMinutes: e.target.value })} />
                    </RhField>
                    <RhField label={t('rhTempsEarlyGrace')} htmlFor="st-early">
                      <Input id="st-early" type="number" min="0" value={shiftForm.earlyGraceMinutes} onChange={(e) => setShiftForm({ ...shiftForm, earlyGraceMinutes: e.target.value })} />
                    </RhField>
                  </div>
                  {error ? <p className="text-sm text-destructive">{error}</p> : null}
                </div>
                <DialogFooter>
                  <DialogClose asChild>
                    <Button type="button" variant="outline">{t('rhCommonCancel')}</Button>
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
                <TableCell><Badge variant={shiftType.active ? 'secondary' : 'outline'}>{shiftType.active ? t('rhCommonActive') : t('rhMetiersInactive')}</Badge></TableCell>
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
              <Button type="button" size="sm">{t('rhTempsAssign')}</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <form onSubmit={submitAssign}>
                <DialogHeader>
                  <DialogTitle>{t('rhTempsAssign')}</DialogTitle>
                  <DialogDescription>{t('rhTempsAssignDescription')}</DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <RhField label={t('rhLeaveRequestEmployment')} htmlFor="sa-employment" required>
                    <NativeSelect id="sa-employment" value={assignForm.employmentId} onChange={(e) => setAssignForm({ ...assignForm, employmentId: e.target.value })} required>
                      <NativeSelectOption value="">{t('rhCommonChoose')}</NativeSelectOption>
                      {data.employments.map((employment) => (
                        <NativeSelectOption key={employment.id} value={employment.id}>{employmentLabel(employment.id)}</NativeSelectOption>
                      ))}
                    </NativeSelect>
                  </RhField>
                  <RhField label={t('rhTempsShift')} htmlFor="sa-shift" required>
                    <NativeSelect id="sa-shift" value={assignForm.shiftTypeId} onChange={(e) => setAssignForm({ ...assignForm, shiftTypeId: e.target.value })} required>
                      <NativeSelectOption value="">{t('rhCommonChoose')}</NativeSelectOption>
                      {data.shiftTypes.filter((s) => s.active).map((shiftType) => (
                        <NativeSelectOption key={shiftType.id} value={shiftType.id}>{shiftType.code} — {shiftType.name}</NativeSelectOption>
                      ))}
                    </NativeSelect>
                  </RhField>
                  <div className="grid grid-cols-2 gap-4">
                    <RhField label={t('rhCommonStartDate')} htmlFor="sa-start" required>
                      <Input id="sa-start" type="date" value={assignForm.startDate} onChange={(e) => setAssignForm({ ...assignForm, startDate: e.target.value })} required />
                    </RhField>
                    <RhField label={t('rhCommonEndDate')} htmlFor="sa-end">
                      <Input id="sa-end" type="date" value={assignForm.endDate} onChange={(e) => setAssignForm({ ...assignForm, endDate: e.target.value })} />
                    </RhField>
                  </div>
                  {error ? <p className="text-sm text-destructive">{error}</p> : null}
                </div>
                <DialogFooter>
                  <DialogClose asChild>
                    <Button type="button" variant="outline">{t('rhCommonCancel')}</Button>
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
                  <TableCell><Badge variant={assignment.status === 'ACTIVE' ? 'secondary' : 'outline'}>{assignment.status}</Badge></TableCell>
                  <TableCell>
                    {assignment.status === 'ACTIVE' ? (
                      <Button type="button" size="sm" variant="outline" onClick={() => void endAssignment(assignment)}>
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
    </RhPage>
  );
}
