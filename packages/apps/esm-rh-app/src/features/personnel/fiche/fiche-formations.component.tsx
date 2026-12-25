import React from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { Table, TableBody, TableCell, TableRow } from '@egen/ui-kit';
import { validUntil } from '../../../domain/training';
import { todayDateOnly } from '../../../domain/dates';
import { formatDate } from '../../../shared/format';
import { useRhPorts, useRhRole } from '../../../shared/rh-data.context';
import { RhEmpty, RhLoading } from '../../../shared/rh-page-state';

export function FicheFormations({ personId }: { personId: string }) {
  const { t } = useTranslation();
  const ports = useRhPorts();
  const role = useRhRole();
  const { data } = useSWR(['rh/fiche-formations', role], () => ports.commands.listTraining());

  if (!data) return <RhLoading />;
  const mine = data.enrollments.filter((item) => item.personId === personId && item.status !== 'CANCELLED');
  if (mine.length === 0) return <RhEmpty title={t('rhCommonEmpty')} />;

  return (
    <Table>
      <TableBody>
        {mine.map((item) => {
          const course = data.courses.find((c) => c.id === item.courseId);
          const until = course ? validUntil(course, item) : null;
          return (
            <TableRow key={item.id}>
              <TableCell className="font-medium">{course?.title}</TableCell>
              <TableCell>{formatDate(item.date)}</TableCell>
              <TableCell>{t(item.status === 'COMPLETED' ? 'rhTrainingCompleted' : 'rhTrainingPlanned')}</TableCell>
              <TableCell className={until && until < todayDateOnly() ? 'text-destructive' : ''}>
                {until ? t('rhTrainingValidUntil', { date: formatDate(until) }) : null}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
