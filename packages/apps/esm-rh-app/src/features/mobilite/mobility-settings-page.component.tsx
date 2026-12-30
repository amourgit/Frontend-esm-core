import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Input, Section } from '@egen/ui-kit';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import type {
  ActorRule,
  MobilityConfig,
  MovementProcess,
  MovementType,
  ProcessStepDef,
  StepKind,
} from '../../domain/mobilite/model';
import { ACT_FIELDS } from '../../domain/mobilite/acts';
import { useRhAccess, useRhPorts } from '../../shared/rh-data.context';
import { RhPage } from '../../shared/rh-page.component';
import { RhError, RhForbidden, RhLoading } from '../../shared/rh-page-state';
import { useEmploymentLabel } from '../../shared/use-employment-label';
import { Field, useAction } from './parts.component';
import { TypeEditor } from './type-editor.component';
import { useMobilityData } from './use-mobility';

const ACTORS: ActorRule[] = ['employee', 'current_manager', 'current_manager_next', 'target_manager', 'hr', 'specific'];
const KINDS: StepKind[] = ['OPINION', 'INTERVIEW', 'CONSENT', 'APPROVAL'];
const newCode = () => `CUSTOM_${Date.now().toString(36).toUpperCase()}`;

export default function MobilitySettingsPage() {
  const { t } = useTranslation();
  const access = useRhAccess();
  const ports = useRhPorts();
  const employmentLabel = useEmploymentLabel();
  const { data, error, refresh } = useMobilityData();
  const [draft, setDraft] = useState<MobilityConfig | null>(null);
  const [edited, setEdited] = useState('');
  const { run, busy, alert } = useAction(async () => {
    await refresh();
    setDraft(null);
  });
  const title = t('rhMobSettings');

  if (!access.can('administer', 'mobilite'))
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

  const config = draft ?? data.config;
  const change = (patch: Partial<MobilityConfig>) => setDraft({ ...config, ...patch });
  const patchType = (code: string, patch: Partial<MovementType>) =>
    change({ types: config.types.map((type) => (type.code === code ? { ...type, ...patch } : type)) });
  const patchProcess = (id: string, patch: Partial<MovementProcess>) =>
    change({ processes: config.processes.map((p) => (p.id === id ? { ...p, ...patch } : p)) });
  const addType = () => {
    const code = newCode();
    change({
      types: [
        ...config.types,
        {
          code,
          label: t('rhMobNewType'),
          family: config.families[0].code,
          effect: 'REPLACE',
          direction: 'ANY',
          processId: config.processes[0].id,
          origins: [],
          rules: [{ rule: 'NO_OPEN_MOVEMENT', severity: 'BLOCKING' }],
          requiredDocuments: [],
          active: true,
          version: 0,
        },
      ],
    });
    setEdited(code);
  };
  const save = () =>
    run(() =>
      ports.commands.saveMobilityConfig({
        ...config,
        types: config.types.map((type) => ({
          ...type,
          requiredDocuments: type.requiredDocuments.map((d) => d.trim()).filter(Boolean),
        })),
      }),
    );

  return (
    <RhPage
      title={title}
      subtitle={t('rhMobSettingsSubtitle')}
      actions={
        <>
          <Button type="button" disabled={!draft || busy} onClick={() => void save()}>
            {t('rhContractTypesSave')}
          </Button>
          <Button type="button" variant="ghost" disabled={!draft} onClick={() => setDraft(null)}>
            {t('rhCommonCancel')}
          </Button>
        </>
      }
    >
      {alert}
      <Section title={t('rhMobTypes')} count={config.types.filter((type) => type.active).length}>
        {config.families.map((family) => (
          <div key={family.code} className="mb-4">
            <h3 className="mb-2 text-sm font-semibold">{family.label}</h3>
            <ul className="flex flex-col gap-2">
              {config.types
                .filter((type) => type.family === family.code)
                .map((type) => (
                  <li key={type.code} className="flex flex-col gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className={`min-w-72 ${type.active ? 'font-medium' : 'text-muted-foreground'}`}>
                        {type.label}
                      </span>
                      <span className="min-w-56 text-muted-foreground">{t(`rhMobEffect_${type.effect}`)}</span>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => patchType(type.code, { active: !type.active })}
                      >
                        {t(type.active ? 'rhMetiersDeactivate' : 'rhMetiersActivate')}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        aria-expanded={edited === type.code}
                        onClick={() => setEdited(edited === type.code ? '' : type.code)}
                      >
                        {t('rhMobConfigure')}
                      </Button>
                    </div>
                    {edited === type.code ? (
                      <TypeEditor type={type} config={config} onChange={(patch) => patchType(type.code, patch)} />
                    ) : null}
                  </li>
                ))}
            </ul>
          </div>
        ))}
        <Button type="button" size="sm" variant="outline" onClick={addType}>
          {t('rhMobAddType')}
        </Button>
      </Section>

      <Section title={t('rhMobProcesses')} count={config.processes.length}>
        {config.processes.map((process) => {
          const patchStep = (index: number, patch: Partial<ProcessStepDef>) =>
            patchProcess(process.id, { steps: process.steps.map((s, i) => (i === index ? { ...s, ...patch } : s)) });
          return (
            <div key={process.id} className="mb-4 flex flex-col gap-2 rounded-md border border-border p-3">
              <div className="flex flex-wrap items-center gap-3">
                <Input
                  className="w-72"
                  value={process.name}
                  aria-label={t('rhCircuitName')}
                  onChange={(e) => patchProcess(process.id, { name: e.target.value })}
                />
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={process.requiresDecisionAct}
                    onChange={(e) => patchProcess(process.id, { requiresDecisionAct: e.target.checked })}
                  />
                  {t('rhMobRequiresAct')}
                </label>
              </div>
              {process.steps.map((step, index) => (
                <div key={index} className="flex flex-wrap items-center gap-2">
                  <span className="w-6 text-sm text-muted-foreground">{index + 1}.</span>
                  <Input
                    className="w-64"
                    value={step.label}
                    aria-label={t('rhCircuitStep')}
                    placeholder={t('rhCircuitStep')}
                    onChange={(e) => patchStep(index, { label: e.target.value })}
                  />
                  <NativeSelect
                    value={step.kind}
                    aria-label={t('rhMobStepKind')}
                    wrapperClassName="w-44"
                    onChange={(e) => patchStep(index, { kind: e.target.value as StepKind })}
                  >
                    {KINDS.map((kind) => (
                      <NativeSelectOption key={kind} value={kind}>
                        {t(`rhMobKind_${kind}`)}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                  <NativeSelect
                    value={step.actor}
                    aria-label={t('rhCircuitApprover')}
                    wrapperClassName="w-56"
                    onChange={(e) => patchStep(index, { actor: e.target.value as ActorRule, employmentId: undefined })}
                  >
                    {ACTORS.map((actor) => (
                      <NativeSelectOption key={actor} value={actor}>
                        {t(`rhMobActor_${actor}`)}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                  {step.actor === 'specific' ? (
                    <NativeSelect
                      value={step.employmentId ?? ''}
                      aria-label={t('rhMobAgent')}
                      wrapperClassName="w-64"
                      onChange={(e) => patchStep(index, { employmentId: e.target.value })}
                    >
                      <NativeSelectOption value="">{t('rhMobChoose')}</NativeSelectOption>
                      {data.employments
                        .filter((e) => e.status === 'ACTIVE')
                        .map((e) => (
                          <NativeSelectOption key={e.id} value={e.id}>
                            {employmentLabel(e.id)}
                          </NativeSelectOption>
                        ))}
                    </NativeSelect>
                  ) : null}
                  <Input
                    className="w-28"
                    type="number"
                    min="1"
                    value={step.slaDays ?? ''}
                    placeholder={t('rhCircuitSla')}
                    aria-label={t('rhCircuitSla')}
                    onChange={(e) => patchStep(index, { slaDays: e.target.value ? Number(e.target.value) : undefined })}
                  />
                  {process.steps.length > 1 ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => patchProcess(process.id, { steps: process.steps.filter((_, i) => i !== index) })}
                    >
                      {t('rhCircuitRemoveStep')}
                    </Button>
                  ) : null}
                </div>
              ))}
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="self-start"
                onClick={() =>
                  patchProcess(process.id, { steps: [...process.steps, { label: '', kind: 'APPROVAL', actor: 'hr' }] })
                }
              >
                {t('rhCircuitAddStep')}
              </Button>
            </div>
          );
        })}
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() =>
            change({
              processes: [
                ...config.processes,
                {
                  id: newCode(),
                  name: t('rhMobNewProcess'),
                  requiresDecisionAct: true,
                  steps: [{ label: t('rhMobActor_hr'), kind: 'APPROVAL', actor: 'hr' }],
                },
              ],
            })
          }
        >
          {t('rhMobAddProcess')}
        </Button>
      </Section>

      {(['reasons', 'origins', 'families'] as const).map((list) => (
        <Section key={list} title={t(`rhMobList_${list}`)} count={config[list].length}>
          <ul className="flex flex-col gap-2">
            {config[list].map((item) => (
              <li key={item.code} className="flex flex-wrap items-center gap-2">
                <Input
                  className="w-80"
                  value={item.label}
                  aria-label={item.code}
                  onChange={(e) =>
                    change({
                      [list]: config[list].map((i) => (i.code === item.code ? { ...i, label: e.target.value } : i)),
                    })
                  }
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    change({
                      [list]: config[list].map((i) => (i.code === item.code ? { ...i, active: !i.active } : i)),
                    })
                  }
                >
                  {t(item.active ? 'rhMetiersDeactivate' : 'rhMetiersActivate')}
                </Button>
              </li>
            ))}
          </ul>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="mt-2"
            onClick={() => change({ [list]: [...config[list], { code: newCode(), label: '', active: true }] })}
          >
            {t('rhPosteAdd')}
          </Button>
        </Section>
      ))}

      <Section title={t('rhMobTemplates')} count={config.actTemplates.length}>
        <p className="mb-3 text-sm text-muted-foreground">
          {t('rhMobFields')} : {ACT_FIELDS.map((f) => `{{${f}}}`).join(' ')}
        </p>
        {config.actTemplates.map((template) => {
          const patch = (next: Partial<typeof template>) =>
            change({ actTemplates: config.actTemplates.map((a) => (a.id === template.id ? { ...a, ...next } : a)) });
          return (
            <div key={template.id} className="mb-3 flex flex-col gap-2 rounded-md border border-border p-3">
              <Input
                value={template.name}
                aria-label={t('rhMobTemplate')}
                onChange={(e) => patch({ name: e.target.value })}
              />
              <Input
                value={template.title}
                aria-label={t('rhMobCallTitle')}
                onChange={(e) => patch({ title: e.target.value })}
              />
              <textarea
                className="min-h-32 rounded-md border border-input bg-background p-2 text-sm"
                aria-label={t('rhMobBody')}
                value={template.body}
                onChange={(e) => patch({ body: e.target.value })}
              />
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="self-start"
                onClick={() => change({ actTemplates: config.actTemplates.filter((a) => a.id !== template.id) })}
              >
                {t('rhCircuitRemoveStep')}
              </Button>
            </div>
          );
        })}
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() =>
            change({
              actTemplates: [
                ...config.actTemplates,
                { id: newCode(), name: t('rhMobTemplate'), typeCodes: [], title: '{{type}}', body: '' },
              ],
            })
          }
        >
          {t('rhPosteAdd')}
        </Button>
      </Section>

      <Section title={t('rhMobGeneral')}>
        <div className="grid gap-3 md:grid-cols-2">
          <Field label={t('rhMobReminderDays')}>
            <Input
              type="number"
              min="1"
              value={config.reminderDays}
              onChange={(e) => change({ reminderDays: Number(e.target.value) })}
            />
          </Field>
          <Field label={t('rhMobMaxFile')}>
            <Input
              type="number"
              min="1"
              max="50"
              value={config.maxFileMb}
              onChange={(e) => change({ maxFileMb: Number(e.target.value) })}
            />
          </Field>
          <Field label={t('rhMobPrefix')}>
            <Input value={config.numberPrefix} onChange={(e) => change({ numberPrefix: e.target.value })} />
          </Field>
          <Field label={t('rhMobLevelOrder')}>
            <Input
              value={config.levelOrder.join(';')}
              onChange={(e) => change({ levelOrder: e.target.value.split(';').map((c) => c.trim()) })}
            />
          </Field>
        </div>
      </Section>
    </RhPage>
  );
}
