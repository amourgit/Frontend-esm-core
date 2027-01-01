import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { Badge, Button, Input, Section } from '@egen/ui-kit';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import { activeDecision, sittingMembers } from '../../domain/recrutement/deliberation';
import { ranking, SCORE_MAX } from '../../domain/recrutement/evaluation';
import type { RecruitmentApplication } from '../../domain/recrutement/trunk';
import { formatDate } from '../../shared/format';
import { useRhAccess, useRhPorts, useRhRole } from '../../shared/rh-data.context';
import { useEmploymentLabel } from '../../shared/use-employment-label';

interface Props {
  offerKey: string;
  applications: RecruitmentApplication[];
  memberOptions: string[];
  nameOf: (application: RecruitmentApplication) => string;
  /** Les statuts du suivi dépendent de la décision. */
  onDecided: () => void;
}

type Choice = '' | 'RETAINED' | 'WAITING';

export function DeliberationSection({ offerKey, applications, memberOptions, nameOf, onDecided }: Props) {
  const { t } = useTranslation();
  const ports = useRhPorts();
  const access = useRhAccess();
  const role = useRhRole();
  const employmentLabel = useEmploymentLabel();
  const [member, setMember] = useState('');
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [choices, setChoices] = useState<Record<string, Choice>>({});
  const [justification, setJustification] = useState('');
  const [failure, setFailure] = useState<string | null>(null);
  const { data: board, mutate } = useSWR(['rh/recrutement/evaluations', role], () =>
    ports.commands.getEvaluationBoard(),
  );
  // Le chargement et ses erreurs sont affichés par la section Évaluation.
  if (!board) return null;

  const committee = board.committees.find((c) => c.offerKey === offerKey);
  const decision = activeDecision(board.decisions, offerKey);
  const chosen = board.offerGrids.find((g) => g.offerKey === offerKey);
  const ranked = chosen ? ranking(chosen, applications, board.scorecards) : [];
  const canDecide = access.can('validate', 'recrutement');
  const nameByKey = (key: string) => {
    const found = applications.find((a) => a.key === key);
    return found ? nameOf(found) : key;
  };

  const run = async (action: () => Promise<unknown>, done?: () => void) => {
    setFailure(null);
    try {
      await action();
      done?.();
      await mutate();
      onDecided();
    } catch (err) {
      setFailure(err instanceof Error ? err.message : String(err));
    }
  };
  const setMembers = (memberIds: string[], chairId: string) =>
    run(() => ports.commands.setCommittee({ offerKey, memberIds, chairId }));
  // La liste d'attente suit l'ordre du classement.
  const keys = (choice: Choice) =>
    ranked.map((r) => r.application.key).filter((key) => (choices[key] ?? '') === choice);

  return (
    <>
      <Section title={t('rhCommittee')}>
        {failure ? <p className="text-sm text-destructive">{failure}</p> : null}
        <ul>
          {committee?.memberIds.map((id) => {
            const recusal = committee.recusals.find((r) => r.memberId === id);
            return (
              <li key={id} className="flex flex-wrap items-center gap-2 py-1">
                <span className="min-w-52">{employmentLabel(id)}</span>
                {committee.chairId === id ? <Badge variant="secondary">{t('rhCommitteeChair')}</Badge> : null}
                {recusal ? (
                  <Badge variant="destructive">
                    {t('rhCommitteeRecused')} — {recusal.reason}
                  </Badge>
                ) : null}
                {!decision && !recusal && sittingMembers(committee).includes(id) ? (
                  <>
                    <Input
                      aria-label={`${t('rhCommitteeConflict')} — ${employmentLabel(id)}`}
                      placeholder={t('rhCommitteeConflict')}
                      className="w-56"
                      value={reasons[id] ?? ''}
                      onChange={(e) => setReasons({ ...reasons, [id]: e.target.value })}
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={!reasons[id]?.trim()}
                      onClick={() =>
                        void run(() => ports.commands.recuseMember({ offerKey, memberId: id, reason: reasons[id] }))
                      }
                    >
                      {t('rhCommitteeRecuse')}
                    </Button>
                    {committee.chairId !== id ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => void setMembers(committee.memberIds, id)}
                      >
                        {t('rhCommitteeMakeChair')}
                      </Button>
                    ) : null}
                  </>
                ) : null}
              </li>
            );
          })}
        </ul>
        {!decision ? (
          <div className="flex flex-wrap items-center gap-2">
            <NativeSelect
              aria-label={t('rhCommitteeMember')}
              value={member}
              onChange={(e) => setMember(e.target.value)}
            >
              <NativeSelectOption value="">{t('rhCommitteeMember')}</NativeSelectOption>
              {memberOptions
                .filter((id) => !committee?.memberIds.includes(id))
                .map((id) => (
                  <NativeSelectOption key={id} value={id}>
                    {employmentLabel(id)}
                  </NativeSelectOption>
                ))}
            </NativeSelect>
            <Button
              type="button"
              size="sm"
              disabled={!member}
              onClick={() =>
                void setMembers([...(committee?.memberIds ?? []), member], committee?.chairId ?? member).then(() =>
                  setMember(''),
                )
              }
            >
              {t('rhCommitteeAdd')}
            </Button>
          </div>
        ) : null}
      </Section>

      <Section title={t('rhDecision')}>
        {decision ? (
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
              {formatDate(decision.decidedOn)} — {employmentLabel(decision.decidedBy)}
            </p>
            {(['retained', 'waiting'] as const).map((list) => (
              <div key={list}>
                <h3 className="font-medium">{t(`rhDecision_${list}`)}</h3>
                <ol className="list-inside list-decimal">
                  {decision[list].map((key) => (
                    <li key={key}>
                      {nameByKey(key)} — {decision.ranking.find((r) => r.applicationKey === key)?.score} / {SCORE_MAX}
                    </li>
                  ))}
                </ol>
              </div>
            ))}
            {decision.justification ? <p className="text-sm">{decision.justification}</p> : null}
            {canDecide ? (
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  aria-label={t('rhDecisionRevokeReason')}
                  placeholder={t('rhDecisionRevokeReason')}
                  className="w-72"
                  value={reasons.revoke ?? ''}
                  onChange={(e) => setReasons({ ...reasons, revoke: e.target.value })}
                />
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={!reasons.revoke?.trim()}
                  onClick={() =>
                    void run(
                      () => ports.commands.revokeDecision({ offerKey, reason: reasons.revoke }),
                      () => setReasons({}),
                    )
                  }
                >
                  {t('rhDecisionRevoke')}
                </Button>
              </div>
            ) : null}
          </div>
        ) : !ranked.length || !canDecide ? (
          <p className="text-sm text-muted-foreground">
            {t(canDecide ? 'rhDecisionNeedsScores' : 'rhDecisionNotAllowed')}
          </p>
        ) : (
          <form
            className="flex flex-col gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              void run(() =>
                ports.commands.recordDecision({
                  offerKey,
                  retained: keys('RETAINED'),
                  waiting: keys('WAITING'),
                  justification,
                }),
              );
            }}
          >
            {ranked.map((row) => (
              <label key={row.application.key} className="flex flex-wrap items-center gap-3">
                <span className="w-8">{row.rank}.</span>
                <span className="min-w-52">{nameOf(row.application)}</span>
                <NativeSelect
                  value={choices[row.application.key] ?? ''}
                  onChange={(e) => setChoices({ ...choices, [row.application.key]: e.target.value as Choice })}
                >
                  <NativeSelectOption value="">{t('rhDecision_rejected')}</NativeSelectOption>
                  <NativeSelectOption value="RETAINED">{t('rhDecision_retained')}</NativeSelectOption>
                  <NativeSelectOption value="WAITING">{t('rhDecision_waiting')}</NativeSelectOption>
                </NativeSelect>
              </label>
            ))}
            <Input
              aria-label={t('rhDecisionJustification')}
              placeholder={t('rhDecisionJustification')}
              value={justification}
              onChange={(e) => setJustification(e.target.value)}
            />
            <Button type="submit" size="sm" className="self-start" disabled={!keys('RETAINED').length}>
              {t('rhDecisionRecord')}
            </Button>
          </form>
        )}
      </Section>
    </>
  );
}
