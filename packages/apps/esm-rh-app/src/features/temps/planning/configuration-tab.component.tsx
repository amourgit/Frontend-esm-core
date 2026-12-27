import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Input, Section, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@egen/ui-kit';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import { todayDateOnly } from '../../../domain/dates';
import { parseMinute, versionAt, type DayMode, type PatternKind, type ScheduleTargetType } from '../../../domain/temps/model';
import { formatPositions, formatSegments, parsePositions, parseSegments } from '../../../domain/temps/notation';
import { formatDate } from '../../../shared/format';
import { RhLoading } from '../../../shared/rh-page-state';
import { useEmploymentLabel } from '../../../shared/use-employment-label';
import { useTime } from './use-time';

const emptyDay = { templateId: '', code: '', name: '', mode: 'FIXED' as DayMode, segments: '', earliest: '07:30', latest: '09:00', hours: '8', tolerance: '10', effectiveFrom: todayDateOnly() };
const emptyPattern = { patternId: '', code: '', name: '', kind: 'CYCLE' as PatternKind, positions: '', hours: '', holidays: 'OFF' as 'OFF' | 'WORK', effectiveFrom: todayDateOnly() };
const emptyAssign = { type: 'EMPLOYMENT' as ScheduleTargetType, id: '', patternId: '', startDate: todayDateOnly(), endDate: '', offset: '0', layer: 'base', priority: '0' };
const MODES: DayMode[] = ['FIXED', 'FLEXIBLE', 'DURATION', 'UNIT'];
const KINDS: PatternKind[] = ['CYCLE', 'VOLUME', 'FREE'];
const TARGETS: ScheduleTargetType[] = ['ALL', 'DIMENSION', 'EMPLOYMENT', 'ASSIGNMENT', 'PERSON'];

export default function ConfigurationTab() {
  const { t } = useTranslation();
  const label = useEmploymentLabel();
  const { data, error, run, commands, canEdit } = useTime();
  const [day, setDay] = useState(emptyDay);
  const [pattern, setPattern] = useState(emptyPattern);
  const [assign, setAssign] = useState(emptyAssign);
  const [nature, setNature] = useState({ code: '', name: '', work: true, paid: true });
  const [preview, setPreview] = useState<string | null>(null);

  if (!data) return <RhLoading />;
  const { time, assignments, positions, snapshot } = data.context;
  const today = todayDateOnly();

  const targets = (): { id: string; name: string }[] => {
    if (assign.type === 'DIMENSION') return snapshot.dimensions.map((d) => ({ id: d.id, name: `${d.code} — ${d.name}` }));
    if (assign.type === 'EMPLOYMENT') return data.employments.map((e) => ({ id: e.id, name: label(e.id) }));
    if (assign.type === 'PERSON') return data.persons.map((p) => ({ id: p.id, name: p.fullName ?? `${p.firstName} ${p.lastName}` }));
    if (assign.type === 'ASSIGNMENT') {
      return assignments
        .filter((a) => a.status === 'ACTIVE')
        .map((a) => ({ id: a.id, name: `${label(a.employmentId)} — ${positions.find((p) => p.id === a.positionId)?.title ?? a.id}` }));
    }
    return [];
  };
  const targetName = (type: ScheduleTargetType, id?: string) => {
    if (type === 'ALL') return t('rhTimeTargetALL');
    if (type === 'DIMENSION') return snapshot.dimensions.find((d) => d.id === id)?.code ?? id;
    if (type === 'PERSON') return data.persons.find((p) => p.id === id)?.lastName ?? id;
    return label(type === 'ASSIGNMENT' ? (assignments.find((a) => a.id === id)?.employmentId ?? '') : (id ?? ''));
  };
  const assignInput = () => ({
    target: { type: assign.type, id: assign.type === 'ALL' ? undefined : assign.id },
    patternId: assign.patternId,
    startDate: assign.startDate,
    endDate: assign.endDate || null,
    offset: Number(assign.offset) || 0,
    layer: assign.layer,
    priority: Number(assign.priority) || 0,
  });

  const text = (value: string, onChange: (next: string) => void, aria: string, className = 'w-40', type = 'text') => (
    <Input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={aria} aria-label={aria} title={aria} className={className} />
  );

  return (
    <>
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}

      <Section title={t('rhTimeNatures')} count={time.natures.length}>
        <p className="text-sm">{time.natures.map((n) => `${n.code} : ${n.name}${n.work ? ` (${t('rhTimeIsWork')})` : ''}`).join(' · ')}</p>
        {canEdit ? (
          <form
            className="mt-3 flex flex-wrap items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              void run(() => commands.saveTimeNature({ ...nature, presence: 'SITE', onCall: false }));
            }}
          >
            {text(nature.code, (code) => setNature({ ...nature, code }), t('rhLeaveTypeCode'))}
            {text(nature.name, (name) => setNature({ ...nature, name }), t('rhLeaveTypeName'), 'w-56')}
            <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" checked={nature.work} onChange={(e) => setNature({ ...nature, work: e.target.checked })} />{t('rhTimeIsWork')}</label>
            <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" checked={nature.paid} onChange={(e) => setNature({ ...nature, paid: e.target.checked })} />{t('rhTimeIsPaid')}</label>
            <Button type="submit" size="sm">{t('rhCommonSave')}</Button>
          </form>
        ) : null}
      </Section>

      <Section title={t('rhTimeTemplates')} description={t('rhTimeVersionHint')} count={time.templates.length}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('rhLeaveTypeCode')}</TableHead>
              <TableHead>{t('rhLeaveTypeName')}</TableHead>
              <TableHead>{t('rhTimeMode')}</TableHead>
              <TableHead>{t('rhTimeSegments')}</TableHead>
              <TableHead>{t('rhTimeVersion')}</TableHead>
              <TableHead>{t('rhCommonActions')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {time.templates.map((template) => {
              const version = versionAt(template, today) ?? template.versions[0];
              return (
                <TableRow key={template.id}>
                  <TableCell className="font-medium">{template.code}</TableCell>
                  <TableCell>{template.name}</TableCell>
                  <TableCell>{t(`rhTimeMode${version.mode}`)}</TableCell>
                  <TableCell>{formatSegments(version.segments)}</TableCell>
                  <TableCell>{version.version}</TableCell>
                  <TableCell>
                    {canEdit ? (
                      <Button type="button" size="sm" variant="ghost" onClick={() => setDay({ ...emptyDay, templateId: template.id, code: template.code, name: template.name, mode: version.mode, segments: formatSegments(version.segments), tolerance: String(version.tolerance.lateMinutes), hours: String((version.requiredMinutes ?? 480) / 60) })}>
                        {t('rhTimeNewVersion')}
                      </Button>
                    ) : null}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
        {canEdit ? (
          <form
            className="mt-3 flex flex-wrap items-center gap-2"
            onSubmit={async (event) => {
              event.preventDefault();
              const ok = await run(async () =>
                commands.publishDayTemplate({
                  templateId: day.templateId || undefined,
                  code: day.code,
                  name: day.name,
                  effectiveFrom: day.effectiveFrom,
                  definition: {
                    mode: day.mode,
                    segments: parseSegments(day.segments),
                    ...(day.mode === 'FLEXIBLE' ? { earliestStart: parseMinute(day.earliest), latestStart: parseMinute(day.latest) } : {}),
                    ...(day.mode === 'FLEXIBLE' || day.mode === 'DURATION' ? { requiredMinutes: Math.round(Number(day.hours) * 60) } : {}),
                    tolerance: { lateMinutes: Number(day.tolerance) || 0, earlyMinutes: Number(day.tolerance) || 0 },
                  },
                }),
              );
              if (ok) setDay(emptyDay);
            }}
          >
            {text(day.code, (code) => setDay({ ...day, code }), t('rhLeaveTypeCode'), 'w-28')}
            {text(day.name, (name) => setDay({ ...day, name }), t('rhLeaveTypeName'), 'w-52')}
            <NativeSelect value={day.mode} onChange={(e) => setDay({ ...day, mode: e.target.value as DayMode })} aria-label={t('rhTimeMode')} wrapperClassName="w-40">
              {MODES.map((mode) => <NativeSelectOption key={mode} value={mode}>{t(`rhTimeMode${mode}`)}</NativeSelectOption>)}
            </NativeSelect>
            {text(day.segments, (segments) => setDay({ ...day, segments }), t('rhTimeSegmentsHint'), 'w-96')}
            {day.mode === 'FLEXIBLE' ? (
              <>
                {text(day.earliest, (earliest) => setDay({ ...day, earliest }), t('rhTimeEarliest'), 'w-28', 'time')}
                {text(day.latest, (latest) => setDay({ ...day, latest }), t('rhTimeLatest'), 'w-28', 'time')}
              </>
            ) : null}
            {day.mode === 'FLEXIBLE' || day.mode === 'DURATION' ? text(day.hours, (hours) => setDay({ ...day, hours }), t('rhTimeHours'), 'w-24', 'number') : null}
            {text(day.tolerance, (tolerance) => setDay({ ...day, tolerance }), t('rhTimeTolerance'), 'w-28', 'number')}
            {text(day.effectiveFrom, (effectiveFrom) => setDay({ ...day, effectiveFrom }), t('rhTimeEffectiveFrom'), 'w-40', 'date')}
            <Button type="submit" size="sm">{t('rhTimePublish')}</Button>
          </form>
        ) : null}
      </Section>

      <Section title={t('rhTimePatterns')} description={t('rhTimePositionsHint')} count={time.patterns.length}>
        <ul className="space-y-1 text-sm">
          {time.patterns.map((item) => {
            const version = versionAt(item, today) ?? item.versions[0];
            const detail =
              version.kind === 'CYCLE'
                ? formatPositions(version.positions, time.templates)
                : version.volume
                  ? `${version.volume.minutes / 60} h / ${t(`rhTimePeriod${version.volume.period}`)}`
                  : t('rhTimeKindFREE');
            return (
              <li key={item.id} className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{item.code}</span>
                <span>{item.name} — {detail} (v{version.version})</span>
                {canEdit ? (
                  <Button type="button" size="sm" variant="ghost" onClick={() => setPattern({ ...emptyPattern, patternId: item.id, code: item.code, name: item.name, kind: version.kind, positions: formatPositions(version.positions, time.templates), hours: String((version.volume?.minutes ?? 0) / 60), holidays: version.holidays })}>
                    {t('rhTimeNewVersion')}
                  </Button>
                ) : null}
              </li>
            );
          })}
        </ul>
        {canEdit ? (
          <form
            className="mt-3 flex flex-wrap items-center gap-2"
            onSubmit={async (event) => {
              event.preventDefault();
              const ok = await run(async () =>
                commands.publishWorkPattern({
                  patternId: pattern.patternId || undefined,
                  code: pattern.code,
                  name: pattern.name,
                  effectiveFrom: pattern.effectiveFrom,
                  definition: {
                    kind: pattern.kind,
                    positions: pattern.kind === 'CYCLE' ? parsePositions(pattern.positions, time.templates) : [],
                    ...(pattern.kind === 'VOLUME' ? { volume: { period: 'MONTH' as const, minutes: Math.round(Number(pattern.hours) * 60) } } : {}),
                    holidays: pattern.holidays,
                  },
                }),
              );
              if (ok) setPattern(emptyPattern);
            }}
          >
            {text(pattern.code, (code) => setPattern({ ...pattern, code }), t('rhLeaveTypeCode'), 'w-28')}
            {text(pattern.name, (name) => setPattern({ ...pattern, name }), t('rhLeaveTypeName'), 'w-52')}
            <NativeSelect value={pattern.kind} onChange={(e) => setPattern({ ...pattern, kind: e.target.value as PatternKind })} aria-label={t('rhTimeKind')} wrapperClassName="w-36">
              {KINDS.map((kind) => <NativeSelectOption key={kind} value={kind}>{t(`rhTimeKind${kind}`)}</NativeSelectOption>)}
            </NativeSelect>
            {pattern.kind === 'CYCLE' ? text(pattern.positions, (positions) => setPattern({ ...pattern, positions }), 'MAT,MAT,-,-', 'w-80') : null}
            {pattern.kind === 'VOLUME' ? text(pattern.hours, (hours) => setPattern({ ...pattern, hours }), t('rhTimeHoursPerMonth'), 'w-32', 'number') : null}
            <NativeSelect value={pattern.holidays} onChange={(e) => setPattern({ ...pattern, holidays: e.target.value as 'OFF' | 'WORK' })} aria-label={t('rhTimeHolidayConduct')} wrapperClassName="w-44">
              <NativeSelectOption value="OFF">{t('rhTimeHolidayOFF')}</NativeSelectOption>
              <NativeSelectOption value="WORK">{t('rhTimeHolidayWORK')}</NativeSelectOption>
            </NativeSelect>
            {text(pattern.effectiveFrom, (effectiveFrom) => setPattern({ ...pattern, effectiveFrom }), t('rhTimeEffectiveFrom'), 'w-40', 'date')}
            <Button type="submit" size="sm">{t('rhTimePublish')}</Button>
          </form>
        ) : null}
      </Section>

      <Section title={t('rhTempsAssignments')} description={t('rhTimePriorityHint')} count={time.schedules.length}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('rhTimeTarget')}</TableHead>
              <TableHead>{t('rhTimePattern')}</TableHead>
              <TableHead>{t('rhTimeLayer')}</TableHead>
              <TableHead>{t('rhTimeOffset')}</TableHead>
              <TableHead>{t('rhCommonStartDate')}</TableHead>
              <TableHead>{t('rhCommonEndDate')}</TableHead>
              <TableHead>{t('rhCommonActions')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {time.schedules.map((schedule) => (
              <TableRow key={schedule.id}>
                <TableCell>{targetName(schedule.target.type, schedule.target.id)}</TableCell>
                <TableCell>{time.patterns.find((p) => p.id === schedule.patternId)?.name}</TableCell>
                <TableCell>{schedule.layer}</TableCell>
                <TableCell>{schedule.offset}</TableCell>
                <TableCell>{formatDate(schedule.startDate)}</TableCell>
                <TableCell>{formatDate(schedule.endDate)}</TableCell>
                <TableCell>
                  {canEdit && schedule.status === 'ACTIVE' ? (
                    <Button type="button" size="sm" variant="outline" onClick={() => void run(() => commands.endSchedule({ scheduleId: schedule.id, endDate: today }))}>
                      {t('rhTempsEndAssignment')}
                    </Button>
                  ) : null}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {canEdit ? (
          <form
            className="mt-3 flex flex-wrap items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              void run(() => commands.assignSchedule(assignInput()));
            }}
          >
            <NativeSelect value={assign.type} onChange={(e) => setAssign({ ...assign, type: e.target.value as ScheduleTargetType, id: '' })} aria-label={t('rhTimeTarget')} wrapperClassName="w-44">
              {TARGETS.map((type) => <NativeSelectOption key={type} value={type}>{t(`rhTimeTarget${type}`)}</NativeSelectOption>)}
            </NativeSelect>
            {assign.type !== 'ALL' ? (
              <NativeSelect value={assign.id} onChange={(e) => setAssign({ ...assign, id: e.target.value })} aria-label={t('rhCommonChoose')} wrapperClassName="w-64" required>
                <NativeSelectOption value="">{t('rhCommonChoose')}</NativeSelectOption>
                {targets().map((item) => <NativeSelectOption key={item.id} value={item.id}>{item.name}</NativeSelectOption>)}
              </NativeSelect>
            ) : null}
            <NativeSelect value={assign.patternId} onChange={(e) => setAssign({ ...assign, patternId: e.target.value })} aria-label={t('rhTimePattern')} wrapperClassName="w-56" required>
              <NativeSelectOption value="">{t('rhTimePattern')}</NativeSelectOption>
              {time.patterns.map((item) => <NativeSelectOption key={item.id} value={item.id}>{item.name}</NativeSelectOption>)}
            </NativeSelect>
            {text(assign.startDate, (startDate) => setAssign({ ...assign, startDate }), t('rhCommonStartDate'), 'w-40', 'date')}
            {text(assign.endDate, (endDate) => setAssign({ ...assign, endDate }), t('rhCommonEndDate'), 'w-40', 'date')}
            {text(assign.offset, (offset) => setAssign({ ...assign, offset }), t('rhTimeOffset'), 'w-20', 'number')}
            {text(assign.layer, (layer) => setAssign({ ...assign, layer }), t('rhTimeLayer'), 'w-28')}
            {text(assign.priority, (priority) => setAssign({ ...assign, priority }), t('rhTimePriority'), 'w-20', 'number')}
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                void run(async () => {
                  const result = await commands.simulateSchedule(assignInput());
                  setPreview(t('rhTimeSimulationResult', { violations: result.violations.length, conflicts: result.conflicts.length }));
                })
              }
            >
              {t('rhTimeSimulate')}
            </Button>
            <Button type="submit" size="sm">{t('rhTempsAssign')}</Button>
          </form>
        ) : null}
        {preview ? <p role="status" className="mt-2 text-sm">{preview}</p> : null}
      </Section>
    </>
  );
}
