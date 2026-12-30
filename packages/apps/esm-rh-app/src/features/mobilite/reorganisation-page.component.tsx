import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import useSWR from 'swr';
import { Button, Checkbox, Input, Section } from '@egen/ui-kit';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import { todayDateOnly } from '../../domain/dates';
import { sourceAssignmentAt } from '../../domain/mobilite/rules';
import { isTemporary, type MovementStatus } from '../../domain/mobilite/model';
import type { BatchInput, BatchLine, BatchResult } from '../../data/ports';
import { useRhAccess, useRhPorts } from '../../shared/rh-data.context';
import { RhPage } from '../../shared/rh-page.component';
import { RhError, RhForbidden, RhLoading } from '../../shared/rh-page-state';
import { useEmploymentLabel } from '../../shared/use-employment-label';
import { Field, Findings, useAction } from './parts.component';
import { useMobilityData } from './use-mobility';
import { parseLines } from './parse-lines';

export default function ReorganisationPage() {
  const { t } = useTranslation();
  const access = useRhAccess();
  const ports = useRhPorts();
  const employmentLabel = useEmploymentLabel();
  const { data, error, refresh } = useMobilityData();
  const persons = useSWR(
    'rh/mobilite/persons',
    async () => (await ports.repositories.persons.list({ page: 1, pageSize: 10000 })).items,
  );
  const { run, busy, alert } = useAction(refresh);
  const [form, setForm] = useState({
    name: '',
    typeCode: '',
    originCode: 'ORGANISATION',
    reasonCode: 'RESTRUCTURING',
    effectiveDate: todayDateOnly(),
    plannedEndDate: '',
    together: true,
  });
  const [lines, setLines] = useState<BatchLine[]>([]);
  const [line, setLine] = useState({ employmentId: '', positionId: '' });
  const [pasted, setPasted] = useState('');
  const [rejected, setRejected] = useState<string[]>([]);
  const [report, setReport] = useState<BatchResult | null>(null);
  const [act, setAct] = useState({ reference: '', authority: '' });
  const title = t('rhMobReorganisation');

  if (!access.can('update', 'mobilite'))
    return (
      <RhPage title={title}>
        <RhForbidden />
      </RhPage>
    );
  if (error || persons.error)
    return (
      <RhPage title={title}>
        <RhError error={error ?? persons.error} />
      </RhPage>
    );
  if (!data || !persons.data)
    return (
      <RhPage title={title}>
        <RhLoading />
      </RhPage>
    );

  const set = (patch: Partial<typeof form>) => setForm({ ...form, ...patch });
  const me = access.subject().employmentId ?? '';
  const today = todayDateOnly();
  const type = data.config.types.find((item) => item.code === form.typeCode);
  const input: BatchInput = { ...form, plannedEndDate: form.plannedEndDate || null, lines };
  const fte = (employmentId: string) =>
    sourceAssignmentAt(data.assignments, employmentId, form.effectiveDate)?.fte ?? 1;
  const addLine = () => {
    setLines([...lines.filter((l) => l.employmentId !== line.employmentId), { ...line, fte: fte(line.employmentId) }]);
    setLine({ employmentId: '', positionId: '' });
  };
  const importLines = () => {
    const parsed = parseLines(pasted, {
      persons: persons.data!,
      employments: data.employments,
      positions: data.positions,
    });
    const incoming = parsed.lines.map((l) => ({ ...l, fte: fte(l.employmentId) }));
    setLines([...lines.filter((l) => !incoming.some((i) => i.employmentId === l.employmentId)), ...incoming]);
    setRejected(parsed.rejected);
  };

  const select = (label: string, value: string, options: Array<[string, string]>, pick: (v: string) => void) => (
    <Field label={t(label)}>
      <NativeSelect value={value} onChange={(e) => pick(e.target.value)} wrapperClassName="w-full">
        <NativeSelectOption value="">{t('rhMobChoose')}</NativeSelectOption>
        {options.map(([code, text]) => (
          <NativeSelectOption key={code} value={code}>
            {text}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </Field>
  );
  const ready = Boolean(
    form.name.trim() && form.typeCode && form.originCode && form.reasonCode && form.effectiveDate && lines.length,
  );
  const batches = [...new Set(data.cases.map((c) => c.batchId).filter(Boolean))] as string[];
  const apply = (action: () => Promise<BatchResult>) => run(async () => setReport(await action()));
  const bulk = (label: string, count: number, action: () => Promise<BatchResult>) =>
    count ? (
      <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => void apply(action)}>
        {t(label)} ({count})
      </Button>
    ) : null;

  return (
    <RhPage title={title} subtitle={t('rhMobReorganisationSubtitle')}>
      <Link className="text-sm text-primary underline-offset-4 hover:underline" to="/rh/mobilite">
        {t('rhMobBack')}
      </Link>
      {alert}
      <Section title={t('rhMobNewBatch')}>
        <div className="grid gap-3 md:grid-cols-3">
          <Field label={t('rhMobBatchName')}>
            <Input value={form.name} onChange={(e) => set({ name: e.target.value })} />
          </Field>
          {select(
            'rhMobType',
            form.typeCode,
            data.config.types
              .filter((i) => i.active && !i.confidential && i.effect !== 'NONE')
              .map((i) => [i.code, i.label]),
            (typeCode) => set({ typeCode }),
          )}
          {select(
            'rhMobOrigin',
            form.originCode,
            data.config.origins.filter((i) => i.active).map((i) => [i.code, i.label]),
            (originCode) => set({ originCode }),
          )}
          {select(
            'rhMobReason',
            form.reasonCode,
            data.config.reasons.filter((i) => i.active).map((i) => [i.code, i.label]),
            (reasonCode) => set({ reasonCode }),
          )}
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
        </div>
        <label className="mt-3 flex items-center gap-2 text-sm">
          <Checkbox checked={form.together} onCheckedChange={(checked) => set({ together: checked === true })} />
          {t('rhMobTogether')}
        </label>
        <div className="mt-4 grid gap-2 md:grid-cols-3">
          {select(
            'rhMobAgent',
            line.employmentId,
            data.employments.filter((e) => e.status === 'ACTIVE').map((e) => [e.id, employmentLabel(e.id)]),
            (employmentId) => setLine({ ...line, employmentId }),
          )}
          {select(
            'rhMobTargetPosition',
            line.positionId,
            data.positions.map((p) => [p.id, `${p.code} — ${p.title}`]),
            (positionId) => setLine({ ...line, positionId }),
          )}
          <Button
            type="button"
            variant="outline"
            className="self-end"
            disabled={!line.employmentId || !line.positionId}
            onClick={addLine}
          >
            {t('rhPosteAdd')}
          </Button>
        </div>
        <Field label={t('rhMobPaste')}>
          <textarea
            className="min-h-20 rounded-md border border-input bg-background p-2 font-mono text-sm"
            value={pasted}
            onChange={(e) => setPasted(e.target.value)}
          />
        </Field>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="mt-2"
          disabled={!pasted.trim()}
          onClick={importLines}
        >
          {t('rhMobImport')}
        </Button>
        {rejected.length ? (
          <p role="alert" className="mt-2 text-sm text-destructive">
            {t('rhMobRejectedLines')} : {rejected.join(' | ')}
          </p>
        ) : null}
        <BatchPreview
          input={ready ? input : null}
          lines={lines}
          remove={(id) => setLines(lines.filter((l) => l.employmentId !== id))}
        />
        <Button
          type="button"
          className="mt-3"
          disabled={!ready || busy}
          onClick={() =>
            void run(async () => {
              await ports.commands.createMovementBatch(input);
              setLines([]);
              setPasted('');
              set({ name: '' });
            })
          }
        >
          {t('rhMobCreateBatch')}
        </Button>
      </Section>

      {report ? (
        <div role="status" className="text-sm">
          {t('rhMobBatchDone')} : {report.done}
          {report.errors.map((e) => (
            <p key={e.reference} className="text-destructive">
              {e.reference} : {e.message}
            </p>
          ))}
        </div>
      ) : null}
      {batches.map((batchId) => {
        const cases = data.cases.filter((c) => c.batchId === batchId);
        const count = (status: MovementStatus) => cases.filter((c) => c.status === status).length;
        return (
          <Section key={batchId} title={cases[0].batchName ?? batchId} count={cases.length}>
            <ul className="mb-3 text-sm">
              {cases.map((c) => (
                <li key={c.id}>
                  <Link className="text-primary underline-offset-4 hover:underline" to={`/rh/mobilite/${c.id}`}>
                    {c.reference}
                  </Link>
                  {' : '}
                  {employmentLabel(c.employmentId)}, {t(`rhMobStatus_${c.status}`)}
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap items-end gap-2">
              {bulk('rhMobSubmitAll', count('DRAFT'), () => ports.commands.submitBatch({ batchId }))}
              {bulk('rhMobApproveAll', count('IN_REVIEW'), () =>
                ports.commands.approveBatchSteps({ batchId, actorEmploymentId: me }),
              )}
              {count('APPROVED') ? (
                <>
                  <Field label={t('rhMobReference')}>
                    <Input value={act.reference} onChange={(e) => setAct({ ...act, reference: e.target.value })} />
                  </Field>
                  <Field label={t('rhMobAuthority')}>
                    <Input value={act.authority} onChange={(e) => setAct({ ...act, authority: e.target.value })} />
                  </Field>
                  {bulk('rhMobDecideAll', count('APPROVED'), () =>
                    ports.commands.decideBatch({ batchId, ...act, decidedOn: today }),
                  )}
                </>
              ) : null}
              {bulk('rhMobExecuteAll', count('DECIDED'), () =>
                ports.commands.executeBatch({ batchId, takenOfficeOn: today }),
              )}
            </div>
          </Section>
        );
      })}
    </RhPage>
  );
}

function BatchPreview({
  input,
  lines,
  remove,
}: {
  input: BatchInput | null;
  lines: BatchLine[];
  remove: (id: string) => void;
}) {
  const { t } = useTranslation();
  const ports = useRhPorts();
  const employmentLabel = useEmploymentLabel();
  const positions = useSWR(
    'rh/mobilite/positions',
    async () => (await ports.repositories.positions.list({ page: 1, pageSize: 10000 })).items,
  );
  const preview = useSWR(input ? ['rh/mobilite/batch', JSON.stringify(input)] : null, () =>
    ports.repositories.mobility.previewBatch(input!),
  );
  return (
    <ul className="mt-3 flex flex-col gap-2 text-sm">
      {lines.map((line) => {
        const findings = preview.data?.find((p) => p.employmentId === line.employmentId)?.findings;
        return (
          <li key={line.employmentId} className="rounded-md border border-border p-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>
                {employmentLabel(line.employmentId)} → {positions.data?.find((p) => p.id === line.positionId)?.title}
              </span>
              <Button type="button" size="sm" variant="ghost" onClick={() => remove(line.employmentId)}>
                {t('rhCircuitRemoveStep')}
              </Button>
            </div>
            {findings ? <Findings findings={findings} /> : null}
          </li>
        );
      })}
    </ul>
  );
}
