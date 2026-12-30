import React from 'react';
import { useTranslation } from 'react-i18next';
import { Checkbox, Input } from '@egen/ui-kit';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import {
  VALUED_RULES,
  type Direction,
  type MobilityConfig,
  type MovementEffect,
  type MovementType,
  type RuleCode,
  type Severity,
} from '../../domain/mobilite/model';
import { Field } from './parts.component';

const EFFECTS: MovementEffect[] = ['REPLACE', 'SUBSTITUTE', 'CUMULATE', 'NONE'];
const DIRECTIONS: Direction[] = ['UP', 'SAME', 'DOWN', 'ANY'];
const RULES: RuleCode[] = [
  'MIN_SENIORITY_MONTHS',
  'MIN_MONTHS_IN_POSITION',
  'NOT_ON_PROBATION',
  'NO_OPEN_MOVEMENT',
  'DIRECTION',
  'TARGET_VACANT',
  'TARGET_OPEN_TO_MOBILITY',
  'END_DATE_REQUIRED',
  'MAX_DURATION_MONTHS',
  'MAX_EXTENSIONS',
  'JUSTIFICATION_REQUIRED',
  'DISCIPLINARY_CASE_REQUIRED',
  'DOCUMENTS_COMPLETE',
];

export function TypeEditor({
  type,
  config,
  onChange,
}: {
  type: MovementType;
  config: MobilityConfig;
  onChange: (patch: Partial<MovementType>) => void;
}) {
  const { t } = useTranslation();
  const select = (label: string, current: string, options: Array<[string, string]>, pick: (v: string) => void) => (
    <Field label={label}>
      <NativeSelect value={current} onChange={(e) => pick(e.target.value)} wrapperClassName="w-full">
        {options.map(([value, text]) => (
          <NativeSelectOption key={value} value={value}>
            {text}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </Field>
  );
  const processes = config.processes.map((p): [string, string] => [p.id, p.name]);
  const setRule = (rule: RuleCode, patch: Partial<{ severity: Severity; value: number }> | null) =>
    onChange({
      rules:
        patch === null
          ? type.rules.filter((r) => r.rule !== rule)
          : type.rules.some((r) => r.rule === rule)
            ? type.rules.map((r) => (r.rule === rule ? { ...r, ...patch } : r))
            : [...type.rules, { rule, severity: 'BLOCKING', value: VALUED_RULES.includes(rule) ? 12 : undefined }],
    });

  return (
    <div className="flex flex-col gap-4 rounded-md border border-border p-3">
      <div className="grid gap-3 md:grid-cols-3">
        <Field label={t('rhLeaveTypeName')}>
          <Input value={type.label} onChange={(e) => onChange({ label: e.target.value })} />
        </Field>
        {select(
          t('rhMobFamily'),
          type.family,
          config.families.map((f) => [f.code, f.label]),
          (family) => onChange({ family }),
        )}
        {select(
          t('rhMobEffect'),
          type.effect,
          EFFECTS.map((e) => [e, t(`rhMobEffect_${e}`)]),
          (effect) => onChange({ effect: effect as MovementEffect }),
        )}
        {select(
          t('rhMobDirection'),
          type.direction,
          DIRECTIONS.map((d) => [d, t(`rhMobDirection_${d}`)]),
          (direction) => onChange({ direction: direction as Direction }),
        )}
        {select(t('rhMobCircuit'), type.processId, processes, (processId) => onChange({ processId }))}
        {select(
          t('rhMobEmployeeProcess'),
          type.processByOrigin?.EMPLOYEE ?? '',
          [['', t('rhMobSameCircuit')], ...processes],
          (id) => {
            const byOrigin = { ...type.processByOrigin };
            if (id) byOrigin.EMPLOYEE = byOrigin.APPLICATION = id;
            else {
              delete byOrigin.EMPLOYEE;
              delete byOrigin.APPLICATION;
            }
            onChange({ processByOrigin: byOrigin });
          },
        )}
      </div>
      <fieldset>
        <legend className="mb-1 text-sm font-medium">{t('rhMobAllowedOrigins')}</legend>
        <div className="flex flex-wrap gap-3">
          {config.origins.map((origin) => (
            <label key={origin.code} className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={type.origins.includes(origin.code)}
                onCheckedChange={(checked) =>
                  onChange({
                    origins:
                      checked === true ? [...type.origins, origin.code] : type.origins.filter((c) => c !== origin.code),
                  })
                }
              />
              {origin.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-1 text-sm font-medium">{t('rhMobRules')}</legend>
        <div className="flex flex-col gap-2">
          {RULES.map((code) => {
            const rule = type.rules.find((r) => r.rule === code);
            return (
              <div key={code} className="flex flex-wrap items-center gap-2 text-sm">
                <label className="flex w-80 items-center gap-2">
                  <Checkbox
                    checked={!!rule}
                    onCheckedChange={(checked) => setRule(code, checked === true ? {} : null)}
                  />
                  {t(`rhMobRule_${code}`)}
                </label>
                {rule && VALUED_RULES.includes(code) ? (
                  <Input
                    className="w-24"
                    type="number"
                    min="0"
                    value={rule.value ?? 0}
                    aria-label={t(`rhMobRule_${code}`)}
                    onChange={(e) => setRule(code, { value: Number(e.target.value) })}
                  />
                ) : null}
                {rule ? (
                  <NativeSelect
                    value={rule.severity}
                    aria-label={t('rhMobSeverity')}
                    onChange={(e) => setRule(code, { severity: e.target.value as Severity })}
                    wrapperClassName="w-44"
                  >
                    <NativeSelectOption value="BLOCKING">{t('rhMobBlocking')}</NativeSelectOption>
                    <NativeSelectOption value="WARNING">{t('rhMobWarning')}</NativeSelectOption>
                  </NativeSelect>
                ) : null}
              </div>
            );
          })}
        </div>
      </fieldset>
      <Field label={t('rhMobRequiredDocuments')}>
        <Input
          value={type.requiredDocuments.join(';')}
          onChange={(e) => onChange({ requiredDocuments: e.target.value.split(';') })}
          placeholder={t('rhMobSemicolon')}
        />
      </Field>
      <label className="flex items-center gap-2 text-sm">
        <Checkbox
          checked={!!type.confidential}
          onCheckedChange={(checked) => onChange({ confidential: checked === true })}
        />
        {t('rhMobConfidential')}
      </label>
    </div>
  );
}
