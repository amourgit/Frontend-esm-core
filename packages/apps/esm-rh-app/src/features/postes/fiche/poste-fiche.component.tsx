import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { Badge, Button, Input, Section } from '@egen/ui-kit';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@egen/ui-kit/components/ui/tabs';
import { isAssignmentInEffectAt, personDisplayName } from '../../../domain/hr';
import { todayDateOnly, type DateOnly } from '../../../domain/dates';
import { capacityOf, completeness, LIFECYCLE_NEXT, occupancyState, type PosteLifecycle } from '../../../domain/poste/profile';
import { POSTE_SECTIONS } from '../../../domain/poste/schema';
import { formatDate } from '../../../shared/format';
import { useRhAccess, useRhPorts } from '../../../shared/rh-data.context';
import { RhError, RhLoading } from '../../../shared/rh-page-state';
import { PosteBlock } from './poste-block.component';
import { useLabel } from './use-label';

/** Fiche complète d'un poste : blocs du schéma, données du référentiel et historique. */
export function PosteFiche({ positionId }: { positionId: string }) {
  const { t } = useTranslation();
  const label = useLabel();
  const access = useRhAccess();
  const subject = access.subject();
  const ports = useRhPorts();
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const canEdit = access.can('administer', 'rh');
  const { data, error: loadError, mutate } = useSWR(['rh/poste-fiche', positionId], async () => {
    const all = { page: 1, pageSize: 10000 };
    const r = ports.repositories;
    const [profile, positions, assignments, employments, persons, dimensions, jobs, functions, positionFunctions] = await Promise.all([
      ports.commands.getPosteProfile(positionId),
      r.positions.list(all),
      r.assignments.list(all),
      r.employments.list(all),
      r.persons.list(all),
      r.dimensions.dimensions(all),
      r.jobs.list(all),
      r.jobFunctions.list(all),
      r.positionEmployments.list(all),
    ]);
    return {
      profile,
      positions: positions.items,
      assignments: assignments.items,
      employments: employments.items,
      persons: persons.items,
      dimensions: dimensions.items,
      jobs: jobs.items,
      functions: functions.items,
      positionFunctions: positionFunctions.items,
    };
  });

  if (loadError) return <RhError error={loadError} />;
  if (!data) return <RhLoading />;
  const { profile, positions } = data;
  const position = positions.find((p) => p.id === positionId);
  if (!position) return null;

  const holders = data.assignments
    .filter((a) => a.positionId === positionId && isAssignmentInEffectAt(a, todayDateOnly()))
    .map((a) => {
      const employment = data.employments.find((e) => e.id === a.employmentId);
      const person = data.persons.find((p) => p.id === employment?.personId);
      return person ? personDisplayName(person) : a.employmentId;
    });

  /** Informations tenues par le référentiel, affichées dans leur bloc sans être recopiées. */
  const derived: Record<string, Array<[string, string]>> = {
    identification: [
      [t('rhPostesCode'), position.code],
      [t('rhPosteTitle'), position.title],
      [t('rhCommonStartDate'), formatDate(position.validFrom)],
    ],
    profession: [
      [t('rhPosteJob'), data.jobs.find((j) => j.id === position.jobId)?.name ?? '—'],
      [
        t('rhPosteFunctions'),
        data.positionFunctions
          .filter((link) => link.positionId === positionId && (!link.validTo || link.validTo >= todayDateOnly()))
          .map((link) => data.functions.find((f) => f.id === link.functionId)?.name ?? link.functionId)
          .join(', ') || '—',
      ],
    ],
    attachment: [[t('rhPosteDimension'), data.dimensions.find((d) => d.id === position.dimensionId)?.name ?? '—']],
    responsibilities: [
      [t('rhPosteSuperior'), positions.find((p) => p.id === position.reportsToPositionId)?.title ?? '—'],
      [t('rhPosteSubordinates'), positions.filter((p) => p.reportsToPositionId === positionId).map((p) => p.title).join(', ') || '—'],
    ],
    occupancy: [[t('rhPosteHolders'), holders.join(', ') || '—']],
  };

  const transition = async (lifecycle: PosteLifecycle) => {
    setError(null);
    try {
      await ports.commands.setPosteLifecycle({ positionId, lifecycle, note, actorEmploymentId: subject.employmentId ?? undefined });
      setNote('');
      await mutate();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <Section title={t('rhPosteSheet')}>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Badge>{t(`rhPosteState_${profile.lifecycle}`)}</Badge>
        <Badge variant="outline">{t(`rhPosteOccupancy_${occupancyState(holders.length, capacityOf(profile))}`)}</Badge>
        <span className="text-sm text-muted-foreground">
          {t('rhPosteCompleteness', { percent: completeness(profile), version: profile.version })}
        </span>
        {canEdit && LIFECYCLE_NEXT[profile.lifecycle].length ? (
          <span className="ml-auto flex flex-wrap items-center gap-2">
            <Input className="w-56" value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('rhPosteChangeNote')} aria-label={t('rhPosteChangeNote')} />
            {LIFECYCLE_NEXT[profile.lifecycle].map((next) => (
              <Button key={next} type="button" size="sm" variant="outline" onClick={() => void transition(next)}>
                {t(`rhPosteState_${next}`)}
              </Button>
            ))}
          </span>
        ) : null}
      </div>
      {profile.approval ? (
        <p className="mb-2 text-sm text-muted-foreground">
          {t('rhPosteAwaiting', { step: profile.approval.steps[profile.approval.currentStep]?.label })}
        </p>
      ) : null}
      {(profile.scheduled ?? []).map((change) => (
        <p key={`${change.section}-${change.effectiveOn}`} className="text-sm text-muted-foreground">
          {t('rhPosteScheduled', { date: formatDate(change.effectiveOn) })}
          {change.note ? ` — ${change.note}` : ''}
          {canEdit ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() =>
                void ports.commands
                  .cancelPosteScheduled({ positionId, section: change.section, effectiveOn: change.effectiveOn })
                  .then(() => mutate())
                  .catch((err: unknown) => setError(err instanceof Error ? err.message : String(err)))
              }
            >
              {t('rhCommonCancel')}
            </Button>
          ) : null}
        </p>
      ))}
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      <Tabs defaultValue={POSTE_SECTIONS[0].id}>
        <TabsList className="h-auto flex-wrap">
          {POSTE_SECTIONS.map((section) => (
            <TabsTrigger key={section.id} value={section.id}>{label(section.title)}</TabsTrigger>
          ))}
          <TabsTrigger value="history">{t('rhPosteHistory')}</TabsTrigger>
        </TabsList>
        {POSTE_SECTIONS.map((section) => (
          <TabsContent key={section.id} value={section.id} className="pt-3">
            {derived[section.id] ? (
              <dl className="mb-4 grid gap-4 border-b border-border pb-4 md:grid-cols-2">
                {derived[section.id].map(([name, value]) => (
                  <div key={name}>
                    <dt className="text-xs text-muted-foreground">{name}</dt>
                    <dd className="text-sm font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
            <PosteBlock
              section={section}
              records={profile.sections[section.id] ?? []}
              onSave={
                canEdit && profile.lifecycle !== 'IN_REVIEW'
                  ? async (records, changeNote, effectiveOn) => {
                      await ports.commands.savePosteSection({ positionId, sectionId: section.id, records, note: changeNote, effectiveOn: effectiveOn as DateOnly | undefined });
                      await mutate();
                    }
                  : undefined
              }
            />
          </TabsContent>
        ))}
        <TabsContent value="history" className="pt-3">
          <ul className="flex flex-col gap-1 text-sm">
            {[...profile.revisions].reverse().map((revision) => (
              <li key={revision.version}>
                <span className="font-medium">v{revision.version}</span> · {formatDate(revision.date)} ·{' '}
                {POSTE_SECTIONS.find((s) => s.id === revision.section)
                  ? label(POSTE_SECTIONS.find((s) => s.id === revision.section)!.title)
                  : t('rhPosteLifecycle')}
                {revision.note ? ` — ${revision.note}` : ''}
              </li>
            ))}
          </ul>
        </TabsContent>
      </Tabs>
    </Section>
  );
}
