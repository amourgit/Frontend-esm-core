import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR, { useSWRConfig } from 'swr';
import { Badge, Button, Input, Section, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@egen/ui-kit';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../shared/rh-dialog';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import type { Certification, Evaluation, Objective, ReviewCycle, Skill } from '../../domain/performance';
import type { DateOnly } from '../../domain/dates';
import type { Employment, Person } from '../../domain/hr';
import { personDisplayName } from '../../domain/hr';
import { useRhAccess, useRhPorts, useRhRole } from '../../shared/rh-data.context';
import { RhField } from '../../shared/rh-field.component';
import { RhPage } from '../../shared/rh-page.component';
import { RhEmpty, RhError, RhForbidden, RhLoading } from '../../shared/rh-page-state';

interface PerformanceData {
  cycles: ReviewCycle[];
  objectives: Objective[];
  evaluations: Evaluation[];
  skills: Skill[];
  certifications: Certification[];
  employments: Employment[];
  persons: Person[];
}

export default function PerformancePage() {
  const { t } = useTranslation();
  const ports = useRhPorts();
  const access = useRhAccess();
  const role = useRhRole();
  const { mutate } = useSWRConfig();
  const [cycleForm, setCycleForm] = useState({ code: '', name: '', startDate: '', endDate: '' });
  const [objectiveForm, setObjectiveForm] = useState({ cycleId: '', employmentId: '', title: '', target: '' });
  const [evaluationForm, setEvaluationForm] = useState({ cycleId: '', employmentId: '' });
  const [talentForm, setTalentForm] = useState({ personId: '', kind: 'skill' as 'skill' | 'certification', name: '', level: '3', issuer: '', issuedAt: '', expiresAt: '' });
  const [selfEval, setSelfEval] = useState<{ evaluationId: string; rating: string; comment: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const subject = access.subject();
  const allowed = access.can('view', 'performance') || access.can('view', 'talents') || access.can('view', 'rh');

  const { data, error: loadError, isLoading } = useSWR<PerformanceData>(
    allowed ? ['rh/performance', role] : null,
    async () => {
      const [cycles, objectives, evaluations, skills, certifications, employments, persons] = await Promise.all([
        ports.repositories.reviewCycles.list({ page: 1, pageSize: 100 }),
        ports.repositories.objectives.list({ page: 1, pageSize: 500 }),
        ports.repositories.evaluations.list({ page: 1, pageSize: 500 }),
        ports.repositories.skills.list({ page: 1, pageSize: 500 }),
        ports.repositories.certifications.list({ page: 1, pageSize: 500 }),
        ports.repositories.employments.list({ page: 1, pageSize: 500 }),
        ports.repositories.persons.list({ page: 1, pageSize: 500 }),
      ]);
      return {
        cycles: cycles.items,
        objectives: objectives.items,
        evaluations: evaluations.items,
        skills: skills.items,
        certifications: certifications.items,
        employments: employments.items,
        persons: persons.items,
      };
    },
  );

  const refresh = () => void mutate((key) => Array.isArray(key) && String(key[0]).startsWith('rh/'));

  const employmentLabel = (employmentId: string) => {
    const employment = data?.employments.find((item) => item.id === employmentId);
    const person = employment ? data?.persons.find((p) => p.id === employment.personId) : undefined;
    return person && employment ? `${personDisplayName(person)} — ${employment.positionTitle ?? employment.contractType}` : employmentId;
  };
  const personLabel = (personId: string) => {
    const person = data?.persons.find((item) => item.id === personId);
    return person ? personDisplayName(person) : personId;
  };
  const cycleName = (cycleId: string) => data?.cycles.find((item) => item.id === cycleId)?.name ?? cycleId;

  const run = async (action: () => Promise<unknown>, close?: () => void) => {
    setError(null);
    try {
      await action();
      close?.();
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  if (!allowed) return <RhPage title={t('rhPerformanceTitle')}><RhForbidden /></RhPage>;
  if (isLoading) return <RhPage title={t('rhPerformanceTitle')}><RhLoading /></RhPage>;
  if (loadError) return <RhPage title={t('rhPerformanceTitle')}><RhError error={loadError} /></RhPage>;
  if (!data) return <RhPage title={t('rhPerformanceTitle')}><RhEmpty title={t('rhCommonEmpty')} /></RhPage>;

  const employmentOptions = data.employments.map((employment) => (
    <NativeSelectOption key={employment.id} value={employment.id}>{employmentLabel(employment.id)}</NativeSelectOption>
  ));

  return (
    <RhPage title={t('rhPerformanceTitle')}>
      <Section
        title={t('rhPerformanceCycles')}
        count={data.cycles.length}
        actions={
          <div className="flex flex-wrap items-end gap-2">
            <Input placeholder={t('rhLeaveTypeCode')} value={cycleForm.code} onChange={(e) => setCycleForm({ ...cycleForm, code: e.target.value })} className="w-28" />
            <Input placeholder={t('rhPerformanceCycleName')} value={cycleForm.name} onChange={(e) => setCycleForm({ ...cycleForm, name: e.target.value })} className="w-48" />
            <Input type="date" value={cycleForm.startDate} onChange={(e) => setCycleForm({ ...cycleForm, startDate: e.target.value })} aria-label={t('rhCommonStartDate')} className="w-36" />
            <Input type="date" value={cycleForm.endDate} onChange={(e) => setCycleForm({ ...cycleForm, endDate: e.target.value })} aria-label={t('rhCommonEndDate')} className="w-36" />
            <Button type="button" size="sm" onClick={() => void run(() => ports.commands.createReviewCycle({
              code: cycleForm.code, name: cycleForm.name,
              startDate: cycleForm.startDate as DateOnly, endDate: cycleForm.endDate as DateOnly,
            }))}>{t('rhCommonAdd')}</Button>
          </div>
        }
      >
        {data.cycles.length === 0 ? <RhEmpty title={t('rhCommonEmpty')} /> : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('rhLeaveTypeCode')}</TableHead>
                <TableHead>{t('rhPerformanceCycleName')}</TableHead>
                <TableHead>{t('rhCommonStartDate')}</TableHead>
                <TableHead>{t('rhCommonEndDate')}</TableHead>
                <TableHead>{t('rhCommonStatus')}</TableHead>
                <TableHead>{t('rhCommonActions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.cycles.map((cycle) => (
                <TableRow key={cycle.id}>
                  <TableCell className="font-medium">{cycle.code}</TableCell>
                  <TableCell>{cycle.name}</TableCell>
                  <TableCell>{cycle.startDate}</TableCell>
                  <TableCell>{cycle.endDate}</TableCell>
                  <TableCell><Badge variant={cycle.status === 'OPEN' ? 'secondary' : 'outline'}>{cycle.status}</Badge></TableCell>
                  <TableCell>
                    {cycle.status === 'DRAFT' ? (
                      <Button type="button" size="sm" variant="outline" onClick={() => void run(() => ports.commands.transitionReviewCycle({ cycleId: cycle.id, status: 'OPEN' }))}>{t('rhPerformanceOpen')}</Button>
                    ) : null}
                    {cycle.status === 'OPEN' ? (
                      <Button type="button" size="sm" variant="outline" onClick={() => void run(() => ports.commands.transitionReviewCycle({ cycleId: cycle.id, status: 'CLOSED' }))}>{t('rhPerformanceClose')}</Button>
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Section>

      <Section
        title={t('rhPerformanceObjectives')}
        count={data.objectives.length}
        actions={
          <div className="flex flex-wrap items-end gap-2">
            <NativeSelect value={objectiveForm.cycleId} onChange={(e) => setObjectiveForm({ ...objectiveForm, cycleId: e.target.value })} aria-label={t('rhPerformanceCycle')} wrapperClassName="w-44">
              <NativeSelectOption value="">{t('rhPerformanceCycle')}</NativeSelectOption>
              {data.cycles.map((cycle) => <NativeSelectOption key={cycle.id} value={cycle.id}>{cycle.name}</NativeSelectOption>)}
            </NativeSelect>
            <NativeSelect value={objectiveForm.employmentId} onChange={(e) => setObjectiveForm({ ...objectiveForm, employmentId: e.target.value })} aria-label={t('rhLeaveRequestEmployment')} wrapperClassName="w-56">
              <NativeSelectOption value="">{t('rhLeaveRequestEmployment')}</NativeSelectOption>
              {employmentOptions}
            </NativeSelect>
            <Input placeholder={t('rhPerformanceObjectiveTitle')} value={objectiveForm.title} onChange={(e) => setObjectiveForm({ ...objectiveForm, title: e.target.value })} className="w-56" />
            <Input placeholder={t('rhPerformanceObjectiveTarget')} value={objectiveForm.target} onChange={(e) => setObjectiveForm({ ...objectiveForm, target: e.target.value })} className="w-40" />
            <Button type="button" size="sm" onClick={() => void run(() => ports.commands.createObjective({
              cycleId: objectiveForm.cycleId, employmentId: objectiveForm.employmentId,
              title: objectiveForm.title, target: objectiveForm.target || undefined,
            }), () => setObjectiveForm({ ...objectiveForm, title: '', target: '' }))}>{t('rhCommonAdd')}</Button>
          </div>
        }
      >
        {data.objectives.length === 0 ? <RhEmpty title={t('rhCommonEmpty')} /> : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('rhPerformanceObjectiveTitle')}</TableHead>
                <TableHead>{t('rhPerformanceCycle')}</TableHead>
                <TableHead>{t('rhLeaveRequestEmployment')}</TableHead>
                <TableHead>{t('rhPerformanceProgress')}</TableHead>
                <TableHead>{t('rhCommonStatus')}</TableHead>
                <TableHead>{t('rhCommonActions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.objectives.map((objective) => (
                <TableRow key={objective.id}>
                  <TableCell className="font-medium">{objective.title}<span className="block text-xs text-muted-foreground">{objective.target ?? ''}</span></TableCell>
                  <TableCell>{cycleName(objective.cycleId)}</TableCell>
                  <TableCell>{employmentLabel(objective.employmentId)}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Input type="number" min={0} max={100} defaultValue={objective.progress} className="w-20" aria-label={t('rhPerformanceProgress')}
                        onBlur={(e) => {
                          const value = Number(e.target.value);
                          if (value !== objective.progress) void run(() => ports.commands.updateObjective({ objectiveId: objective.id, progress: value }));
                        }} />
                      <span className="text-xs text-muted-foreground">%</span>
                    </div>
                  </TableCell>
                  <TableCell><Badge variant={objective.status === 'DONE' ? 'secondary' : 'outline'}>{objective.status}</Badge></TableCell>
                  <TableCell>
                    {objective.status !== 'DONE' && objective.status !== 'CANCELLED' ? (
                      <Button type="button" size="sm" variant="ghost" onClick={() => void run(() => ports.commands.updateObjective({ objectiveId: objective.id, status: 'CANCELLED' }))}>{t('rhPerformanceCancel')}</Button>
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Section>

      <Section
        title={t('rhPerformanceEvaluations')}
        count={data.evaluations.length}
        actions={
          <div className="flex flex-wrap items-end gap-2">
            <NativeSelect value={evaluationForm.cycleId} onChange={(e) => setEvaluationForm({ ...evaluationForm, cycleId: e.target.value })} aria-label={t('rhPerformanceCycle')} wrapperClassName="w-44">
              <NativeSelectOption value="">{t('rhPerformanceCycle')}</NativeSelectOption>
              {data.cycles.filter((cycle) => cycle.status === 'OPEN').map((cycle) => <NativeSelectOption key={cycle.id} value={cycle.id}>{cycle.name}</NativeSelectOption>)}
            </NativeSelect>
            <NativeSelect value={evaluationForm.employmentId} onChange={(e) => setEvaluationForm({ ...evaluationForm, employmentId: e.target.value })} aria-label={t('rhLeaveRequestEmployment')} wrapperClassName="w-56">
              <NativeSelectOption value="">{t('rhLeaveRequestEmployment')}</NativeSelectOption>
              {employmentOptions}
            </NativeSelect>
            <Button type="button" size="sm" onClick={() => void run(() => ports.commands.createEvaluation({
              cycleId: evaluationForm.cycleId, employmentId: evaluationForm.employmentId,
            }))}>{t('rhCommonAdd')}</Button>
          </div>
        }
      >
        {data.evaluations.length === 0 ? <RhEmpty title={t('rhCommonEmpty')} /> : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('rhPerformanceCycle')}</TableHead>
                <TableHead>{t('rhLeaveRequestEmployment')}</TableHead>
                <TableHead>{t('rhPerformanceSelfRating')}</TableHead>
                <TableHead>{t('rhPerformanceRating')}</TableHead>
                <TableHead>{t('rhCommonStatus')}</TableHead>
                <TableHead>{t('rhCommonActions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.evaluations.map((evaluation) => {
                const isOwn = subject.employmentId !== undefined && evaluation.employmentId === subject.employmentId;
                const canSelfEvaluate = isOwn && (evaluation.status === 'DRAFT' || evaluation.status === 'SELF_REVIEW');
                return (
                <TableRow key={evaluation.id}>
                  <TableCell>{cycleName(evaluation.cycleId)}</TableCell>
                  <TableCell className="font-medium">{employmentLabel(evaluation.employmentId)}</TableCell>
                  <TableCell>{evaluation.selfRating ?? '—'}{evaluation.selfComment ? <span className="block text-xs text-muted-foreground">{evaluation.selfComment}</span> : null}</TableCell>
                  <TableCell>
                    {evaluation.status === 'DRAFT' || evaluation.status === 'SELF_REVIEW' ? (
                      <NativeSelect value={evaluation.rating ?? ''} onChange={(e) => void run(() => ports.commands.updateEvaluation({ evaluationId: evaluation.id, rating: e.target.value ? Number(e.target.value) : undefined }))} aria-label={t('rhPerformanceRating')} wrapperClassName="w-24">
                        <NativeSelectOption value="">—</NativeSelectOption>
                        {[1, 2, 3, 4, 5].map((rating) => <NativeSelectOption key={rating} value={rating}>{rating}</NativeSelectOption>)}
                      </NativeSelect>
                    ) : (
                      evaluation.rating ?? '—'
                    )}
                  </TableCell>
                  <TableCell><Badge variant={evaluation.status === 'APPROVED' ? 'secondary' : evaluation.status === 'VALIDATED' ? 'default' : 'outline'}>{evaluation.status}</Badge></TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-2">
                      {canSelfEvaluate ? (
                        <Button type="button" size="sm" variant="outline" onClick={() => setSelfEval({ evaluationId: evaluation.id, rating: evaluation.selfRating ? String(evaluation.selfRating) : '', comment: evaluation.selfComment ?? '' })}>{t('rhPerformanceSelfEval')}</Button>
                      ) : null}
                      {evaluation.status === 'SELF_REVIEW' ? (
                        <Button type="button" size="sm" variant="outline" onClick={() => void run(() => ports.commands.updateEvaluation({ evaluationId: evaluation.id, status: 'SUBMITTED' }))}>{t('rhPerformanceSubmit')}</Button>
                      ) : null}
                      {evaluation.status === 'SUBMITTED' ? (
                        <Button type="button" size="sm" variant="outline" onClick={() => void run(() => ports.commands.updateEvaluation({ evaluationId: evaluation.id, status: 'VALIDATED' }))}>{t('rhPerformanceValidate')}</Button>
                      ) : null}
                      {evaluation.status === 'VALIDATED' ? (
                        <Button type="button" size="sm" variant="outline" onClick={() => void run(() => ports.commands.updateEvaluation({ evaluationId: evaluation.id, status: 'APPROVED' }))}>{t('rhPerformanceApprove')}</Button>
                      ) : null}
                    </div>
                  </TableCell>
                </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Section>

      <Section
        title={t('rhTalentsTitle')}
        count={data.skills.length + data.certifications.length}
        actions={
          <div className="flex flex-wrap items-end gap-2">
            <NativeSelect value={talentForm.kind} onChange={(e) => setTalentForm({ ...talentForm, kind: e.target.value as 'skill' | 'certification' })} aria-label={t('rhTalentsKind')} wrapperClassName="w-40">
              <NativeSelectOption value="skill">{t('rhTalentsSkill')}</NativeSelectOption>
              <NativeSelectOption value="certification">{t('rhTalentsCertification')}</NativeSelectOption>
            </NativeSelect>
            <NativeSelect value={talentForm.personId} onChange={(e) => setTalentForm({ ...talentForm, personId: e.target.value })} aria-label={t('rhPersonnesTitle')} wrapperClassName="w-48">
              <NativeSelectOption value="">{t('rhPersonnesTitle')}</NativeSelectOption>
              {data.persons.map((person) => <NativeSelectOption key={person.id} value={person.id}>{personDisplayName(person)}</NativeSelectOption>)}
            </NativeSelect>
            <Input placeholder={talentForm.kind === 'skill' ? t('rhTalentsSkillName') : t('rhTalentsCertName')} value={talentForm.name} onChange={(e) => setTalentForm({ ...talentForm, name: e.target.value })} className="w-48" />
            {talentForm.kind === 'skill' ? (
              <NativeSelect value={talentForm.level} onChange={(e) => setTalentForm({ ...talentForm, level: e.target.value })} aria-label={t('rhTalentsLevel')} wrapperClassName="w-24">
                {[1, 2, 3, 4, 5].map((level) => <NativeSelectOption key={level} value={level}>{level}</NativeSelectOption>)}
              </NativeSelect>
            ) : (
              <>
                <Input placeholder={t('rhTalentsIssuer')} value={talentForm.issuer} onChange={(e) => setTalentForm({ ...talentForm, issuer: e.target.value })} className="w-40" />
                <Input type="date" value={talentForm.issuedAt} onChange={(e) => setTalentForm({ ...talentForm, issuedAt: e.target.value })} aria-label={t('rhCommonStartDate')} className="w-36" />
              </>
            )}
            <Button type="button" size="sm" onClick={() => void run(() => talentForm.kind === 'skill'
              ? ports.commands.addSkill({ personId: talentForm.personId, name: talentForm.name, level: Number(talentForm.level) })
              : ports.commands.addCertification({
                  personId: talentForm.personId, name: talentForm.name,
                  issuer: talentForm.issuer || undefined,
                  issuedAt: (talentForm.issuedAt || undefined) as DateOnly | undefined,
                }), () => setTalentForm({ ...talentForm, name: '', issuer: '', issuedAt: '' }))}>{t('rhCommonAdd')}</Button>
          </div>
        }
      >
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <h3 className="mb-2 text-sm font-medium">{t('rhTalentsSkills')}</h3>
            {data.skills.length === 0 ? <RhEmpty title={t('rhCommonEmpty')} /> : (
              <Table>
                <TableHeader><TableRow><TableHead>{t('rhPersonnesTitle')}</TableHead><TableHead>{t('rhTalentsSkillName')}</TableHead><TableHead>{t('rhTalentsLevel')}</TableHead></TableRow></TableHeader>
                <TableBody>
                  {data.skills.map((skill) => (
                    <TableRow key={skill.id}>
                      <TableCell>{personLabel(skill.personId)}</TableCell>
                      <TableCell>{skill.name}</TableCell>
                      <TableCell>{skill.level}/5</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
          <div>
            <h3 className="mb-2 text-sm font-medium">{t('rhTalentsCertifications')}</h3>
            {data.certifications.length === 0 ? <RhEmpty title={t('rhCommonEmpty')} /> : (
              <Table>
                <TableHeader><TableRow><TableHead>{t('rhPersonnesTitle')}</TableHead><TableHead>{t('rhTalentsCertName')}</TableHead><TableHead>{t('rhTalentsIssuer')}</TableHead></TableRow></TableHeader>
                <TableBody>
                  {data.certifications.map((certification) => (
                    <TableRow key={certification.id}>
                      <TableCell>{personLabel(certification.personId)}</TableCell>
                      <TableCell>{certification.name}</TableCell>
                      <TableCell>{certification.issuer ?? '—'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </div>
      </Section>

      <Dialog open={selfEval !== null} onOpenChange={(open) => { if (!open) setSelfEval(null); }}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={(event) => {
            event.preventDefault();
            if (!selfEval) return;
            void run(() => ports.commands.submitSelfEvaluation({
              evaluationId: selfEval.evaluationId,
              rating: selfEval.rating ? Number(selfEval.rating) : undefined,
              comment: selfEval.comment || undefined,
              actorEmploymentId: subject.employmentId,
            }), () => setSelfEval(null));
          }}>
            <DialogHeader>
              <DialogTitle>{t('rhPerformanceSelfEval')}</DialogTitle>
              <DialogDescription>{t('rhPerformanceSelfEvalDescription')}</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <RhField label={t('rhPerformanceRating')} htmlFor="self-eval-rating">
                <NativeSelect id="self-eval-rating" value={selfEval?.rating ?? ''} onChange={(e) => selfEval && setSelfEval({ ...selfEval, rating: e.target.value })}>
                  <NativeSelectOption value="">—</NativeSelectOption>
                  {[1, 2, 3, 4, 5].map((rating) => <NativeSelectOption key={rating} value={rating}>{rating}</NativeSelectOption>)}
                </NativeSelect>
              </RhField>
              <RhField label={t('rhPerformanceSelfComment')} htmlFor="self-eval-comment">
                <Input id="self-eval-comment" value={selfEval?.comment ?? ''} onChange={(e) => selfEval && setSelfEval({ ...selfEval, comment: e.target.value })} />
              </RhField>
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline">{t('rhCommonCancel')}</Button>
              </DialogClose>
              <Button type="submit">{t('rhCommonConfirm')}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </RhPage>
  );
}
