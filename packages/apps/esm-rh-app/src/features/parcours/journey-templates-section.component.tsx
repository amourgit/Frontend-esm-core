import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR, { useSWRConfig } from 'swr';
import { Button, Input, Section } from '@egen/ui-kit';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import type { JourneyTemplate } from '../../domain/journey-templates';
import { todayDateOnly, type DateOnly } from '../../domain/dates';
import { useRhPorts } from '../../shared/rh-data.context';
import { useEmploymentLabel } from '../../shared/use-employment-label';

const KINDS: Record<JourneyTemplate['kind'], string> = {
  ONBOARDING: 'rhJourneyArrival',
  MOBILITY: 'rhJourneyMobility',
  OFFBOARDING: 'rhJourneyDeparture',
};
const emptyTask = () => ({ title: '', offsetDays: 0 });
const emptyForm = (): Omit<JourneyTemplate, 'id'> => ({ name: '', kind: 'ONBOARDING', automatic: false, tasks: [emptyTask()] });

export function JourneyTemplatesSection({
  employmentIds,
  applyOnly = false,
}: {
  employmentIds: string[];
  /** Depuis une fiche : appliquer seulement, sans gérer les modèles. */
  applyOnly?: boolean;
}) {
  const { t } = useTranslation();
  const ports = useRhPorts();
  const employmentLabel = useEmploymentLabel();
  const { mutate: mutateAll } = useSWRConfig();
  const { data: templates = [], mutate } = useSWR('rh/journey-templates', () => ports.commands.listJourneyTemplates());
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState<string | null>(null);
  const [target, setTarget] = useState({ employmentId: employmentIds.length === 1 ? employmentIds[0] : '', date: todayDateOnly() as string });
  const [message, setMessage] = useState<string | null>(null);

  const run = async (action: () => Promise<unknown>) => {
    setMessage(null);
    try {
      await action();
      await mutate();
      void mutateAll((key) => Array.isArray(key) && String(key[0]).startsWith('rh/'));
    } catch (err) {
      setMessage(err instanceof Error ? err.message : String(err));
    }
  };

  const patchTask = (index: number, change: Partial<JourneyTemplate['tasks'][number]>) =>
    setForm({ ...form, tasks: form.tasks.map((task, i) => (i === index ? { ...task, ...change } : task)) });

  const apply = (templateId: string) =>
    run(async () => {
      const count = await ports.commands.applyJourneyTemplate({
        templateId,
        employmentId: target.employmentId,
        date: target.date as DateOnly,
      });
      setMessage(t('rhJourneyApplied', { total: count }));
    });

  return (
    <Section title={t('rhJourneyTitle')} count={templates.length}>
      {message ? <p role="status" className="mb-2 text-sm text-muted-foreground">{message}</p> : null}
      <div className="flex flex-wrap gap-2">
        <NativeSelect value={target.employmentId} onChange={(e) => setTarget({ ...target, employmentId: e.target.value })} aria-label={t('rhLeaveRequestEmployment')} wrapperClassName="w-64">
          <NativeSelectOption value="">{t('rhLeaveRequestEmployment')}</NativeSelectOption>
          {employmentIds.map((id) => (
            <NativeSelectOption key={id} value={id}>{employmentLabel(id)}</NativeSelectOption>
          ))}
        </NativeSelect>
        <Input type="date" className="w-40" value={target.date} onChange={(e) => setTarget({ ...target, date: e.target.value })} aria-label={t('rhJourneyDate')} />
      </div>
      <ul className="mt-3 flex flex-col gap-2">
        {templates.map((template) => (
          <li key={template.id} className="flex flex-wrap items-center gap-2 text-sm">
            <span className="min-w-48 font-medium">{template.name}</span>
            <span className="text-muted-foreground">
              {t(KINDS[template.kind])} · {template.tasks.map((task) => task.title).join(', ')}
              {template.automatic ? ` · ${t('rhJourneyAutomatic')}` : ''}
            </span>
            <Button type="button" size="sm" variant="outline" disabled={!target.employmentId || !target.date} onClick={() => void apply(template.id)}>
              {t('rhJourneyApply')}
            </Button>
            {applyOnly ? null : (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  const { id, ...values } = template;
                  setEditing(id);
                  setForm(values);
                }}
              >
                {t('rhLeaveTypesEditAction')}
              </Button>
            )}
            {applyOnly ? null : (
            <Button type="button" size="sm" variant="ghost" onClick={() => void run(() => ports.commands.deleteJourneyTemplate(template.id))}>
              {t('rhCircuitDelete')}
            </Button>
            )}
          </li>
        ))}
      </ul>
      {applyOnly ? null : (
      <form
        className="mt-4 flex flex-col gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          void run(async () => {
            if (editing) await ports.commands.updateJourneyTemplate({ ...form, id: editing });
            else await ports.commands.createJourneyTemplate(form);
            setEditing(null);
            setForm(emptyForm());
          });
        }}
      >
        <div className="flex flex-wrap items-center gap-2">
          <Input className="w-56" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder={t('rhJourneyName')} aria-label={t('rhJourneyName')} />
          <NativeSelect value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as JourneyTemplate['kind'] })} aria-label={t('rhParcoursKind')} wrapperClassName="w-40">
            {Object.entries(KINDS).map(([value, key]) => (
              <NativeSelectOption key={value} value={value}>{t(key)}</NativeSelectOption>
            ))}
          </NativeSelect>
            <label className="flex items-center gap-1.5 text-sm">
              <input type="checkbox" checked={form.automatic} onChange={(e) => setForm({ ...form, automatic: e.target.checked })} />
              {t('rhJourneyAutomatic')}
            </label>
        </div>
        {form.tasks.map((task, index) => (
          <div key={index} className="flex flex-wrap gap-2">
            <Input className="w-64" required value={task.title} onChange={(e) => patchTask(index, { title: e.target.value })} placeholder={t('rhParcoursTaskTitle')} aria-label={t('rhParcoursTaskTitle')} />
            <Input className="w-32" type="number" step="1" required value={task.offsetDays} onChange={(e) => patchTask(index, { offsetDays: Number(e.target.value) })} aria-label={t('rhJourneyOffset')} title={t('rhJourneyOffset')} />
            <NativeSelect value={task.responsible ?? ''} onChange={(e) => patchTask(index, { responsible: e.target.value })} aria-label={t('rhJourneyResponsible')} wrapperClassName="w-56">
              <NativeSelectOption value="">{t('rhJourneyByManagers')}</NativeSelectOption>
              <NativeSelectOption value="person">{t('rhJourneyByPerson')}</NativeSelectOption>
              <NativeSelectOption value="manager">{t('rhCircuitSuperior')}</NativeSelectOption>
              {employmentIds.map((id) => (
                <NativeSelectOption key={id} value={id}>{employmentLabel(id)}</NativeSelectOption>
              ))}
            </NativeSelect>
            {form.tasks.length > 1 ? (
              <Button type="button" size="sm" variant="ghost" onClick={() => setForm({ ...form, tasks: form.tasks.filter((_, i) => i !== index) })}>
                {t('rhCircuitRemoveStep')}
              </Button>
            ) : null}
          </div>
        ))}
        <div className="flex gap-2">
          <Button type="button" size="sm" variant="outline" onClick={() => setForm({ ...form, tasks: [...form.tasks, emptyTask()] })}>{t('rhJourneyAddTask')}</Button>
          <Button type="submit" size="sm">{editing ? t('rhContractTypesSave') : t('rhJourneyCreate')}</Button>
        </div>
      </form>
      )}
    </Section>
  );
}
