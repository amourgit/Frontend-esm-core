import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import useSWR from 'swr';
import { Badge, Button, Input, Section } from '@egen/ui-kit';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import { todayDateOnly } from '../../domain/dates';
import { isPostingOpen, type Candidacy, type Posting } from '../../domain/mobilite/calls';
import { useRhAccess, useRhPorts, useRhRole } from '../../shared/rh-data.context';
import { RhPage } from '../../shared/rh-page.component';
import { RhEmpty, RhError, RhForbidden, RhLoading } from '../../shared/rh-page-state';
import { useEmploymentLabel } from '../../shared/use-employment-label';
import { download } from './download';
import { Field, useAction } from './parts.component';
import { useMobilityData } from './use-mobility';

const empty = () => ({
  title: '',
  description: '',
  positionId: '',
  typeCode: '',
  opensOn: todayDateOnly(),
  closesOn: '',
  seats: '1',
  seniority: '',
});

export default function AppelsPage() {
  const { t } = useTranslation();
  const access = useRhAccess();
  const role = useRhRole();
  const ports = useRhPorts();
  const employmentLabel = useEmploymentLabel();
  const { data, error } = useMobilityData();
  const calls = useSWR(['rh/mobilite/postings', role], () => ports.repositories.mobility.postings());
  const { run, busy, alert } = useAction(() => calls.mutate());
  const [form, setForm] = useState(empty);
  const [creating, setCreating] = useState(false);
  const [apply, setApply] = useState<{ postingId: string; motivation: string; file?: File } | null>(null);
  const [review, setReview] = useState<Record<string, { score: string; assessment: string; date: string }>>({});
  const title = t('rhMobCalls');

  if (!access.can('view', 'mobilite'))
    return (
      <RhPage title={title}>
        <RhForbidden />
      </RhPage>
    );
  if (error || calls.error)
    return (
      <RhPage title={title}>
        <RhError error={error ?? calls.error} />
      </RhPage>
    );
  if (!data || !calls.data)
    return (
      <RhPage title={title}>
        <RhLoading />
      </RhPage>
    );

  const manage = access.can('update', 'mobilite');
  const me = access.subject().employmentId ?? '';
  const today = todayDateOnly();
  const position = (id: string) => data.positions.find((p) => p.id === id);
  const types = data.config.types.filter(
    (type) =>
      type.active &&
      type.effect !== 'NONE' &&
      !type.confidential &&
      (!type.origins.length || type.origins.includes('APPLICATION')),
  );
  const set = (patch: Partial<ReturnType<typeof empty>>) => setForm({ ...form, ...patch });

  const create = () =>
    run(async () => {
      await ports.commands.createPosting({
        title: form.title,
        description: form.description || undefined,
        positionId: form.positionId,
        typeCode: form.typeCode,
        opensOn: form.opensOn,
        closesOn: form.closesOn,
        seats: Number(form.seats),
        minSeniorityMonths: form.seniority ? Number(form.seniority) : undefined,
      });
      setForm(empty());
      setCreating(false);
    });
  const status = (posting: Posting, value: Posting['status'], label: string) => (
    <Button
      type="button"
      size="sm"
      variant="outline"
      disabled={busy}
      onClick={() => void run(() => ports.commands.setPostingStatus({ postingId: posting.id, status: value }))}
    >
      {t(label)}
    </Button>
  );

  const candidacyRow = (candidacy: Candidacy) => {
    const state = review[candidacy.id] ?? {
      score: String(candidacy.score ?? ''),
      assessment: candidacy.assessment ?? '',
      date: today,
    };
    const patch = (next: Partial<typeof state>) => setReview({ ...review, [candidacy.id]: { ...state, ...next } });
    const open = !['SELECTED', 'WITHDRAWN'].includes(candidacy.status);
    const assess = (value: 'SHORTLISTED' | 'INTERVIEW' | 'NOT_SELECTED') =>
      run(() =>
        ports.commands.assessCandidacy({
          candidacyId: candidacy.id,
          status: value,
          score: state.score === '' ? undefined : Number(state.score),
          assessment: state.assessment || undefined,
        }),
      );
    return (
      <li key={candidacy.id} className="flex flex-col gap-2 rounded-md border border-border p-3">
        <div className="flex flex-wrap items-center gap-2">
          <strong>{employmentLabel(candidacy.employmentId)}</strong>
          <Badge variant="outline">{t(`rhMobCandidacy_${candidacy.status}`)}</Badge>
          <span className="text-muted-foreground">{candidacy.appliedOn}</span>
          {candidacy.fileId ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() =>
                void run(async () =>
                  download(await ports.repositories.mobility.file(candidacy.fileId!), candidacy.fileName!),
                )
              }
            >
              {candidacy.fileName}
            </Button>
          ) : null}
          {candidacy.movementId ? (
            <Link
              className="text-primary underline-offset-4 hover:underline"
              to={`/rh/mobilite/${candidacy.movementId}`}
            >
              {t('rhMobOpenCase')}
            </Link>
          ) : null}
        </div>
        <p>{candidacy.motivation}</p>
        {manage && open && candidacy.employmentId !== me ? (
          <div className="flex flex-wrap items-end gap-2">
            <Field label={t('rhMobScore')}>
              <Input
                className="w-24"
                type="number"
                min="0"
                max="20"
                value={state.score}
                onChange={(e) => patch({ score: e.target.value })}
              />
            </Field>
            <Field label={t('rhMobAssessment')}>
              <Input
                className="w-64"
                value={state.assessment}
                onChange={(e) => patch({ assessment: e.target.value })}
              />
            </Field>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => void assess('SHORTLISTED')}
            >
              {t('rhMobCandidacy_SHORTLISTED')}
            </Button>
            <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => void assess('INTERVIEW')}>
              {t('rhMobCandidacy_INTERVIEW')}
            </Button>
            <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={() => void assess('NOT_SELECTED')}>
              {t('rhMobCandidacy_NOT_SELECTED')}
            </Button>
            <Field label={t('rhMobEffectiveDate')}>
              <Input type="date" value={state.date} onChange={(e) => patch({ date: e.target.value })} />
            </Field>
            <Button
              type="button"
              size="sm"
              disabled={busy}
              onClick={() =>
                void run(() => ports.commands.selectCandidacy({ candidacyId: candidacy.id, effectiveDate: state.date }))
              }
            >
              {t('rhMobSelect')}
            </Button>
          </div>
        ) : null}
        {candidacy.employmentId === me && !['SELECTED', 'NOT_SELECTED', 'WITHDRAWN'].includes(candidacy.status) ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="self-start"
            disabled={busy}
            onClick={() => void run(() => ports.commands.withdrawCandidacy({ candidacyId: candidacy.id }))}
          >
            {t('rhMobWithdraw')}
          </Button>
        ) : null}
      </li>
    );
  };

  return (
    <RhPage
      title={title}
      subtitle={t('rhMobCallsSubtitle')}
      actions={
        manage ? (
          <Button type="button" onClick={() => setCreating(!creating)}>
            {t('rhMobNewCall')}
          </Button>
        ) : null
      }
    >
      <Link className="text-sm text-primary underline-offset-4 hover:underline" to="/rh/mobilite">
        {t('rhMobBack')}
      </Link>
      {alert}
      {creating ? (
        <Section title={t('rhMobNewCall')}>
          <div className="grid gap-3 md:grid-cols-2">
            <Field label={t('rhMobCallTitle')}>
              <Input value={form.title} onChange={(e) => set({ title: e.target.value })} />
            </Field>
            <Field label={t('rhMobTargetPosition')}>
              <NativeSelect
                value={form.positionId}
                onChange={(e) => set({ positionId: e.target.value })}
                wrapperClassName="w-full"
              >
                <NativeSelectOption value="">{t('rhMobChoose')}</NativeSelectOption>
                {data.positions.map((p) => (
                  <NativeSelectOption key={p.id} value={p.id}>
                    {p.code} — {p.title}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
            <Field label={t('rhMobType')}>
              <NativeSelect
                value={form.typeCode}
                onChange={(e) => set({ typeCode: e.target.value })}
                wrapperClassName="w-full"
              >
                <NativeSelectOption value="">{t('rhMobChoose')}</NativeSelectOption>
                {types.map((type) => (
                  <NativeSelectOption key={type.code} value={type.code}>
                    {type.label}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
            <Field label={t('rhMobDescription')}>
              <Input value={form.description} onChange={(e) => set({ description: e.target.value })} />
            </Field>
            <Field label={t('rhMobOpensOn')}>
              <Input type="date" value={form.opensOn} onChange={(e) => set({ opensOn: e.target.value })} />
            </Field>
            <Field label={t('rhMobClosesOn')}>
              <Input type="date" value={form.closesOn} onChange={(e) => set({ closesOn: e.target.value })} />
            </Field>
            <Field label={t('rhMobSeats')}>
              <Input type="number" min="1" value={form.seats} onChange={(e) => set({ seats: e.target.value })} />
            </Field>
            <Field label={t('rhMobRule_MIN_SENIORITY_MONTHS')}>
              <Input
                type="number"
                min="0"
                value={form.seniority}
                onChange={(e) => set({ seniority: e.target.value })}
              />
            </Field>
          </div>
          <Button type="button" className="mt-3" disabled={busy} onClick={() => void create()}>
            {t('rhMobSaveDraft')}
          </Button>
        </Section>
      ) : null}

      {calls.data.length === 0 ? (
        <Section title={t('rhMobCalls')} count={0}>
          <RhEmpty title={t('rhMobNoCall')} description={t('rhMobNoCallHint')} />
        </Section>
      ) : null}
      {calls.data.map(({ posting, candidacies }) => {
        const mine = candidacies.some((c) => c.employmentId === me);
        return (
          <Section key={posting.id} title={`${posting.reference} : ${posting.title}`} count={candidacies.length}>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <Badge variant="outline">{t(`rhMobPosting_${posting.status}`)}</Badge>
              <span>{position(posting.positionId)?.title}</span>
              <span className="text-muted-foreground">
                {posting.opensOn} → {posting.closesOn}, {t('rhMobSeats')} : {posting.seats}
              </span>
              {manage && (posting.status === 'DRAFT' || posting.status === 'CLOSED')
                ? status(posting, 'OPEN', 'rhMobPublish')
                : null}
              {manage && posting.status === 'OPEN' ? status(posting, 'CLOSED', 'rhMobCloseCall') : null}
              {manage && !['FILLED', 'CANCELLED'].includes(posting.status)
                ? status(posting, 'CANCELLED', 'rhMobCancelCall')
                : null}
              {me && !mine && isPostingOpen(posting, today) ? (
                <Button type="button" size="sm" onClick={() => setApply({ postingId: posting.id, motivation: '' })}>
                  {t('rhMobApply')}
                </Button>
              ) : null}
            </div>
            {posting.description ? <p className="mt-2 text-sm">{posting.description}</p> : null}
            {apply?.postingId === posting.id ? (
              <div className="mt-3 flex flex-col gap-2">
                <Field label={t('rhMobMotivation')}>
                  <textarea
                    className="min-h-24 rounded-md border border-input bg-background p-2 text-sm"
                    value={apply.motivation}
                    onChange={(e) => setApply({ ...apply, motivation: e.target.value })}
                  />
                </Field>
                <Field label={t('rhMobCv')}>
                  <input type="file" onChange={(e) => setApply({ ...apply, file: e.target.files?.[0] })} />
                </Field>
                <Button
                  type="button"
                  className="self-start"
                  disabled={busy}
                  onClick={() =>
                    void run(async () => {
                      await ports.commands.applyToPosting({
                        postingId: posting.id,
                        employmentId: me,
                        motivation: apply.motivation,
                        file: apply.file,
                      });
                      setApply(null);
                    })
                  }
                >
                  {t('rhMobSendCandidacy')}
                </Button>
              </div>
            ) : null}
            {candidacies.length ? (
              <ul className="mt-3 flex flex-col gap-2 text-sm">{candidacies.map(candidacyRow)}</ul>
            ) : null}
          </Section>
        );
      })}
    </RhPage>
  );
}
