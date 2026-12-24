import { ReferenceSection } from '../../shared/reference-section.component';
import { ContractTypeName } from '../../shared/contract-types';
import { ContractTypesSection } from './contract-types-section.component';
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
        ports.repositories.employments.list({
          page: 1,
          pageSize: 100,
          search: search || undefined,
          status: (status || undefined) as Employment['status'] | undefined,
          at: at || undefined,
        }),
        ports.repositories.persons.list({ page: 1, pageSize: 500 }),
        ports.repositories.dimensions.snapshot(),
      ]);
      return { employments, persons, snapshot };
    },
  );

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
              {data.employments.items.map((employment) => (
                <TableRow key={employment.id}>
                  <TableCell>
                    <Link className="font-medium text-primary underline-offset-4 hover:underline" to={`/rh/personnes/${employment.personId}`}>
                      {personName(employment.personId)}
                    </Link>
                    {employment.positionTitle ? <span className="block text-xs text-muted-foreground">{employment.positionTitle}</span> : null}
                  </TableCell>
                  <TableCell><ContractTypeName code={employment.contractType} /></TableCell>
                  <TableCell className="max-w-56 truncate">{dimensionName(employment.legalEmployerDimensionId)}</TableCell>
                  <TableCell>{formatDate(employment.startDate)}</TableCell>
                  <TableCell>{formatDate(employment.endDate)}</TableCell>
                  <TableCell><Badge variant={employment.status === 'ACTIVE' ? 'secondary' : 'outline'}>{employment.status}</Badge></TableCell>
                  <TableCell>{employment.weeklyHours ?? '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Section>
      {access.can('administer', 'rh') ? <ContractTypesSection /> : null}
      {access.can('administer', 'rh') ? (
        <ReferenceSection list="departureReason" title={t('rhRefDepartureReasons')} />
      ) : null}
    </RhPage>
  );
}

