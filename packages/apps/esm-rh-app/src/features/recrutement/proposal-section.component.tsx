import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { Badge, Button, Input, Section } from '@egen/ui-kit';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import { todayDateOnly } from '../../domain/dates';
import { activeDecision, retainedKeys } from '../../domain/recrutement/deliberation';
import { liveProposal, proposalStatus, type Proposal } from '../../domain/recrutement/proposal';
import type { RecruitmentApplication } from '../../domain/recrutement/trunk';
import { ContractTypeOptions } from '../../shared/contract-types';
import { formatDate } from '../../shared/format';
import { useRhPorts, useRhRole } from '../../shared/rh-data.context';
import { RhField } from '../../shared/rh-field.component';

interface Props {
  offerKey: string;
  applications: RecruitmentApplication[];
  nameOf: (application: RecruitmentApplication) => string;
  onChanged: () => void;
}

const emptyForm = {
  applicationKey: '',
  contractType: 'CDI',
  startDate: '',
  endDate: '',
  termReason: '',
  fte: '1',
  expiresOn: '',
  notes: '',
};

export function ProposalSection({ offerKey, applications, nameOf, onChanged }: Props) {
  const { t } = useTranslation();
  const ports = useRhPorts();
  const role = useRhRole();
  const [form, setForm] = useState(emptyForm);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const { data: board, mutate } = useSWR(['rh/recrutement/evaluations', role], () =>
    ports.commands.getEvaluationBoard(),
  );
  if (!board) return null;

  const today = todayDateOnly();
  const decision = activeDecision(board.decisions, offerKey);
  const retained = decision ? retainedKeys(decision, applications) : null;
  const made = board.proposals.filter((p) => p.offerKey === offerKey);
  const eligible = applications.filter(
    (a) =>
      a.offerKey === offerKey &&
      a.stage !== 'CLOSED' &&
      a.stage !== 'HIRED' &&
      (!retained || retained.includes(a.key)) &&
      !liveProposal(made, a.key, today),
  );
  const set = (patch: Partial<typeof emptyForm>) => setForm({ ...form, ...patch });
  const note = (key: string) => notes[key]?.trim() ?? '';

  const run = async (action: () => Promise<unknown>, done?: () => void) => {
    setFailure(null);
    try {
      await action();
      done?.();
      await mutate();
      onChanged();
    } catch (err) {
      setFailure(err instanceof Error ? err.message : String(err));
    }
  };

  const row = (proposal: Proposal) => {
    const application = applications.find((a) => a.key === proposal.applicationKey);
    const status = proposalStatus(proposal, today);
    const hired = application?.stage === 'HIRED';
    const answer = (accepted: boolean) =>
      run(
        () => ports.commands.answerProposal({ proposalId: proposal.id, accepted, evidence: note(proposal.id) }),
        () => setNotes({}),
      );
    return (
      <li key={proposal.id} className="flex flex-wrap items-center gap-2 border-b py-2 last:border-b-0">
        <span className="min-w-52 font-medium">{application ? nameOf(application) : proposal.applicationKey}</span>
        <Badge variant="secondary">{t(`rhProposalStatus_${status}`)}</Badge>
        <span className="text-sm text-muted-foreground">
          {proposal.terms.contractType} · {formatDate(proposal.terms.startDate)}
          {proposal.terms.endDate ? ` → ${formatDate(proposal.terms.endDate)}` : ''} · {t('rhProposalExpiresOn')}{' '}
          {formatDate(proposal.expiresOn)}
        </span>
        {!hired && (status === 'SENT' || status === 'ACCEPTED' || status === 'EXPIRED') ? (
          <>
            <Input
              aria-label={`${t('rhProposalEvidence')} — ${application ? nameOf(application) : ''}`}
              placeholder={t('rhProposalEvidence')}
              className="w-64"
              value={notes[proposal.id] ?? ''}
              onChange={(e) => setNotes({ ...notes, [proposal.id]: e.target.value })}
            />
            {status === 'SENT' ? (
              <>
                <Button type="button" size="sm" disabled={!note(proposal.id)} onClick={() => void answer(true)}>
                  {t('rhProposalAccepted')}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!note(proposal.id)}
                  onClick={() => void answer(false)}
                >
                  {t('rhProposalDeclined')}
                </Button>
              </>
            ) : null}
            {([false, true] as const).map((closeApplication) => (
              <Button
                key={String(closeApplication)}
                type="button"
                size="sm"
                variant="ghost"
                disabled={!note(proposal.id)}
                onClick={() =>
                  void run(
                    () =>
                      ports.commands.withdrawProposal({
                        proposalId: proposal.id,
                        reason: note(proposal.id),
                        closeApplication,
                      }),
                    () => setNotes({}),
                  )
                }
              >
                {t(closeApplication ? 'rhProposalClose' : 'rhProposalWithdraw')}
              </Button>
            ))}
          </>
        ) : null}
      </li>
    );
  };

  return (
    <Section title={t('rhProposals')} count={made.length}>
      {failure ? <p className="text-sm text-destructive">{failure}</p> : null}
      <ul>{made.map(row)}</ul>
      {eligible.length ? (
        <form
          className="mt-3 grid gap-3 md:grid-cols-3"
          onSubmit={(event) => {
            event.preventDefault();
            const { applicationKey, expiresOn, fte, endDate, termReason, notes: terms, ...rest } = form;
            void run(
              () =>
                ports.commands.sendProposal({
                  applicationKey,
                  expiresOn,
                  terms: {
                    ...rest,
                    fte: Number(fte),
                    endDate: rest.contractType === 'CDI' ? undefined : endDate || undefined,
                    termReason: endDate ? undefined : termReason || undefined,
                    notes: terms || undefined,
                  },
                }),
              () => setForm(emptyForm),
            );
          }}
        >
          <RhField label={t('rhEvaluationCandidate')} htmlFor="proposal-candidate" required>
            <NativeSelect
              id="proposal-candidate"
              value={form.applicationKey}
              onChange={(e) => set({ applicationKey: e.target.value })}
              required
            >
              <NativeSelectOption value="">{t('rhCommonChoose')}</NativeSelectOption>
              {eligible.map((a) => (
                <NativeSelectOption key={a.key} value={a.key}>
                  {nameOf(a)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </RhField>
          <RhField label={t('rhCommonContractType')} htmlFor="proposal-contract" required>
            <NativeSelect
              id="proposal-contract"
              value={form.contractType}
              onChange={(e) => set({ contractType: e.target.value })}
            >
              <ContractTypeOptions />
            </NativeSelect>
          </RhField>
          <RhField label={t('rhRecrutementTargetStart')} htmlFor="proposal-start" required>
            <Input
              id="proposal-start"
              type="date"
              value={form.startDate}
              onChange={(e) => set({ startDate: e.target.value })}
              required
            />
          </RhField>
          {form.contractType !== 'CDI' ? (
            <>
              <RhField label={t('rhCommonEndDate')} htmlFor="proposal-end">
                <Input
                  id="proposal-end"
                  type="date"
                  min={form.startDate}
                  value={form.endDate}
                  onChange={(e) => set({ endDate: e.target.value })}
                />
              </RhField>
              <RhField label={t('rhRecrutementTermReason')} htmlFor="proposal-term">
                <Input
                  id="proposal-term"
                  value={form.termReason}
                  onChange={(e) => set({ termReason: e.target.value })}
                />
              </RhField>
            </>
          ) : null}
          <RhField label={t('rhAssignmentsFte')} htmlFor="proposal-fte" required>
            <Input
              id="proposal-fte"
              type="number"
              min="0.05"
              max="1"
              step="0.05"
              value={form.fte}
              onChange={(e) => set({ fte: e.target.value })}
              required
            />
          </RhField>
          <RhField label={t('rhProposalExpiresOn')} htmlFor="proposal-expires" required>
            <Input
              id="proposal-expires"
              type="date"
              min={today}
              value={form.expiresOn}
              onChange={(e) => set({ expiresOn: e.target.value })}
              required
            />
          </RhField>
          <RhField label={t('rhProposalNotes')} htmlFor="proposal-notes">
            <Input id="proposal-notes" value={form.notes} onChange={(e) => set({ notes: e.target.value })} />
          </RhField>
          <div className="self-end">
            <Button type="submit">{t('rhProposalSend')}</Button>
          </div>
        </form>
      ) : null}
    </Section>
  );
}
