import { listAll } from '../../shared/list-all';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { Button, Input, Section, Table, TableBody, TableCell, TableRow } from '@egen/ui-kit';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import { validUntil, type TrainingEnrollment } from '../../domain/training';
import { todayDateOnly, type DateOnly } from '../../domain/dates';
import { personDisplayName } from '../../domain/hr';
import { formatDate } from '../../shared/format';
import { useRhAccess, useRhPorts, useRhRole } from '../../shared/rh-data.context';
import { RhPage } from '../../shared/rh-page.component';
import { RhEmpty, RhError, RhForbidden, RhLoading } from '../../shared/rh-page-state';

const STATUS: Record<TrainingEnrollment['status'], string> = {
  PLANNED: 'rhTrainingPlanned',
  COMPLETED: 'rhTrainingCompleted',
  CANCELLED: 'rhTrainingCancelled',
};

export default function FormationsPage() {
  const { t } = useTranslation();
  const access = useRhAccess();
  const ports = useRhPorts();
  const role = useRhRole();
  const allowed = access.can('view', 'talents') || access.can('view', 'rh');
  const manage = access.can('administer', 'talents') || access.can('administer', 'rh');
  const { data, error, mutate } = useSWR(allowed ? ['rh/formations', role] : null, async () => {
    const [training, persons, employments] = await Promise.all([
      ports.commands.listTraining(),
      listAll((page) => ports.repositories.persons.list(page)),
      listAll((page) => ports.repositories.employments.list(page)),
    ]);
    return { ...training, persons: persons.items, employments: employments.items };
  });
  const [course, setCourse] = useState({ title: '', hours: '', validityMonths: '' });
  const [editing, setEditing] = useState<string | null>(null);
  const [enrollment, setEnrollment] = useState({ courseId: '', personId: '', date: todayDateOnly() as string });
  const [message, setMessage] = useState<string | null>(null);
  const title = t('navTraining');

  const run = async (action: () => Promise<unknown>) => {
    setMessage(null);
    try {
      await action();
      await mutate();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : String(err));
    }
  };

  if (!allowed) return <RhPage title={title}><RhForbidden /></RhPage>;
  if (error) return <RhPage title={title}><RhError error={error} /></RhPage>;
  if (!data) return <RhPage title={title}><RhLoading /></RhPage>;

  const courseOf = (id: string) => data.courses.find((item) => item.id === id);
  const nameOf = (id: string) => {
    const person = data.persons.find((item) => item.id === id);
    return person ? personDisplayName(person) : id;
  };

  return (
    <RhPage title={title}>
      {message ? <p role="alert" className="text-sm text-destructive">{message}</p> : null}
      <Section title={t('rhTrainingFollowUp')} count={data.enrollments.length}>
        {manage ? (
          <form
            className="mb-3 flex flex-wrap gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              void run(() => ports.commands.enrollTraining({ ...enrollment, date: enrollment.date as DateOnly }));
            }}
          >
            <NativeSelect required value={enrollment.personId} onChange={(e) => setEnrollment({ ...enrollment, personId: e.target.value })} aria-label={t('rhTrainingPerson')} wrapperClassName="w-56">
              <NativeSelectOption value="">{t('rhTrainingPerson')}</NativeSelectOption>
              {data.persons.filter((person) => data.employments.some((e) => e.personId === person.id)).map((person) => (
                <NativeSelectOption key={person.id} value={person.id}>{personDisplayName(person)}</NativeSelectOption>
              ))}
            </NativeSelect>
            <NativeSelect required value={enrollment.courseId} onChange={(e) => setEnrollment({ ...enrollment, courseId: e.target.value })} aria-label={t('rhTrainingCourse')} wrapperClassName="w-56">
              <NativeSelectOption value="">{t('rhTrainingCourse')}</NativeSelectOption>
              {data.courses.map((item) => (
                <NativeSelectOption key={item.id} value={item.id}>{item.title}</NativeSelectOption>
              ))}
            </NativeSelect>
            <Input type="date" required className="w-40" value={enrollment.date} onChange={(e) => setEnrollment({ ...enrollment, date: e.target.value })} aria-label={t('rhTrainingDate')} />
            <Button type="submit" size="sm">{t('rhTrainingEnroll')}</Button>
          </form>
        ) : null}
        {data.enrollments.length === 0 ? (
          <RhEmpty title={t('rhCommonEmpty')} />
        ) : (
          <Table>
            <TableBody>
              {data.enrollments.map((item) => {
                const found = courseOf(item.courseId);
                const until = found ? validUntil(found, item) : null;
                return (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">{nameOf(item.personId)}</TableCell>
                    <TableCell>{found?.title}</TableCell>
                    <TableCell>{formatDate(item.date)}</TableCell>
                    <TableCell>
                      {t(STATUS[item.status])}
                      {until ? (
                        <span className={`block text-xs ${until < todayDateOnly() ? 'text-destructive' : 'text-muted-foreground'}`}>
                          {t('rhTrainingValidUntil', { date: formatDate(until) })}
                        </span>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-right">
                      {manage && item.status === 'PLANNED' ? (
                        <div className="flex justify-end gap-2">
                          <Button type="button" size="sm" onClick={() => void run(() => ports.commands.setTrainingStatus(item.id, 'COMPLETED'))}>{t('rhTrainingMarkDone')}</Button>
                          <Button type="button" size="sm" variant="outline" onClick={() => void run(() => ports.commands.setTrainingStatus(item.id, 'CANCELLED'))}>{t('rhTrainingCancel')}</Button>
                        </div>
                      ) : null}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Section>
      <Section title={t('rhTrainingCatalogue')} count={data.courses.length}>
        <ul className="flex flex-col gap-1 text-sm">
          {data.courses.map((item) => (
            <li key={item.id}>
              <span className="font-medium">{item.title}</span>
              {item.hours ? ` · ${item.hours} h` : ''}
              {item.validityMonths ? ` · ${t('rhTrainingValidity', { months: item.validityMonths })}` : ''}
              {manage ? (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setEditing(item.id);
                    setCourse({ title: item.title, hours: String(item.hours ?? ''), validityMonths: String(item.validityMonths ?? '') });
                  }}
                >
                  {t('rhLeaveTypesEditAction')}
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
        {manage ? (
          <form
            className="mt-3 flex flex-wrap gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              void run(async () => {
                const values = {
                  title: course.title,
                  hours: course.hours ? Number(course.hours) : undefined,
                  validityMonths: course.validityMonths ? Number(course.validityMonths) : undefined,
                };
                if (editing) await ports.commands.updateTrainingCourse({ ...values, id: editing });
                else await ports.commands.createTrainingCourse(values);
                setEditing(null);
                setCourse({ title: '', hours: '', validityMonths: '' });
              });
            }}
          >
            <Input required className="w-64" value={course.title} onChange={(e) => setCourse({ ...course, title: e.target.value })} placeholder={t('rhTrainingCourse')} aria-label={t('rhTrainingCourse')} />
            <Input type="number" min="1" className="w-28" value={course.hours} onChange={(e) => setCourse({ ...course, hours: e.target.value })} placeholder={t('rhTrainingHours')} aria-label={t('rhTrainingHours')} />
            <Input type="number" min="1" className="w-40" value={course.validityMonths} onChange={(e) => setCourse({ ...course, validityMonths: e.target.value })} placeholder={t('rhTrainingValidityMonths')} aria-label={t('rhTrainingValidityMonths')} />
            <Button type="submit" size="sm">{editing ? t('rhContractTypesSave') : t('rhTrainingAdd')}</Button>
          </form>
        ) : null}
      </Section>
    </RhPage>
  );
}
