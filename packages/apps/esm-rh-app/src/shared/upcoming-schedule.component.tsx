import React from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { Section, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@egen/ui-kit';
import { addDays, todayDateOnly } from '../domain/dates';
import { daySummary } from '../domain/temps/notation';
import { resolveDay } from '../domain/temps/resolve';
import { formatDate } from './format';
import { useRhPorts } from './rh-data.context';
import { useEmploymentLabel } from './use-employment-label';

/** Les sept prochains jours attendus, pour le salarié et son responsable. */
export function UpcomingSchedule({ employmentIds }: { employmentIds: string[] }) {
  const { t } = useTranslation();
  const ports = useRhPorts();
  const label = useEmploymentLabel();
  const { data } = useSWR(employmentIds.length ? ['rh/upcoming', ...employmentIds] : null, async () =>
    structuredClone(await ports.repositories.time.context()),
  );
  if (!data) return null;
  const days = Array.from({ length: 7 }, (_, index) => addDays(todayDateOnly(), index));

  return (
    <Section title={t('rhTimeUpcoming')}>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('rhLeaveRequestEmployment')}</TableHead>
              {days.map((date) => <TableHead key={date}>{formatDate(date)}</TableHead>)}
            </TableRow>
          </TableHeader>
          <TableBody>
            {employmentIds.map((id) => (
              <TableRow key={id}>
                <TableCell className="font-medium">{label(id)}</TableCell>
                {days.map((date) => {
                  const day = resolveDay(id, date, data);
                  return (
                    <TableCell key={date} className="whitespace-nowrap">
                      {daySummary(day.segments) || (day.holiday ? day.holiday.name : day.scheduled ? t('rhTimeRest') : '—')}
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </Section>
  );
}
