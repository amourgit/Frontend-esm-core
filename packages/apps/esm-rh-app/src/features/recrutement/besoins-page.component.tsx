import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import useSWR from 'swr';
import { Badge, Button, Input, Section } from '@egen/ui-kit';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import { todayDateOnly } from '../../domain/dates';
import { channelBlocker, remainingSeats, type ChannelContext } from '../../domain/recrutement/channels';
import { definitionOf, isReady, type ActivityState } from '../../domain/process/instance';
import {
  CHANNEL_STRATEGIES,
  needStatus,
  type ChannelStrategy,
  type RecruitmentNeed,
} from '../../domain/recrutement/needs';
import { ContractTypeOptions } from '../../shared/contract-types';
import { formatDate } from '../../shared/format';
import { listAll } from '../../shared/list-all';
import { useRhAccess, useRhPorts, useRhRole } from '../../shared/rh-data.context';
import { RhField } from '../../shared/rh-field.component';
import { RhPage } from '../../shared/rh-page.component';
import { RhEmpty, RhError, RhForbidden, RhLoading } from '../../shared/rh-page-state';
import { useEmploymentLabel } from '../../shared/use-employment-label';

const emptyForm = {
  positionId: '',
  requestedBy: '',
  headcount: '1',
  contractType: 'CDI',
  strategy: 'EXTERNAL' as ChannelStrategy,
  targetStartDate: '',
  justification: '',
};

export default function BesoinsPage() {
  const { t } = useTranslation();
  const ports = useRhPorts();
  const access = useRhAccess();
  const role = useRhRole();
  const employmentLabel = useEmploymentLabel();
  const [form, setForm] = useState(emptyForm);
  /** Justificatif, motif ou code saisi pour une activité ou une offre. */
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const allowed = access.can('view', 'recrutement');
  const {
    data,
    error: loadError,
    mutate,
  } = useSWR(allowed ? ['rh/recrutement/besoins', role] : null, async () => {
    const [needs, positions, employments, openings, applications, postingViews, movements, mobility] =
      await Promise.all([
        ports.commands.listRecruitmentNeeds(),
        listAll((page) => ports.repositories.positions.list(page)),
        listAll((page) => ports.repositories.employments.list(page)),
        listAll((page) => ports.repositories.openings.list(page)),
        listAll((page) => ports.repositories.applications.list(page)),
        ports.repositories.mobility.postings(),
        ports.repositories.mobility.list(),
        ports.repositories.mobility.config(),
      ]);
    return {
      needs,
      positions: positions.items,
      employments: employments.items,
      openings: openings.items,
      applications: applications.items,
      postings: postingViews.map((view) => view.posting),
      candidacies: postingViews.flatMap((view) => view.candidacies),
      droppedMovementIds: movements.filter((m) => m.status === 'REJECTED' || m.status === 'CANCELLED').map((m) => m.id),
      // Types de mouvement qu'un appel interne peut proposer.
      callTypes: mobility.types.filter(
        (type) =>
          type.active &&
          type.effect !== 'NONE' &&
          !type.confidential &&
          (!type.origins.length || type.origins.includes('APPLICATION')),
      ),
    };
  });
  const title = t('rhNeeds');

  if (!allowed || loadError || !data)
    return (
      <RhPage title={title}>
        {!allowed ? <RhForbidden /> : loadError ? <RhError error={loadError} /> : <RhLoading />}
      </RhPage>
    );

  const set = (patch: Partial<typeof emptyForm>) => setForm({ ...form, ...patch });
  const note = (key: string) => notes[key]?.trim() ?? '';
  const position = (id: string) => data.positions.find((item) => item.id === id);
  const context: ChannelContext = { ...data, today: todayDateOnly() };

  /** Les deux voies d'un besoin approuvé : ce qui est lancé, et ce qui peut l'être. */
  const channels = (need: RecruitmentNeed) => {
    const postings = data.postings.filter((p) => p.needId === need.id && p.status !== 'CANCELLED');
    const openings = data.openings.filter((o) => o.needId === need.id && o.status !== 'CANCELLED');
    const approved = needStatus(need) === 'APPROVED';
    const internal = channelBlocker(need, 'INTERNAL', context);
    const external = channelBlocker(need, 'EXTERNAL', context);
    const code = `${need.id}/code`;
    const closesOn = `${need.id}/closesOn`;
    const typeCode = `${need.id}/typeCode`;
    const field = (key: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setNotes({ ...notes, [key]: e.target.value });
    return (
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          {postings.map((p) => (
            <Badge key={p.id} variant="outline">
              <Link to="/rh/mobilite/appels">
                {p.reference} · {t(`rhMobPosting_${p.status}`)}
              </Link>
            </Badge>
          ))}
          {openings.map((o) => (
            <Badge key={o.id} variant="outline">
              <Link to="/rh/recrutement">{o.code}</Link>
            </Badge>
          ))}
          {approved ? (
            <span className="text-sm text-muted-foreground">
              {t('rhNeedRemaining', { count: remainingSeats(need, context) })}
            </span>
          ) : null}
        </div>
        {approved && !internal && access.can('update', 'mobilite') ? (
          <div className="flex flex-wrap items-center gap-2">
            <NativeSelect aria-label={t('rhNeedCallType')} value={notes[typeCode] ?? ''} onChange={field(typeCode)}>
              <NativeSelectOption value="">{t('rhNeedCallType')}</NativeSelectOption>
              {data.callTypes.map((type) => (
                <NativeSelectOption key={type.code} value={type.code}>
                  {type.label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            <Input
              type="date"
              aria-label={t('rhNeedCallClosesOn')}
              title={t('rhNeedCallClosesOn')}
              className="w-44"
              min={todayDateOnly()}
              value={notes[closesOn] ?? ''}
              onChange={field(closesOn)}
            />
            <Button
              type="button"
              size="sm"
              disabled={!note(typeCode) || !note(closesOn)}
              onClick={() =>
                void run(
                  () =>
                    ports.commands.createPosting({
                      needId: need.id,
                      title: position(need.positionId)?.title ?? need.reference,
                      positionId: need.positionId,
                      typeCode: note(typeCode),
                      opensOn: todayDateOnly(),
                      closesOn: note(closesOn),
                      seats: remainingSeats(need, context),
                    }),
                  () => setNotes({}),
                )
              }
            >
              {t('rhNeedCallCreate')}
            </Button>
          </div>
        ) : null}
        {approved && !external && access.can('create', 'recrutement') ? (
          <div className="flex flex-wrap items-center gap-2">
            <Input
              aria-label={t('rhLeaveTypeCode')}
              placeholder={t('rhLeaveTypeCode')}
              className="w-40"
              value={notes[code] ?? ''}
              onChange={field(code)}
            />
            <Button
              type="button"
              size="sm"
              disabled={!note(code)}
              onClick={() =>
                void run(
                  () =>
                    ports.commands.createOpening({ code: note(code), positionId: need.positionId, needId: need.id }),
                  () => setNotes({}),
                )
              }
            >
              {t('rhRecrutementNewOpening')}
            </Button>
          </div>
        ) : null}
        {approved && need.strategy === 'INTERNAL_THEN_EXTERNAL' && external && remainingSeats(need, context) ? (
          <p className="text-sm text-muted-foreground">
            {t('rhStrategy_EXTERNAL')} — {external}
          </p>
        ) : null}
      </div>
    );
  };

  const run = async (action: () => Promise<unknown>, done?: () => void) => {
    setError(null);
    try {
      await action();
      done?.();
      await mutate();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const activityRow = (need: RecruitmentNeed, state: ActivityState) => {
    const activity = definitionOf(need.process, state.activityId);
    const key = `${need.id}/${activity.id}`;
    const external = activity.owner.type === 'SERVICE';
    const open = needStatus(need) === 'IN_REVIEW' && state.status !== 'DONE' && isReady(need.process, state.activityId);
    const answer = (succeeded: boolean) =>
      run(
        () =>
          ports.commands.recordNeedActivity({
            needId: need.id,
            activityId: activity.id,
            succeeded,
            evidence: note(`${key}/evidence`) || undefined,
            reason: note(`${key}/reason`) || undefined,
          }),
        () => setNotes({}),
      );
    const input = (name: string, label: string) => (
      <Input
        aria-label={`${label} — ${activity.label}`}
        placeholder={label}
        className="w-52"
        value={notes[`${key}/${name}`] ?? ''}
        onChange={(e) => setNotes({ ...notes, [`${key}/${name}`]: e.target.value })}
      />
    );
    return (
      <li key={activity.id} className="flex flex-wrap items-center gap-2 py-2">
        <span className="min-w-48 font-medium">{activity.label}</span>
        <Badge variant="outline">
          {activity.owner.type === 'SERVICE'
            ? t(`rhService_${activity.owner.service}`, activity.owner.service)
            : t(`rhProcessRole_${activity.owner.role}`, activity.owner.role)}
        </Badge>
        <Badge variant={state.status === 'FAILED' ? 'destructive' : 'secondary'}>
          {t(`rhActivityStatus_${state.status}`)}
        </Badge>
        {state.dueDate && state.status === 'PENDING' ? (
          <span className={state.dueDate < todayDateOnly() ? 'text-sm text-destructive' : 'text-sm'}>
            {formatDate(state.dueDate)}
          </span>
        ) : null}
        {state.reason ? <span className="text-sm text-muted-foreground">{state.reason}</span> : null}
        {open ? (
          <>
            {external ? input('evidence', t('rhNeedEvidence')) : null}
            {input('reason', t('rhNeedRefusalReason'))}
            <Button type="button" size="sm" variant="outline" onClick={() => void answer(true)}>
              {t('rhNeedFavourable')}
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => void answer(false)}>
              {t('rhValidationsReject')}
            </Button>
          </>
        ) : null}
      </li>
    );
  };

  return (
    <RhPage
      title={title}
      actions={
        <Button asChild variant="outline">
          <Link to="/rh/recrutement">{t('rhNeedsBack')}</Link>
        </Button>
      }
    >
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {access.can('create', 'recrutement') ? (
        <Section title={t('rhNeedNew')}>
          <form
            className="grid gap-4 md:grid-cols-3"
            onSubmit={(event) => {
              event.preventDefault();
              void run(
                () =>
                  ports.commands.createRecruitmentNeed({
                    ...form,
                    headcount: Number(form.headcount),
                    targetStartDate: form.targetStartDate || undefined,
                  }),
                () => setForm(emptyForm),
              );
            }}
          >
            <RhField label={t('rhNeedPosition')} htmlFor="need-position" required>
              <NativeSelect
                id="need-position"
                value={form.positionId}
                onChange={(e) => set({ positionId: e.target.value })}
                required
              >
                <NativeSelectOption value="">{t('rhCommonChoose')}</NativeSelectOption>
                {data.positions.map((item) => (
                  <NativeSelectOption key={item.id} value={item.id}>
                    {item.code} — {item.title}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </RhField>
            <RhField label={t('rhNeedRequester')} htmlFor="need-requester" required>
              <NativeSelect
                id="need-requester"
                value={form.requestedBy}
                onChange={(e) => set({ requestedBy: e.target.value })}
                required
              >
                <NativeSelectOption value="">{t('rhCommonChoose')}</NativeSelectOption>
                {data.employments
                  .filter((item) => item.status === 'ACTIVE')
                  .map((item) => (
                    <NativeSelectOption key={item.id} value={item.id}>
                      {employmentLabel(item.id)}
                    </NativeSelectOption>
                  ))}
              </NativeSelect>
            </RhField>
            <RhField label={t('rhNeedHeadcount')} htmlFor="need-headcount" required>
              <Input
                id="need-headcount"
                type="number"
                min="1"
                value={form.headcount}
                onChange={(e) => set({ headcount: e.target.value })}
                required
              />
            </RhField>
            <RhField label={t('rhCommonContractType')} htmlFor="need-contract" required>
              <NativeSelect
                id="need-contract"
                value={form.contractType}
                onChange={(e) => set({ contractType: e.target.value })}
              >
                <ContractTypeOptions />
              </NativeSelect>
            </RhField>
            <RhField label={t('rhNeedStrategy')} htmlFor="need-strategy" required>
              <NativeSelect
                id="need-strategy"
                value={form.strategy}
                onChange={(e) => set({ strategy: e.target.value as ChannelStrategy })}
              >
                {CHANNEL_STRATEGIES.map((strategy) => (
                  <NativeSelectOption key={strategy} value={strategy}>
                    {t(`rhStrategy_${strategy}`)}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </RhField>
            <RhField label={t('rhRecrutementTargetStart')} htmlFor="need-start">
              <Input
                id="need-start"
                type="date"
                value={form.targetStartDate}
                onChange={(e) => set({ targetStartDate: e.target.value })}
              />
            </RhField>
            <div className="md:col-span-3">
              <RhField label={t('rhNeedJustification')} htmlFor="need-justification" required>
                <Input
                  id="need-justification"
                  value={form.justification}
                  onChange={(e) => set({ justification: e.target.value })}
                  required
                />
              </RhField>
            </div>
            <div>
              <Button type="submit">{t('rhNeedSubmit')}</Button>
            </div>
          </form>
        </Section>
      ) : null}

      <Section title={title} count={data.needs.length}>
        {!data.needs.length ? <RhEmpty title={t('rhCommonEmpty')} /> : null}
        {[...data.needs].reverse().map((need) => {
          const status = needStatus(need);
          const started =
            data.openings.some((o) => o.needId === need.id && o.status !== 'CANCELLED') ||
            data.postings.some((p) => p.needId === need.id && p.status !== 'CANCELLED');
          return (
            <article key={need.id} className="border-b py-4 last:border-b-0">
              <div className="flex flex-wrap items-center gap-2">
                <strong>{need.reference}</strong>
                <span>{position(need.positionId)?.title ?? need.positionId}</span>
                <Badge variant={status === 'REJECTED' ? 'destructive' : 'secondary'}>
                  {t(`rhNeedStatus_${status}`)}
                </Badge>
                <span className="text-sm text-muted-foreground">
                  {need.headcount} × {need.contractType} · {t(`rhStrategy_${need.strategy}`)} ·{' '}
                  {employmentLabel(need.requestedBy)}
                </span>
              </div>
              <p className="text-sm">{need.justification}</p>
              <ul>{need.process.activities.map((state) => activityRow(need, state))}</ul>
              {channels(need)}
              <div className="flex flex-wrap items-center gap-2">
                {(status === 'IN_REVIEW' || status === 'APPROVED') &&
                !started &&
                access.can('update', 'recrutement') ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => void run(() => ports.commands.cancelRecruitmentNeed(need.id))}
                  >
                    {t('rhCommonCancel')}
                  </Button>
                ) : null}
              </div>
            </article>
          );
        })}
      </Section>
    </RhPage>
  );
}
