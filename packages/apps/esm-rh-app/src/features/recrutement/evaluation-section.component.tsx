import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { Button, Input, Section } from '@egen/ui-kit';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import { DEFAULT_GRID, ranking, SCORE_MAX } from '../../domain/recrutement/evaluation';
import type { RecruitmentApplication } from '../../domain/recrutement/trunk';
import { useRhPorts, useRhRole } from '../../shared/rh-data.context';
import { RhEmpty, RhError, RhLoading } from '../../shared/rh-page-state';
import { useEmploymentLabel } from '../../shared/use-employment-label';

interface Props {
  offerKey: string;
  applications: RecruitmentApplication[];
  evaluatorIds: string[];
  nameOf: (application: RecruitmentApplication) => string;
}

/** Une ligne « Intitulé ; poids » par critère. */
const parseCriteria = (text: string) =>
  text
    .split('\n')
    .filter((line) => line.trim())
    .map((line, index) => {
      const [label, weight = '1'] = line.split(';');
      return { id: `c${index + 1}`, label: label.trim(), weight: Number(weight) };
    });

export function EvaluationSection({ offerKey, applications, evaluatorIds, nameOf }: Props) {
  const { t } = useTranslation();
  const ports = useRhPorts();
  const role = useRhRole();
  const employmentLabel = useEmploymentLabel();
  const [applicationKey, setApplicationKey] = useState('');
  const [evaluatorId, setEvaluatorId] = useState('');
  const [scores, setScores] = useState<Record<string, string>>({});
  const [comment, setComment] = useState('');
  const [newGrid, setNewGrid] = useState<{ name: string; criteria: string } | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const {
    data: board,
    error,
    mutate,
  } = useSWR(['rh/recrutement/evaluations', role], () => ports.commands.getEvaluationBoard());

  if (error) return <RhError error={error} />;
  if (!board) return <RhLoading />;

  const chosen = board.offerGrids.find((item) => item.offerKey === offerKey);
  const grid = chosen?.grid ?? board.grids[0] ?? DEFAULT_GRID;
  const locked = board.scorecards.some((item) => item.offerKey === offerKey);
  const ranked = ranking({ offerKey, grid }, applications, board.scorecards);
  const open = applications.filter((a) => a.offerKey === offerKey && a.stage !== 'CLOSED' && a.stage !== 'HIRED');

  const run = async (action: () => Promise<unknown>, done?: () => void) => {
    setFailure(null);
    try {
      await action();
      done?.();
      await mutate();
    } catch (err) {
      setFailure(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <Section title={t('rhEvaluation')}>
      {failure ? <p className="text-sm text-destructive">{failure}</p> : null}
      <div className="flex flex-wrap items-center gap-2">
        <NativeSelect
          aria-label={t('rhEvaluationGrid')}
          value={grid.id}
          disabled={locked}
          onChange={(e) => void run(() => ports.commands.setOfferGrid({ offerKey, gridId: e.target.value }))}
        >
          {board.grids.map((item) => (
            <NativeSelectOption key={item.id} value={item.id}>
              {item.name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <Button type="button" size="sm" variant="ghost" onClick={() => setNewGrid({ name: '', criteria: '' })}>
          {t('rhEvaluationNewGrid')}
        </Button>
      </div>

      {newGrid ? (
        <form
          className="mt-3 flex max-w-xl flex-col gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            void run(
              () =>
                ports.commands.saveEvaluationGrid({
                  name: newGrid.name,
                  criteria: parseCriteria(newGrid.criteria),
                }),
              () => setNewGrid(null),
            );
          }}
        >
          <Input
            aria-label={t('rhEvaluationGridName')}
            placeholder={t('rhEvaluationGridName')}
            value={newGrid.name}
            onChange={(e) => setNewGrid({ ...newGrid, name: e.target.value })}
          />
          <textarea
            aria-label={t('rhEvaluationCriteria')}
            placeholder={t('rhEvaluationCriteria')}
            className="rounded-md border bg-background p-2 text-sm"
            rows={4}
            value={newGrid.criteria}
            onChange={(e) => setNewGrid({ ...newGrid, criteria: e.target.value })}
          />
          <Button type="submit" size="sm" className="self-start">
            {t('rhCommonSave')}
          </Button>
        </form>
      ) : null}

      <h3 className="mt-4 font-medium">{t('rhEvaluationRanking')}</h3>
      {!ranked.length ? <RhEmpty title={t('rhCommonEmpty')} /> : null}
      <ol>
        {ranked.map((row) => (
          <li key={row.application.key} className="flex gap-3 border-b py-1 last:border-b-0">
            <span className="w-8">{row.rank}.</span>
            <span className="min-w-52">{nameOf(row.application)}</span>
            <strong>
              {row.score} / {SCORE_MAX}
            </strong>
            <span className="text-sm text-muted-foreground">
              {t('rhEvaluationEvaluators', { count: row.evaluators })}
            </span>
          </li>
        ))}
      </ol>

      {open.length ? (
        <form
          className="mt-4 flex flex-col gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            void run(
              () =>
                ports.commands.submitEvaluation({
                  applicationKey,
                  evaluatorId,
                  comment,
                  // Un champ vide n'est pas un zéro : la commande le refuse.
                  scores: Object.fromEntries(
                    grid.criteria.map((c) => [c.id, scores[c.id] ? Number(scores[c.id]) : NaN]),
                  ),
                }),
              () => {
                setScores({});
                setComment('');
              },
            );
          }}
        >
          <div className="flex flex-wrap gap-2">
            <NativeSelect
              aria-label={t('rhEvaluationCandidate')}
              value={applicationKey}
              onChange={(e) => setApplicationKey(e.target.value)}
              required
            >
              <NativeSelectOption value="">{t('rhEvaluationCandidate')}</NativeSelectOption>
              {open.map((a) => (
                <NativeSelectOption key={a.key} value={a.key}>
                  {nameOf(a)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            <NativeSelect
              aria-label={t('rhEvaluationEvaluator')}
              value={evaluatorId}
              onChange={(e) => setEvaluatorId(e.target.value)}
              required
            >
              <NativeSelectOption value="">{t('rhEvaluationEvaluator')}</NativeSelectOption>
              {evaluatorIds.map((id) => (
                <NativeSelectOption key={id} value={id}>
                  {employmentLabel(id)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
          {grid.criteria.map((criterion) => (
            <label key={criterion.id} className="flex items-center gap-3">
              <span className="min-w-64 text-sm">
                {criterion.label} (× {criterion.weight})
              </span>
              <Input
                type="number"
                min="0"
                max={SCORE_MAX}
                step="0.5"
                className="w-24"
                value={scores[criterion.id] ?? ''}
                onChange={(e) => setScores({ ...scores, [criterion.id]: e.target.value })}
                required
              />
            </label>
          ))}
          <Input
            aria-label={t('rhEvaluationComment')}
            placeholder={t('rhEvaluationComment')}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
          <Button type="submit" size="sm" className="self-start">
            {t('rhCommonSave')}
          </Button>
        </form>
      ) : null}
    </Section>
  );
}
