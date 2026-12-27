import { listAll } from '../../shared/list-all';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { Button, Section, Table, TableBody, TableCell, TableRow } from '@egen/ui-kit';
import { todayDateOnly } from '../../domain/dates';
import { tasksDue } from '../../domain/journey-inbox';
import { formatDate } from '../../shared/format';
import { useRhAccess, useRhPorts, useRhRole } from '../../shared/rh-data.context';
import { useEmploymentLabel } from '../../shared/use-employment-label';

/** Tâches d’arrivée, de mobilité et de départ qui attendent quelqu’un. */
export function JourneyInboxSection({ me }: { me: string }) {
  const { t } = useTranslation();
  const access = useRhAccess();
  const ports = useRhPorts();
  const role = useRhRole();
  const employmentLabel = useEmploymentLabel();
  const { data = [], mutate } = useSWR(['rh/journey-inbox', role], async () =>
    (await listAll((page) => ports.repositories.journeyTasks.list(page))).items,
  );
  const [error, setError] = useState<string | null>(null);
  const due = tasksDue(data, me, access.can('administer', 'rh'), todayDateOnly());

  const done = async (taskId: string) => {
    setError(null);
    try {
      await ports.commands.updateJourneyTask({ taskId, status: 'DONE' });
      await mutate();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  if (due.length === 0) return null;

  return (
    <Section title={t('rhJourneyInboxTitle')} count={due.length}>
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      <Table>
        <TableBody>
          {due.map((task) => (
            <TableRow key={task.id}>
              <TableCell className="font-medium">{task.title}</TableCell>
              <TableCell>{employmentLabel(task.employmentId)}</TableCell>
              <TableCell className={task.dueDate && task.dueDate < todayDateOnly() ? 'text-destructive' : ''}>
                {task.dueDate ? formatDate(task.dueDate) : '—'}
              </TableCell>
              <TableCell className="text-right">
                <Button type="button" size="sm" onClick={() => void done(task.id)}>
                  {t('rhJourneyDone')}
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Section>
  );
}
