import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge, Button, Input, Section, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@egen/ui-kit';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import { addDays, todayDateOnly } from '../../../domain/dates';
import { staffingAt } from '../../../domain/temps/coverage';
import { formatMinute } from '../../../domain/temps/model';
import { parseSegments } from '../../../domain/temps/notation';
import { formatDate } from '../../../shared/format';
import { RhLoading } from '../../../shared/rh-page-state';
import { useTime } from './use-time';

export default function CoverageTab() {
  const { t } = useTranslation();
  const { data, error, run, commands, canEdit } = useTime();
  const [form, setForm] = useState({ label: '', dimensionId: '', interval: '', minimum: '1' });
  const [holiday, setHoliday] = useState({ date: '', name: '' });

  if (!data) return <RhLoading />;
  const { snapshot, time, holidays } = data.context;
  const today = todayDateOnly();
  const staffing = Array.from({ length: 14 }, (_, index) => addDays(today, index)).flatMap((date) => staffingAt(date, data.context));
  const code = (id: string) => snapshot.dimensions.find((d) => d.id === id)?.code ?? id;

  return (
    <>
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      <Section title={t('rhTimeCoverage')} description={t('rhTimeCoverageHint')} count={time.coverage.length}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('rhTimeDate')}</TableHead>
              <TableHead>{t('rhTimeNeed')}</TableHead>
              <TableHead>{t('rhTimePresent')}</TableHead>
              <TableHead>{t('rhCommonStatus')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {staffing.map((item) => (
              <TableRow key={`${item.requirement.id}-${item.date}`}>
                <TableCell>{formatDate(item.date)}</TableCell>
                <TableCell>{item.requirement.label} — {code(item.requirement.dimensionId)}, {formatMinute(item.requirement.start)}–{formatMinute(item.requirement.end)}</TableCell>
                <TableCell>{item.present.length} / {item.requirement.minimum}</TableCell>
                <TableCell>
                  <Badge variant={item.missing ? 'destructive' : 'secondary'}>
                    {item.missing ? t('rhTimeMissing', { total: item.missing }) : t('rhTimeCovered')}
                  </Badge>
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
              void run(async () => {
                const [interval] = parseSegments(form.interval);
                return commands.saveCoverageRequirement({ label: form.label, dimensionId: form.dimensionId, start: interval?.start ?? 0, end: interval?.end ?? 0, minimum: Number(form.minimum), weekdays: [], active: true });
              });
            }}
          >
            <Input required value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder={t('rhTimeNeed')} aria-label={t('rhTimeNeed')} className="w-56" />
            <NativeSelect required value={form.dimensionId} onChange={(e) => setForm({ ...form, dimensionId: e.target.value })} aria-label={t('rhTimeTargetDIMENSION')} wrapperClassName="w-64">
              <NativeSelectOption value="">{t('rhTimeTargetDIMENSION')}</NativeSelectOption>
              {snapshot.dimensions.map((d) => <NativeSelectOption key={d.id} value={d.id}>{d.code} — {d.name}</NativeSelectOption>)}
            </NativeSelect>
            <Input required value={form.interval} onChange={(e) => setForm({ ...form, interval: e.target.value })} placeholder="22:00-06:00" aria-label={t('rhTimeSegments')} className="w-40" />
            <Input type="number" min="1" value={form.minimum} onChange={(e) => setForm({ ...form, minimum: e.target.value })} aria-label={t('rhTimeMinimum')} title={t('rhTimeMinimum')} className="w-24" />
            <Button type="submit" size="sm">{t('rhCommonSave')}</Button>
          </form>
        ) : null}
      </Section>
      <Section title={t('rhTimeHolidays')} description={t('rhTimeHolidaysHint')}>
        <ul className="flex flex-wrap gap-2 text-sm">
          {[...holidays].filter((h) => h.date >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 14).map((h) => (
            <li key={h.id} className="flex items-center gap-1">
              <span>{formatDate(h.date)} : {h.name}</span>
              {h.provisional ? <Badge variant="outline">{t('rhTimeProvisional')}</Badge> : null}
              {h.recoverable ? <Badge variant="outline">{t('rhTimeRecoverable')}</Badge> : null}
            </li>
          ))}
        </ul>
        {canEdit ? (
          <form
            className="mt-3 flex flex-wrap items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              void run(() => commands.saveHoliday(holiday));
            }}
          >
            <Input type="date" required value={holiday.date} onChange={(e) => setHoliday({ ...holiday, date: e.target.value })} aria-label={t('rhTimeDate')} className="w-40" />
            <Input required value={holiday.name} onChange={(e) => setHoliday({ ...holiday, name: e.target.value })} placeholder={t('rhLeaveTypeName')} aria-label={t('rhLeaveTypeName')} className="w-56" />
            <Button type="submit" size="sm">{t('rhCommonSave')}</Button>
          </form>
        ) : null}
      </Section>
    </>
  );
}
