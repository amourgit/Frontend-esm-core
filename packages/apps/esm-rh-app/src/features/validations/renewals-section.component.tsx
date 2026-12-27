import { listAll } from '../../shared/list-all';
import React from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { Button, Section, Table, TableBody, TableCell, TableRow } from '@egen/ui-kit';
import { useNavigate } from 'react-router-dom';
import { certificationsDue, renewalsDue } from '../../domain/training';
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
    const [training, persons, certifications] = await Promise.all([
      ports.commands.listTraining(),
      listAll((page) => ports.repositories.persons.list(page)),
      listAll((page) => ports.repositories.certifications.list(page)),
    ]);
    return { ...training, persons: persons.items, certifications: certifications.items };
  });
  const due = data ? renewalsDue(data.courses, data.enrollments, todayDateOnly()) : [];

  const expiring = data ? certificationsDue(data.certifications, todayDateOnly()) : [];

  if (!data || due.length + expiring.length === 0) return null;
  const nameOf = (personId: string) => {
    const person = data.persons.find((p) => p.id === personId);
    return person ? personDisplayName(person) : personId;
  };

  return (
    <Section title={t('rhRenewalsTitle')} count={due.length + expiring.length}>
      <Table>
        <TableBody>
          {expiring.map((certification) => (
            <TableRow key={certification.id}>
              <TableCell className="font-medium">{nameOf(certification.personId)}</TableCell>
              <TableCell>{certification.name}</TableCell>
              <TableCell className={certification.expiresAt! < todayDateOnly() ? 'text-destructive' : ''}>
                {t('rhTrainingValidUntil', { date: formatDate(certification.expiresAt!) })}
              </TableCell>
              <TableCell />
            </TableRow>
          ))}
          {due.map(({ enrollment, course, until }) => {
            return (
              <TableRow key={enrollment.id}>
                <TableCell className="font-medium">{nameOf(enrollment.personId)}</TableCell>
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
