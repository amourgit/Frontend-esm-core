import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge, Button, Input, Section, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@egen/ui-kit';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import { addDays, todayDateOnly, weekdayOf } from '../../../domain/dates';
import { daySummary, parseSegments } from '../../../domain/temps/notation';
import { resolveDay } from '../../../domain/temps/resolve';
import { simulate, simulationEnd } from '../../../domain/temps/simulate';
import { formatDate } from '../../../shared/format';
import { RhLoading } from '../../../shared/rh-page-state';
import { useEmploymentLabel } from '../../../shared/use-employment-label';
import { useTime } from './use-time';

const mondayOf = (date: string) => addDays(date, -((weekdayOf(date) + 6) % 7));

export default function PlanningTab() {
  const { t } = useTranslation();
  const label = useEmploymentLabel();
  const { data, error, run, commands, canEdit } = useTime();
  const [week, setWeek] = useState(mondayOf(todayDateOnly()));
  const [change, setChange] = useState({ employmentId: '', date: '', segments: '', reason: '' });
  const [swap, setSwap] = useState({ fromEmploymentId: '', toEmploymentId: '', date: '', returnDate: '', reason: '' });

  if (!data) return <RhLoading />;
  const { context, employments } = data;
  const days = Array.from({ length: 7 }, (_, index) => addDays(week, index));
  const { violations } = simulate(context, employments.map((e) => e.id), week, simulationEnd(week));

  const people = (value: string, onChange: (next: string) => void, text: string) => (
    <NativeSelect value={value} onChange={(e) => onChange(e.target.value)} aria-label={text} wrapperClassName="w-64" required>
      <NativeSelectOption value="">{text}</NativeSelectOption>
      {employments.map((e) => (
        <NativeSelectOption key={e.id} value={e.id}>{label(e.id)}</NativeSelectOption>
      ))}
    </NativeSelect>
  );

  return (
    <>
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      <Section
        title={t('rhTimePlanning')}
        actions={<Input type="date" value={week} onChange={(e) => e.target.value && setWeek(mondayOf(e.target.value))} aria-label={t('rhTimeWeek')} className="w-44" />}
      >
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('rhLeaveRequestEmployment')}</TableHead>
                {days.map((date) => <TableHead key={date}>{formatDate(date)}</TableHead>)}
              </TableRow>
            </TableHeader>
            <TableBody>
              {employments.map((employment) => (
                <TableRow key={employment.id}>
                  <TableCell className="font-medium">{label(employment.id)}</TableCell>
                  {days.map((date) => {
                    const day = resolveDay(employment.id, date, context);
                    return (
                      <TableCell key={date} className="whitespace-nowrap">
                        {day.conflicts.length ? <Badge variant="destructive">{t('rhTimeConflict')}</Badge> : null}
                        {daySummary(day.segments) || (
                          <span className="text-muted-foreground">
                            {day.holiday ? day.holiday.name : day.scheduled ? t('rhTimeRest') : '—'}
                          </span>
                        )}
                        {day.exceptionIds.length ? ' *' : ''}
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">{t('rhTimeExceptionMark')}</p>
      </Section>

      <Section title={t('rhTimeViolations')} description={t('rhTimeViolationsHint')} count={violations.length}>
        <ul className="space-y-1 text-sm">
          {violations.map((v) => (
            <li key={`${v.ruleId}-${v.employmentId}`} className="flex flex-wrap items-center gap-2">
              <Badge variant={v.severity === 'BLOCKING' && !v.waived ? 'destructive' : 'outline'}>{t(`rhTimeSeverity${v.severity}`)}</Badge>
              <span>{label(v.employmentId)} : {v.ruleName}, {v.actual} / {v.threshold} ({formatDate(v.date)})</span>
              {v.severity === 'DEROGABLE' && !v.waived && canEdit ? (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => void run(() => commands.grantRuleWaiver({ ruleId: v.ruleId, employmentId: v.employmentId, from: v.date, to: addDays(v.date, 30), reason: t('rhTimeWaiverReason') }))}
                >
                  {t('rhTimeWaive')}
                </Button>
              ) : null}
              {v.waived ? <Badge variant="secondary">{t('rhTimeWaived')}</Badge> : null}
            </li>
          ))}
        </ul>
      </Section>

      {canEdit ? (
        <>
          <Section title={t('rhTimeException')} description={t('rhTimeExceptionHint')}>
            <form
              className="flex flex-wrap items-end gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                void run(async () => commands.setScheduleException({ employmentId: change.employmentId, date: change.date, operation: 'REPLACE', segments: parseSegments(change.segments), reason: change.reason }));
              }}
            >
              {people(change.employmentId, (employmentId) => setChange({ ...change, employmentId }), t('rhLeaveRequestEmployment'))}
              <Input type="date" required value={change.date} onChange={(e) => setChange({ ...change, date: e.target.value })} aria-label={t('rhTimeDate')} className="w-40" />
              <Input placeholder="08:00-12:00" value={change.segments} onChange={(e) => setChange({ ...change, segments: e.target.value })} aria-label={t('rhTimeSegments')} className="w-64" />
              <Input required placeholder={t('rhTimeReason')} value={change.reason} onChange={(e) => setChange({ ...change, reason: e.target.value })} className="w-56" />
              <Button type="submit" size="sm">{t('rhCommonSave')}</Button>
            </form>
          </Section>
          <Section title={t('rhTimeSwap')} description={t('rhTimeSwapHint')}>
            <form
              className="flex flex-wrap items-end gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                void run(() => commands.swapShifts({ ...swap, returnDate: swap.returnDate || undefined }));
              }}
            >
              {people(swap.fromEmploymentId, (fromEmploymentId) => setSwap({ ...swap, fromEmploymentId }), t('rhTimeGiver'))}
              {people(swap.toEmploymentId, (toEmploymentId) => setSwap({ ...swap, toEmploymentId }), t('rhTimeTaker'))}
              <Input type="date" required value={swap.date} onChange={(e) => setSwap({ ...swap, date: e.target.value })} aria-label={t('rhTimeDate')} className="w-40" />
              <Input type="date" value={swap.returnDate} onChange={(e) => setSwap({ ...swap, returnDate: e.target.value })} aria-label={t('rhTimeReturnDate')} className="w-40" />
              <Input required placeholder={t('rhTimeReason')} value={swap.reason} onChange={(e) => setSwap({ ...swap, reason: e.target.value })} className="w-56" />
              <Button type="submit" size="sm">{t('rhTimeSwapSubmit')}</Button>
            </form>
          </Section>
        </>
      ) : null}
    </>
  );
}
