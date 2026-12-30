import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import useSWR from 'swr';
import { Button, Checkbox, Input, Section } from '@egen/ui-kit';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import { todayDateOnly } from '../../domain/dates';
import { isTemporary } from '../../domain/mobilite/model';
import type { MovementInput } from '../../data/ports';
import { useRhAccess, useRhPorts } from '../../shared/rh-data.context';
import { RhPage } from '../../shared/rh-page.component';
import { RhError, RhForbidden, RhLoading } from '../../shared/rh-page-state';
import { useEmploymentLabel } from '../../shared/use-employment-label';
import { Comparison, Field, Findings, useAction } from './parts.component';
import { useMobilityData } from './use-mobility';

export default function MovementNewPage() {
  const { t } = useTranslation();
  const access = useRhAccess();
  const ports = useRhPorts();
  const navigate = useNavigate();
  const employmentLabel = useEmploymentLabel();
  const { data, error, refresh } = useMobilityData();
  const [params] = useSearchParams();
  const own = access.can('create', 'mobilite') && !access.can('view', 'persons');
  const [form, setForm] = useState({
    employmentId: params.get('employment') ?? (own ? (access.subject().employmentId ?? '') : ''),
    typeCode: '',
    originCode: own ? 'EMPLOYEE' : '',
    reasonCode: '',
    positionId: '',
    functionId: '',
    fte: '1',
    effectiveDate: todayDateOnly(),
    plannedEndDate: '',
    justification: '',
    disciplinaryCaseId: '',
    payrollImpact: false,
  });
  const set = (patch: Partial<typeof form>) => setForm((current) => ({ ...current, ...patch }));
  const { run, busy, alert } = useAction(refresh);

  const type = data?.config.types.find((item) => item.code === form.typeCode);
  const needsTarget = type && type.effect !== 'NONE';
  const complete = Boolean(
    form.employmentId &&
    type &&
    form.originCode &&
    form.reasonCode &&
    form.effectiveDate &&
    (!needsTarget || form.positionId),
  );
  const input: MovementInput = {
    employmentId: form.employmentId,
    typeCode: form.typeCode,
    originCode: form.originCode,
    reasonCode: form.reasonCode,
    target: {
      positionId: needsTarget ? form.positionId : undefined,
      functionId: form.functionId || undefined,
      fte: Number(form.fte),
    },
    effectiveDate: form.effectiveDate,
    plannedEndDate: form.plannedEndDate || null,
    justification: form.justification || undefined,
    disciplinaryCaseId: form.disciplinaryCaseId || undefined,
    payrollImpact: form.payrollImpact,
  };
  const { data: preview } = useSWR(complete ? ['rh/mobilite/preview', JSON.stringify(input)] : null, () =>
    ports.repositories.mobility.preview(input),
  );
  const title = t('rhMobNew');

  if (!access.can('create', 'mobilite'))
    return (
      <RhPage title={title}>
        <RhForbidden />
      </RhPage>
    );
  if (error)
    return (
      <RhPage title={title}>
        <RhError error={error} />
      </RhPage>
    );
  if (!data)
    return (
      <RhPage title={title}>
        <RhLoading />
      </RhPage>
    );

  const { config } = data;
  // Les types confidentiels sont réservés aux responsables RH.
  const types = config.types.filter((item) => item.active && (!item.confidential || access.can('update', 'mobilite')));
  const origins = config.origins.filter(
    (item) =>
      item.active && (!type?.origins.length || type.origins.includes(item.code)) && (!own || item.code === 'EMPLOYEE'),
  );
  const functions = data.links.filter((link) => link.positionId === form.positionId && link.validTo === null);
  const person = data.employments.find((e) => e.id === form.employmentId)?.personId;

  const choose = (
    key: 'employmentId' | 'typeCode' | 'originCode' | 'reasonCode' | 'positionId' | 'functionId' | 'disciplinaryCaseId',
    label: string,
    options: Array<[string, string]>,
  ) => (
    <Field label={t(label)}>
      <NativeSelect
        value={form[key]}
        onChange={(e) => set({ [key]: e.target.value, ...(key === 'positionId' ? { functionId: '' } : {}) })}
        wrapperClassName="w-full"
      >
        <NativeSelectOption value="">{t('rhMobChoose')}</NativeSelectOption>
        {options.map(([value, text]) => (
          <NativeSelectOption key={value} value={value}>
            {text}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </Field>
  );

  const save = (submit: boolean) =>
    run(async () => {
      const movement = await ports.commands.createMovement(input);
      // Un refus à la soumission laisse le brouillon : le dossier s'ouvre et dit pourquoi.
      if (submit) await ports.commands.submitMovement({ caseId: movement.id }).catch(() => undefined);
      navigate(`/rh/mobilite/${movement.id}`);
    });

  return (
    <RhPage title={title}>
      <Section title={t('rhMobRequest')}>
        <div className="grid gap-4 md:grid-cols-2">
          {choose(
            'employmentId',
            'rhMobAgent',
            data.employments
              .filter((e) => e.status === 'ACTIVE' && (!own || e.id === access.subject().employmentId))
              .map((e) => [e.id, employmentLabel(e.id)]),
          )}
          <Field label={t('rhMobType')}>
            <NativeSelect
              value={form.typeCode}
              onChange={(e) => set({ typeCode: e.target.value })}
              wrapperClassName="w-full"
            >
              <NativeSelectOption value="">{t('rhMobChoose')}</NativeSelectOption>
              {config.families.flatMap((family) =>
                types
                  .filter((item) => item.family === family.code)
                  .map((item) => (
                    <NativeSelectOption key={item.code} value={item.code}>
                      {family.label} : {item.label}
                    </NativeSelectOption>
                  )),
              )}
            </NativeSelect>
          </Field>
          {choose(
            'originCode',
            'rhMobOrigin',
            origins.map((o) => [o.code, o.label]),
          )}
          {choose(
            'reasonCode',
            'rhMobReason',
            config.reasons.filter((r) => r.active).map((r) => [r.code, r.label]),
          )}
          {needsTarget
            ? choose(
                'positionId',
                'rhMobTargetPosition',
                data.positions.map((p) => [
                  p.id,
                  `${p.code} — ${p.title}${p.occupancy.vacant ? ` (${t('rhPostesVacant')})` : ''}`,
                ]),
              )
            : null}
          {functions.length
            ? choose(
                'functionId',
                'rhMobChange_function',
                functions.map((link) => [
                  link.functionId,
                  data.functions.find((f) => f.id === link.functionId)?.name ?? link.functionId,
                ]),
              )
            : null}
          <Field label={t('rhMobEffectiveDate')}>
            <Input type="date" value={form.effectiveDate} onChange={(e) => set({ effectiveDate: e.target.value })} />
          </Field>
          {type && isTemporary(type.effect) ? (
            <Field label={t('rhMobPlannedEnd')}>
              <Input
                type="date"
                value={form.plannedEndDate}
                onChange={(e) => set({ plannedEndDate: e.target.value })}
              />
            </Field>
          ) : null}
          <Field label={t('rhMobChange_fte')}>
            <Input
              type="number"
              min="0.1"
              max="1"
              step="0.1"
              value={form.fte}
              onChange={(e) => set({ fte: e.target.value })}
            />
          </Field>
          {type?.rules.some((r) => r.rule === 'DISCIPLINARY_CASE_REQUIRED')
            ? choose(
                'disciplinaryCaseId',
                'rhMobDisciplinaryCase',
                data.relationCases.filter((c) => c.personId === person).map((c) => [c.id, c.subject]),
              )
            : null}
          <Field label={t('rhMobJustification')}>
            <Input value={form.justification} onChange={(e) => set({ justification: e.target.value })} />
          </Field>
          <label className="flex items-center gap-2 self-end text-sm">
            <Checkbox
              checked={form.payrollImpact}
              onCheckedChange={(checked) => set({ payrollImpact: checked === true })}
            />
            {t('rhMobPayrollImpact')}
          </label>
        </div>
      </Section>
      {complete && preview ? (
        <Section title={t('rhMobWhatChanges')}>
          <Comparison changes={preview.changes} />
          <div className="mt-4">
            <Findings findings={preview.findings} />
          </div>
        </Section>
      ) : null}
      {alert}
      <div className="flex flex-wrap gap-2">
        <Button type="button" disabled={!complete || busy} onClick={() => void save(true)}>
          {t('rhMobSubmit')}
        </Button>
        <Button type="button" variant="outline" disabled={!complete || busy} onClick={() => void save(false)}>
          {t('rhMobSaveDraft')}
        </Button>
        <Button type="button" variant="ghost" onClick={() => navigate('/rh/mobilite')}>
          {t('rhCommonCancel')}
        </Button>
      </div>
    </RhPage>
  );
}
