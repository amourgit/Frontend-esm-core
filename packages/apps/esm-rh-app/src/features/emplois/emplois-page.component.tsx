import { useEmploymentLabel } from '../../shared/use-employment-label';
import { usePagedRows } from '../../shared/use-paged-rows';
import { listAll } from '../../shared/list-all';
import { StatusName, useStatusLabel } from '../../shared/status-name';
import { ContractTypeName, ProbationNotice } from '../../shared/contract-types';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR, { useSWRConfig } from 'swr';
import { Link } from 'react-router-dom';
import { Badge, Button, Input, Section, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@egen/ui-kit';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import type { Paged } from '../../data/ports';
import type { Employment, Person } from '../../domain/hr';
import type { DimensionSnapshot } from '../../domain/dimensions';
import { todayDateOnly, type DateOnly } from '../../domain/dates';
import { personDisplayName } from '../../domain/hr';
import { useRhAccess, useRhPorts } from '../../shared/rh-data.context';
import { RhAtDate } from '../../shared/rh-at-date.component';
import { formatDate } from '../../shared/format';
import { RhPage } from '../../shared/rh-page.component';
import { RhEmpty, RhError, RhLoading } from '../../shared/rh-page-state';

interface EmploisData {
  employments: Paged<Employment>;
  persons: Paged<Person>;
  snapshot: DimensionSnapshot;
}

const EMPLOYMENT_STATUSES = ['ACTIVE', 'SUSPENDED', 'TERMINATED', 'SCHEDULED'] as const;

export default function EmploisPage() {
  const { t } = useTranslation();
  const employmentLabel = useEmploymentLabel();
  const statusLabel = useStatusLabel();
  const access = useRhAccess();
  const ports = useRhPorts();
  const { mutate } = useSWRConfig();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [at, setAt] = useState<DateOnly | ''>('');

  const { data, error, isLoading } = useSWR<EmploisData>(
    ['rh/emplois', search, status, at],
    async () => {
      const [employments, persons, snapshot] = await Promise.all([
        listAll((page) => ports.repositories.employments.list({ ...page, search: search || undefined,
          status: (status || undefined) as Employment['status'] | undefined,
          at: at || undefined })),
        listAll((page) => ports.repositories.persons.list(page)),
        ports.repositories.dimensions.snapshot(),
      ]);
      return { employments, persons, snapshot };
    },
  );

  const employmentRows = usePagedRows(
    data?.employments.items ?? [],
    (employment) => `${employmentLabel(employment.id)} ${employment.contractType} ${employment.positionTitle ?? ''}`, [
    { label: t('rhCommonStatus'), valueOf: (employment) => employment.status, nameOf: statusLabel },
    { label: t('rhFilterContract'), valueOf: (employment) => employment.contractType },
  ]);

  const personName = (personId: string) => {
    const person = data?.persons.items.find((item) => item.id === personId);
    return person ? personDisplayName(person) : personId;
  };
  const dimensionName = (id: string) => {
    const dimension = data?.snapshot.dimensions.find((item) => item.id === id);
    return dimension ? `${dimension.code} — ${dimension.name}` : id;
  };

  return (
    <RhPage title={t('rhEmploisTitle')}>
      <Section title={t('rhEmploisList')} count={data?.employments.total ?? 0}>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="max-w-md flex-1">
            <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('rhCommonSearch')} />
          </div>
          <NativeSelect value={status} onChange={(event) => setStatus(event.target.value)} aria-label={t('rhCommonStatus')} wrapperClassName="w-44">
            <NativeSelectOption value="">{t('rhCommonAll')}</NativeSelectOption>
            {EMPLOYMENT_STATUSES.map((item) => (
              <NativeSelectOption key={item} value={item}>{item}</NativeSelectOption>
            ))}
          </NativeSelect>
          {at ? <RhAtDate value={at} onChange={(value) => setAt(value)} /> : (
            <Button type="button" variant="outline" size="sm" onClick={() => setAt(todayDateOnly())}>{t('rhCommonAtDateEnable')}</Button>
          )}
        </div>

        {isLoading ? <RhLoading /> : error ? <RhError error={error} /> : !data || data.employments.items.length === 0 ? (
          <RhEmpty title={t('rhCommonEmpty')} />
        ) : (
          <>
          {employmentRows.search}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('rhEmploisPerson')}</TableHead>
                <TableHead>{t('rhCommonContractType')}</TableHead>
                <TableHead>{t('rhEmploisEmployer')}</TableHead>
                <TableHead>{t('rhCommonStartDate')}</TableHead>
                <TableHead>{t('rhCommonEndDate')}</TableHead>
                <TableHead>{t('rhCommonStatus')}</TableHead>
                <TableHead>{t('rhCommonWeeklyHours')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {employmentRows.rows.map((employment) => (
                <TableRow key={employment.id}>
                  <TableCell>
                    <Link className="font-medium text-primary underline-offset-4 hover:underline" to={`/rh/personnes/${employment.personId}`}>
                      {personName(employment.personId)}
                    </Link>
                    {employment.positionTitle ? <span className="block text-xs text-muted-foreground">{employment.positionTitle}</span> : null}
                  </TableCell>
                  <TableCell><ContractTypeName code={employment.contractType} />
                    <ProbationNotice employment={employment} /></TableCell>
                  <TableCell className="max-w-56 truncate">{dimensionName(employment.legalEmployerDimensionId)}</TableCell>
                  <TableCell>{formatDate(employment.startDate)}</TableCell>
                  <TableCell>{formatDate(employment.endDate)}</TableCell>
                  <TableCell><Badge variant={employment.status === 'ACTIVE' ? 'secondary' : 'outline'}><StatusName code={employment.status} /></Badge></TableCell>
                  <TableCell>{employment.weeklyHours ?? '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {employmentRows.pager}
          </>
        )}
      </Section>
    </RhPage>
  );
}

