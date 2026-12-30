import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import useSWR from 'swr';
import { Badge, Button, Input, Section } from '@egen/ui-kit';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import { todayDateOnly } from '../../domain/dates';
import { canDecideStep } from '../../domain/mobilite/circuit';
import { CLOSED_STATUSES, type StepOutcome } from '../../domain/mobilite/model';
import { useRhAccess, useRhPorts, useRhRole } from '../../shared/rh-data.context';
import { RhPage } from '../../shared/rh-page.component';
import { RhError, RhForbidden, RhLoading } from '../../shared/rh-page-state';
import { useEmploymentLabel } from '../../shared/use-employment-label';
import { ActsSection } from './acts-section.component';
import { download } from './download';
import { Comparison, Field, Findings, useAction } from './parts.component';
import { labelOf, useMobilityData } from './use-mobility';

export default function MovementDetailPage() {
  const { id = '' } = useParams();
  const { t } = useTranslation();
  const access = useRhAccess();
  const role = useRhRole();
  const ports = useRhPorts();
  const employmentLabel = useEmploymentLabel();
  const { data, error, refresh } = useMobilityData();
  const dossier = useSWR(['rh/mobilite/dossier', id, role], () => ports.repositories.mobility.get(id));
  const { run, busy, alert } = useAction(refresh);
  const [text, setText] = useState<Record<string, string>>({});
  const [file, setFile] = useState<File>();
  const value = (key: string, fallback = '') => text[key] ?? fallback;
  const bind = (key: string, fallback = '') => ({
    value: value(key, fallback),
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setText({ ...text, [key]: e.target.value }),
  });

  if (!access.can('view', 'mobilite'))
    return (
      <RhPage title={t('navMobility')}>
        <RhForbidden />
      </RhPage>
    );
  if (error || dossier.error)
    return (
      <RhPage title={t('navMobility')}>
        <RhError error={error ?? dossier.error} />
      </RhPage>
    );
  if (!data || !dossier.data)
    return (
      <RhPage title={t('navMobility')}>
        <RhLoading />
      </RhPage>
    );

  const { movement, type, steps, events, documents, decision, execution, linked, findings, changes, acts } =
    dossier.data;
  const me = access.subject().employmentId ?? '';
  const manage = access.can('update', 'mobilite');
  const rounds = steps.filter((s) => s.round === movement.round);
  const current = movement.status === 'IN_REVIEW' ? rounds.find((s) => s.order === movement.currentStep) : undefined;
  const mayDecide = Boolean(
    current && (current.approverEmploymentId !== null || manage) && canDecideStep(movement, current, me),
  );
  const open = !CLOSED_STATUSES.includes(movement.status) && movement.status !== 'IN_FORCE';
  const caseId = movement.id;

  const decide = (outcome: StepOutcome) =>
    run(() => ports.commands.decideMovementStep({ caseId, outcome, comment: value('comment'), actorEmploymentId: me }));
  const action = (label: string, onClick: () => unknown, variant: 'default' | 'outline' = 'default') => (
    <Button type="button" size="sm" variant={variant} disabled={busy} onClick={() => void onClick()}>
      {t(label)}
    </Button>
  );

  return (
    <RhPage
      title={`${movement.reference} : ${type.label}`}
      subtitle={employmentLabel(movement.employmentId)}
      actions={<Badge variant="outline">{t(`rhMobStatus_${movement.status}`)}</Badge>}
    >
      <Link className="text-sm text-primary underline-offset-4 hover:underline" to="/rh/mobilite">
        {t('rhMobBack')}
      </Link>
      {alert}

      <Section title={t('rhMobWhatChanges')}>
        <dl className="mb-4 grid gap-3 text-sm md:grid-cols-4">
          {[
            ['rhMobOrigin', labelOf(data.config.origins, movement.originCode)],
            ['rhMobReason', labelOf(data.config.reasons, movement.reasonCode)],
            ['rhMobEffectiveDate', movement.effectiveDate],
            ['rhMobPlannedEnd', movement.plannedEndDate ?? '—'],
            ['rhMobJustification', movement.justification ?? '—'],
            ['rhMobPayrollImpact', t(movement.payrollImpact ? 'rhMobYes' : 'rhMobNo')],
          ].map(([label, shown]) => (
            <div key={label}>
              <dt className="text-muted-foreground">{t(label)}</dt>
              <dd className="font-medium">{shown}</dd>
            </div>
          ))}
        </dl>
        <Comparison changes={changes} />
        {open ? (
          <div className="mt-4">
            <Findings findings={findings} />
          </div>
        ) : null}
      </Section>

      {steps.length ? (
        <Section title={t('rhMobCircuit')}>
          <ol className="flex flex-col gap-2 text-sm">
            {steps.map((step) => (
              <li key={step.id} className={step.id === current?.id ? 'font-semibold' : ''}>
                {step.order + 1}. {step.label}
                {' : '}
                {step.outcome
                  ? `${t(`rhMobOutcome_${step.outcome}`)}, ${employmentLabel(step.decidedBy!)}, ${step.decidedOn}`
                  : step.approverEmploymentId
                    ? employmentLabel(step.approverEmploymentId)
                    : t('rhMobOpenToHr')}
                {!step.outcome && step.dueDate ? ` (${t('rhMobDue')} ${step.dueDate})` : ''}
                {step.comment ? <span className="block font-normal text-muted-foreground">{step.comment}</span> : null}
              </li>
            ))}
          </ol>
          {manage && current && current.kind !== 'CONSENT' ? (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <NativeSelect {...bind('delegate')} aria-label={t('rhMobReassignTo')} wrapperClassName="w-72">
                <NativeSelectOption value="">{t('rhMobReassignTo')}</NativeSelectOption>
                {data.employments
                  .filter((e) => e.status === 'ACTIVE' && e.id !== movement.employmentId)
                  .map((e) => (
                    <NativeSelectOption key={e.id} value={e.id}>
                      {employmentLabel(e.id)}
                    </NativeSelectOption>
                  ))}
              </NativeSelect>
              <Input
                className="w-64"
                {...bind('delegateNote')}
                placeholder={t('rhMobReassignNote')}
                aria-label={t('rhMobReassignNote')}
              />
              {action(
                'rhMobReassign',
                () =>
                  run(() =>
                    ports.commands.reassignMovementStep({
                      caseId,
                      employmentId: value('delegate'),
                      note: value('delegateNote'),
                    }),
                  ),
                'outline',
              )}
            </div>
          ) : null}
          {mayDecide ? (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Input
                className="w-72"
                {...bind('comment')}
                placeholder={t('rhMobComment')}
                aria-label={t('rhMobComment')}
              />
              {action('rhMobFavourable', () => decide('FAVOURABLE'))}
              {action('rhMobUnfavourable', () => decide('UNFAVOURABLE'), 'outline')}
              {action('rhMobReturn', () => decide('RETURNED'), 'outline')}
            </div>
          ) : null}
        </Section>
      ) : null}

      {type.requiredDocuments.length || documents.length || manage ? (
        <Section title={t('rhMobDocuments')} count={documents.length}>
          {type.requiredDocuments.length ? (
            <p className="mb-2 text-sm text-muted-foreground">
              {t('rhMobRequired')} : {type.requiredDocuments.join(', ')}
            </p>
          ) : null}
          <ul className="text-sm">
            {documents.map((d) => (
              <li key={d.id}>
                {d.kind} : {d.reference} ({d.addedOn}){' '}
                {d.fileId
                  ? action(
                      'rhMobDownload',
                      () => run(async () => download(await ports.repositories.mobility.file(d.fileId!), d.fileName!)),
                      'outline',
                    )
                  : null}
              </li>
            ))}
          </ul>
          {manage && open ? (
            <div className="mt-3 flex flex-wrap gap-2">
              <Input
                className="w-64"
                list="rh-mob-documents"
                {...bind('docKind')}
                placeholder={t('rhMobDocumentKind')}
                aria-label={t('rhMobDocumentKind')}
              />
              <datalist id="rh-mob-documents">
                {type.requiredDocuments.map((kind) => (
                  <option key={kind} value={kind} />
                ))}
              </datalist>
              <Input
                className="w-48"
                {...bind('docRef')}
                placeholder={t('rhMobReference')}
                aria-label={t('rhMobReference')}
              />
              <input
                key={documents.length}
                type="file"
                aria-label={t('rhMobFile')}
                className="text-sm"
                onChange={(e) => setFile(e.target.files?.[0])}
              />
              {action(
                'rhMobAttach',
                () =>
                  run(async () => {
                    await ports.commands.addMovementDocument({
                      caseId,
                      kind: value('docKind'),
                      reference: value('docRef'),
                      file,
                    });
                    setText({});
                    setFile(undefined);
                  }),
                'outline',
              )}
            </div>
          ) : null}
        </Section>
      ) : null}

      {decision || execution ? (
        <Section title={t('rhMobDecisionExecution')}>
          {decision ? (
            <p className="text-sm">
              {t('rhMobDecision')} {decision.reference}, {decision.authority}, {decision.decidedOn}
            </p>
          ) : null}
          {execution ? (
            <p className="text-sm">
              {t('rhMobTookOffice')} {execution.takenOfficeOn}
              {execution.returnedOn ? `. ${t('rhMobReturned')} ${execution.returnedOn}` : ''}
            </p>
          ) : null}
        </Section>
      ) : null}

      {['DECIDED', 'IN_FORCE', 'COMPLETED'].includes(movement.status) ? (
        <ActsSection
          acts={acts}
          templates={data.config.actTemplates.filter(
            (a) => !a.typeCodes.length || a.typeCodes.includes(movement.typeCode),
          )}
          canIssue={manage}
          busy={busy}
          onIssue={(templateId) => void run(() => ports.commands.issueAct({ caseId, templateId }))}
        />
      ) : null}

      {manage && movement.status === 'APPROVED' ? (
        <Section title={t('rhMobRecordDecision')}>
          <div className="flex flex-wrap items-end gap-2">
            <Field label={t('rhMobReference')}>
              <Input {...bind('decRef')} />
            </Field>
            <Field label={t('rhMobAuthority')}>
              <Input {...bind('decBy')} />
            </Field>
            <Field label={t('rhMobDecisionDate')}>
              <Input type="date" {...bind('decOn', todayDateOnly())} />
            </Field>
            {action('rhMobRecordDecision', () =>
              run(() =>
                ports.commands.recordMovementDecision({
                  caseId,
                  reference: value('decRef'),
                  authority: value('decBy'),
                  decidedOn: value('decOn', todayDateOnly()),
                }),
              ),
            )}
          </div>
        </Section>
      ) : null}

      {manage && movement.status === 'DECIDED' ? (
        <Section title={t('rhMobTakeOffice')}>
          {linked.length ? <p className="mb-2 text-sm">{t('rhMobLinkedTogether')}</p> : null}
          <div className="flex flex-wrap items-end gap-2">
            <Field label={t('rhMobTookOffice')}>
              <Input
                type="date"
                max={todayDateOnly()}
                {...bind(
                  'office',
                  movement.effectiveDate <= todayDateOnly() ? movement.effectiveDate : todayDateOnly(),
                )}
              />
            </Field>
            {action('rhMobTakeOffice', () =>
              run(() =>
                ports.commands.executeMovement({
                  caseId,
                  takenOfficeOn: value(
                    'office',
                    movement.effectiveDate <= todayDateOnly() ? movement.effectiveDate : todayDateOnly(),
                  ),
                }),
              ),
            )}
          </div>
        </Section>
      ) : null}

      {manage && movement.status === 'IN_FORCE' ? (
        <Section title={t('rhMobTemporaryFollowUp')}>
          <div className="flex flex-wrap items-end gap-2">
            <Field label={t('rhMobComment')}>
              <Input {...bind('note')} />
            </Field>
            <Field label={t('rhMobPlannedEnd')}>
              <Input type="date" {...bind('newEnd', movement.plannedEndDate ?? '')} />
            </Field>
            {movement.plannedEndDate
              ? action(
                  'rhMobExtend',
                  () =>
                    run(() =>
                      ports.commands.extendMovement({ caseId, plannedEndDate: value('newEnd'), note: value('note') }),
                    ),
                  'outline',
                )
              : null}
            <Field label={t('rhMobLastDay')}>
              <Input type="date" max={todayDateOnly()} {...bind('lastDay', todayDateOnly())} />
            </Field>
            {action('rhMobEnd', () =>
              run(() =>
                ports.commands.endMovement({ caseId, lastDay: value('lastDay', todayDateOnly()), note: value('note') }),
              ),
            )}
          </div>
        </Section>
      ) : null}

      {manage && open ? (
        <Section title={t('rhMobManage')}>
          <div className="flex flex-wrap items-center gap-2">
            {movement.status === 'DRAFT'
              ? action('rhMobSubmit', () => run(() => ports.commands.submitMovement({ caseId })))
              : null}
            <Input
              className="w-72"
              {...bind('reason')}
              placeholder={t('rhMobReasonNote')}
              aria-label={t('rhMobReasonNote')}
            />
            {movement.status === 'IN_REVIEW' || movement.status === 'ON_HOLD'
              ? action(
                  movement.status === 'ON_HOLD' ? 'rhMobResume' : 'rhMobHold',
                  () =>
                    run(() =>
                      ports.commands.holdMovement({
                        caseId,
                        hold: movement.status === 'IN_REVIEW',
                        note: value('reason'),
                      }),
                    ),
                  'outline',
                )
              : null}
            {action(
              'rhMobCancelCase',
              () => run(() => ports.commands.cancelMovement({ caseId, note: value('reason') })),
              'outline',
            )}
          </div>
          {movement.status !== 'ON_HOLD' ? (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <NativeSelect {...bind('link')} aria-label={t('rhMobLink')} wrapperClassName="w-80">
                <NativeSelectOption value="">{t('rhMobLink')}</NativeSelectOption>
                {data.cases
                  .filter((c) => c.id !== caseId && !CLOSED_STATUSES.includes(c.status) && c.status !== 'IN_FORCE')
                  .map((c) => (
                    <NativeSelectOption key={c.id} value={c.id}>
                      {c.reference} : {employmentLabel(c.employmentId)}
                    </NativeSelectOption>
                  ))}
              </NativeSelect>
              {action(
                'rhMobLinkAction',
                () => run(() => ports.commands.linkMovements({ caseId, otherCaseId: value('link') })),
                'outline',
              )}
            </div>
          ) : null}
        </Section>
      ) : null}
      {!manage && movement.status === 'DRAFT' && movement.requestedBy === me
        ? action('rhMobSubmit', () => run(() => ports.commands.submitMovement({ caseId })))
        : null}

      {linked.length ? (
        <Section title={t('rhMobLinked')} count={linked.length}>
          <ul className="text-sm">
            {linked.map((c) => (
              <li key={c.id}>
                <Link className="text-primary underline-offset-4 hover:underline" to={`/rh/mobilite/${c.id}`}>
                  {c.reference}
                </Link>
                {' : '}
                {employmentLabel(c.employmentId)}
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      <Section title={t('rhMobHistory')} count={events.length}>
        <ul className="flex flex-col gap-1 text-sm">
          {events.map((event) => (
            <li key={event.id}>
              <span className="text-muted-foreground">{event.at.replace('T', ' ')}</span>{' '}
              {t(`rhMobEvent_${event.action.replace(':', '_')}`)}
              {event.actorEmploymentId ? `, ${employmentLabel(event.actorEmploymentId)}` : ''}
              {event.note ? ` : ${event.note}` : ''}
            </li>
          ))}
        </ul>
      </Section>
    </RhPage>
  );
}
