import React from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { useRhAccess, useRhPorts, useRhRole } from '../../shared/rh-data.context';
import { RhPage } from '../../shared/rh-page.component';
import { RhError, RhForbidden, RhLoading } from '../../shared/rh-page-state';
import { JourneyTasksSection } from './journey-tasks-section.component';
import { JourneyTemplatesSection } from './journey-templates-section.component';

export default function ParcoursPage() {
  const { t } = useTranslation();
  const access = useRhAccess();
  const ports = useRhPorts();
  const role = useRhRole();
  const allowed = access.can('view', 'talents') || access.can('view', 'rh');
  const { data, error } = useSWR(allowed ? ['rh/parcours', role] : null, async () => {
    const all = { page: 1, pageSize: 10000 };
    const [tasks, employments] = await Promise.all([
      ports.repositories.journeyTasks.list(all),
      ports.repositories.employments.list(all),
    ]);
    return { tasks: tasks.items, employments: employments.items };
  });
  const title = t('navJourneys');

  if (!allowed) return <RhPage title={title}><RhForbidden /></RhPage>;
  if (error) return <RhPage title={title}><RhError error={error} /></RhPage>;
  if (!data) return <RhPage title={title}><RhLoading /></RhPage>;

  return (
    <RhPage title={title}>
      <JourneyTasksSection tasks={data.tasks} employments={data.employments} />
      {access.can('administer', 'rh') ? (
        <JourneyTemplatesSection employmentIds={data.employments.filter((e) => e.status !== 'TERMINATED').map((e) => e.id)} />
      ) : null}
    </RhPage>
  );
}
