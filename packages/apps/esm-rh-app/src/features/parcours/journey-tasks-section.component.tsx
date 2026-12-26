import { StatusName } from '../../shared/status-name';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSWRConfig } from 'swr';
import { Badge, Button, Input, Section, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@egen/ui-kit';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import type { Employment } from '../../domain/hr';
import type { JourneyTask } from '../../domain/recruitment';
import { formatDate } from '../../shared/format';
import { useRhPorts } from '../../shared/rh-data.context';
import { RhEmpty } from '../../shared/rh-page-state';
import { useEmploymentLabel } from '../../shared/use-employment-label';

const KINDS: Record<JourneyTask['kind'], string> = {
  ONBOARDING: 'rhJourneyArrival',
  MOBILITY: 'rhJourneyMobility',
  OFFBOARDING: 'rhJourneyDeparture',
};

export function JourneyTasksSection({ tasks, employments }: { tasks: JourneyTask[]; employments: Employment[] }) {
  const { t } = useTranslation();
  const ports = useRhPorts();
  const { mutate } = useSWRConfig();
  const employmentLabel = useEmploymentLabel();
  const [taskForm, setTaskForm] = useState({ employmentId: '', kind: 'ONBOARDING' as JourneyTask['kind'], title: '', dueDate: '' });
  const [error, setError] = useState<string | null>(null);

  const run = async (action: () => Promise<unknown>, close?: () => void) => {
    setError(null);
    try {
      await action();
      close?.();
      void mutate((key) => Array.isArray(key) && String(key[0]).startsWith('rh/'));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <>
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      <Section
        title={t('rhParcoursTasks')}
        count={tasks.length}
        actions={
          <div className="flex gap-2">
            <NativeSelect value={taskForm.employmentId} onChange={(e) => setTaskForm({ ...taskForm, employmentId: e.target.value })} aria-label={t('rhLeaveRequestEmployment')} wrapperClassName="w-64">
              <NativeSelectOption value="">{t('rhLeaveRequestEmployment')}</NativeSelectOption>
              {employments.map((employment) => (
                <NativeSelectOption key={employment.id} value={employment.id}>{employmentLabel(employment.id)}</NativeSelectOption>
              ))}
            </NativeSelect>
            <NativeSelect value={taskForm.kind} onChange={(e) => setTaskForm({ ...taskForm, kind: e.target.value as JourneyTask['kind'] })} aria-label={t('rhParcoursKind')} wrapperClassName="w-40">
              <NativeSelectOption value="ONBOARDING">{t('rhParcoursOnboarding')}</NativeSelectOption>
              <NativeSelectOption value="MOBILITY">{t('rhParcoursMobility')}</NativeSelectOption>
              <NativeSelectOption value="OFFBOARDING">{t('rhParcoursOffboarding')}</NativeSelectOption>
            </NativeSelect>
            <Input placeholder={t('rhParcoursTaskTitle')} value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} className="w-56" />
            <Input type="date" value={taskForm.dueDate} onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })} aria-label={t('rhCommonEndDate')} className="w-40" />
            <Button type="button" size="sm" onClick={() => void run(() => ports.commands.createJourneyTask({
              employmentId: taskForm.employmentId, kind: taskForm.kind, title: taskForm.title,
              dueDate: taskForm.dueDate || undefined,
            }), () => setTaskForm({ ...taskForm, title: '', dueDate: '' }))}>{t('rhCommonSave')}</Button>
          </div>
        }
      >
        {tasks.length === 0 ? <RhEmpty title={t('rhCommonEmpty')} /> : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('rhParcoursKind')}</TableHead>
                <TableHead>{t('rhParcoursTaskTitle')}</TableHead>
                <TableHead>{t('rhLeaveRequestEmployment')}</TableHead>
                <TableHead>{t('rhCommonEndDate')}</TableHead>
                <TableHead>{t('rhCommonStatus')}</TableHead>
                <TableHead>{t('rhCommonActions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tasks.map((task) => (
                <TableRow key={task.id}>
                  <TableCell><Badge variant="outline">{t(KINDS[task.kind])}</Badge></TableCell>
                  <TableCell>{task.title}
                  {task.assigneeEmploymentId ? (
                    <span className="block text-xs text-muted-foreground">{employmentLabel(task.assigneeEmploymentId)}</span>
                  ) : null}</TableCell>
                  <TableCell>{employmentLabel(task.employmentId)}</TableCell>
                  <TableCell>{task.dueDate ? formatDate(task.dueDate) : '—'}</TableCell>
                  <TableCell><Badge variant={task.status === 'DONE' ? 'secondary' : 'outline'}><StatusName code={task.status} /></Badge></TableCell>
                  <TableCell>
                    {task.status === 'TODO' ? (
                      <Button type="button" size="sm" variant="outline" onClick={() => void run(() => ports.commands.updateJourneyTask({ taskId: task.id, status: 'DONE' }))}>
                        {t('rhParcoursDone')}
                      </Button>
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Section>
    </>
  );
}
