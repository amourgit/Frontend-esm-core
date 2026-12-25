import React from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { Button, Section, Table, TableBody, TableCell, TableRow } from '@egen/ui-kit';
import { useNavigate } from 'react-router-dom';
import { renewalsDue } from '../../domain/training';
import { todayDateOnly } from '../../domain/dates';
import { personDisplayName } from '../../domain/hr';
import { formatDate } from '../../shared/format';
import { useRhPorts, useRhRole } from '../../shared/rh-data.context';

/** Formations expirées ou proches de l’être, sans nouvelle session prévue. */
export function RenewalsSection() {
  const { t } = useTranslation();
  const ports = useRhPorts();
  const role = useRhRole();
  const navigate = useNavigate();
  const { data } = useSWR(['rh/renewals', role], async () => {
    const [training, persons] = await Promise.all([
      ports.commands.listTraining(),
      ports.repositories.persons.list({ page: 1, pageSize: 10000 }),
    ]);
    return { ...training, persons: persons.items };
  });
  const due = data ? renewalsDue(data.courses, data.enrollments, todayDateOnly()) : [];

  if (!data || due.length === 0) return null;

  return (
    <Section title={t('rhRenewalsTitle')} count={due.length}>
      <Table>
        <TableBody>
          {due.map(({ enrollment, course, until }) => {
            const person = data.persons.find((p) => p.id === enrollment.personId);
            return (
              <TableRow key={enrollment.id}>
                <TableCell className="font-medium">{person ? personDisplayName(person) : enrollment.personId}</TableCell>
                <TableCell>{course.title}</TableCell>
                <TableCell className={until < todayDateOnly() ? 'text-destructive' : ''}>
                  {t('rhTrainingValidUntil', { date: formatDate(until) })}
                </TableCell>
                <TableCell className="text-right">
                  <Button type="button" size="sm" variant="outline" onClick={() => navigate('/rh/formations')}>
                    {t('rhTrainingEnroll')}
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </Section>
  );
}
