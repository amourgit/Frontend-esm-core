import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge, Button, Input, Section, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@egen/ui-kit';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import { todayDateOnly } from '../../../domain/dates';
import type { RuleMeasure, RuleSeverity, RuleSource } from '../../../domain/temps/model';
import { MEASURE_DIRECTION } from '../../../domain/temps/rules';
import { RhLoading } from '../../../shared/rh-page-state';
import { useTime } from './use-time';

const SEVERITIES: RuleSeverity[] = ['BLOCKING', 'DEROGABLE', 'WARNING', 'INFO'];
const SOURCES: RuleSource[] = ['LAW', 'AGREEMENT', 'COMPANY'];
const empty = { name: '', measure: 'DAILY_WORK_HOURS' as RuleMeasure, threshold: '10', windowDays: '7', severity: 'WARNING' as RuleSeverity, source: 'COMPANY' as RuleSource };

export default function RulesTab() {
  const { t } = useTranslation();
  const { data, error, run, commands, canEdit } = useTime();
  const [form, setForm] = useState(empty);
  const [rates, setRates] = useState<{ DAY: string; NIGHT: string; WEEKEND: string } | null>(null);

  if (!data) return <RhLoading />;
  const { rules, policy } = data.context.time;
  const shown = rates ?? {
    DAY: String(policy.overtimeRates.DAY * 100),
    NIGHT: String(policy.overtimeRates.NIGHT * 100),
    WEEKEND: String(policy.overtimeRates.WEEKEND * 100),
  };

  return (
    <>
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      <Section title={t('rhTimeRules')} description={t('rhTimeRulesHint')} count={rules.length}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('rhLeaveTypeName')}</TableHead>
              <TableHead>{t('rhTimeMeasure')}</TableHead>
              <TableHead>{t('rhTimeThreshold')}</TableHead>
              <TableHead>{t('rhTimeSeverity')}</TableHead>
              <TableHead>{t('rhTimeSource')}</TableHead>
              <TableHead>{t('rhCommonActions')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rules.map((rule) => (
              <TableRow key={rule.id}>
                <TableCell>
                  <span className="font-medium">{rule.name}</span>
                  {rule.note ? <span className="block text-xs text-muted-foreground">{rule.note}</span> : null}
                </TableCell>
                <TableCell>{t(`rhTimeMeasure${rule.measure}`)}</TableCell>
                <TableCell>{MEASURE_DIRECTION[rule.measure] === 'max' ? '≤' : '≥'} {rule.threshold}</TableCell>
                <TableCell><Badge variant={rule.severity === 'BLOCKING' ? 'destructive' : 'outline'}>{t(`rhTimeSeverity${rule.severity}`)}</Badge></TableCell>
                <TableCell>{t(`rhTimeSource${rule.source}`)}</TableCell>
                <TableCell>
                  {canEdit ? (
                    <Button type="button" size="sm" variant="outline" onClick={() => void run(() => commands.saveWorkRule({ ...rule, active: !rule.active }))}>
                      {rule.active ? t('rhTimeDisable') : t('rhTimeEnable')}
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
            onSubmit={async (event) => {
              event.preventDefault();
              const ok = await run(() => commands.saveWorkRule({ ...form, threshold: Number(form.threshold), windowDays: Number(form.windowDays) || 7, validFrom: todayDateOnly(), active: true }));
              if (ok) setForm(empty);
            }}
          >
            <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder={t('rhLeaveTypeName')} aria-label={t('rhLeaveTypeName')} className="w-56" />
            <NativeSelect value={form.measure} onChange={(e) => setForm({ ...form, measure: e.target.value as RuleMeasure })} aria-label={t('rhTimeMeasure')} wrapperClassName="w-64">
              {(Object.keys(MEASURE_DIRECTION) as RuleMeasure[]).map((m) => <NativeSelectOption key={m} value={m}>{t(`rhTimeMeasure${m}`)}</NativeSelectOption>)}
            </NativeSelect>
            <Input type="number" min="1" value={form.threshold} onChange={(e) => setForm({ ...form, threshold: e.target.value })} aria-label={t('rhTimeThreshold')} title={t('rhTimeThreshold')} className="w-24" />
            {form.measure === 'AVERAGE_WEEKLY_HOURS' ? (
              <Input type="number" min="7" value={form.windowDays} onChange={(e) => setForm({ ...form, windowDays: e.target.value })} aria-label={t('rhTimeWindow')} title={t('rhTimeWindow')} className="w-24" />
            ) : null}
            <NativeSelect value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value as RuleSeverity })} aria-label={t('rhTimeSeverity')} wrapperClassName="w-40">
              {SEVERITIES.map((s) => <NativeSelectOption key={s} value={s}>{t(`rhTimeSeverity${s}`)}</NativeSelectOption>)}
            </NativeSelect>
            <NativeSelect value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value as RuleSource })} aria-label={t('rhTimeSource')} wrapperClassName="w-44">
              {SOURCES.map((s) => <NativeSelectOption key={s} value={s}>{t(`rhTimeSource${s}`)}</NativeSelectOption>)}
            </NativeSelect>
            <Button type="submit" size="sm">{t('rhCommonSave')}</Button>
          </form>
        ) : null}
      </Section>
      <Section title={t('rhTimeRates')} description={t('rhTimeRatesHint')}>
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            void run(() => commands.saveTimePolicy({ ...policy, overtimeRates: { DAY: Number(shown.DAY) / 100, NIGHT: Number(shown.NIGHT) / 100, WEEKEND: Number(shown.WEEKEND) / 100 } }));
          }}
        >
          {(['DAY', 'NIGHT', 'WEEKEND'] as const).map((period) => (
            <label key={period} className="grid gap-1 text-sm">
              {t(`rhTimeRate${period}`)}
              <Input type="number" min="0" disabled={!canEdit} value={shown[period]} onChange={(e) => setRates({ ...shown, [period]: e.target.value })} className="w-28" />
            </label>
          ))}
          {canEdit ? <Button type="submit" size="sm">{t('rhCommonSave')}</Button> : null}
        </form>
      </Section>
    </>
  );
}
