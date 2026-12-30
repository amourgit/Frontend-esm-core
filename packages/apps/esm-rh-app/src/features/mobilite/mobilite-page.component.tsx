import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import {
  Badge,
  Button,
  Input,
  Section,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@egen/ui-kit';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import { addDays, todayDateOnly } from '../../domain/dates';
import type { MovementCase, MovementStatus } from '../../domain/mobilite/model';
import { useRhAccess } from '../../shared/rh-data.context';
import { RhPage } from '../../shared/rh-page.component';
import { RhEmpty, RhError, RhForbidden, RhLoading } from '../../shared/rh-page-state';
import { useEmploymentLabel } from '../../shared/use-employment-label';
import { MobilityAlerts } from './alerts.component';
import { labelOf, useMobilityData } from './use-mobility';

const STATUSES: MovementStatus[] = [
  'DRAFT',
  'IN_REVIEW',
  'ON_HOLD',
  'APPROVED',
  'DECIDED',
  'IN_FORCE',
  'COMPLETED',
  'REJECTED',
  'CANCELLED',
];

export default function MobilitePage() {
  const { t } = useTranslation();
  const access = useRhAccess();
  const navigate = useNavigate();
  const employmentLabel = useEmploymentLabel();
  const { data, error } = useMobilityData();
  const [status, setStatus] = useState('');
  const [family, setFamily] = useState('');
  const [search, setSearch] = useState('');
  const title = t('navMobility');

  if (!access.can('view', 'mobilite'))
    return (
      <RhPage title={title}>
        <RhForbidden />
      </RhPage>
    );
  if (error)
    return (
      <RhPage title={title}>
        <RhError error={error} />
      </RhPage>
    );
  if (!data)
    return (
      <RhPage title={title}>
        <RhLoading />
      </RhPage>
    );

  const typeOf = (c: MovementCase) => c.frozen?.type ?? data.config.types.find((type) => type.code === c.typeCode);
  const soon = addDays(todayDateOnly(), 30);
  const counters = [
    { label: 'rhMobToReview', count: data.cases.filter((c) => c.status === 'IN_REVIEW').length },
    { label: 'rhMobToDecide', count: data.cases.filter((c) => c.status === 'APPROVED').length },
    { label: 'rhMobToExecute', count: data.cases.filter((c) => c.status === 'DECIDED').length },
    {
      label: 'rhMobEndingSoon',
      count: data.cases.filter((c) => c.status === 'IN_FORCE' && c.plannedEndDate && c.plannedEndDate <= soon).length,
    },
  ];
  const needle = search.trim().toLowerCase();
  const rows = data.cases.filter(
    (c) =>
      (!status || c.status === status) &&
      (!family || typeOf(c)?.family === family) &&
      (!needle || `${c.reference} ${employmentLabel(c.employmentId)}`.toLowerCase().includes(needle)),
  );

  return (
    <RhPage
      title={title}
      subtitle={t('rhMobSubtitle')}
      actions={
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => navigate('/rh/mobilite/appels')}>
            {t('rhMobCalls')}
          </Button>
          {access.can('update', 'mobilite') ? (
            <Button type="button" variant="outline" onClick={() => navigate('/rh/mobilite/reorganisations')}>
              {t('rhMobReorganisation')}
            </Button>
          ) : null}
          {access.can('create', 'mobilite') ? (
            <Button type="button" onClick={() => navigate('/rh/mobilite/nouveau')}>
              {t('rhMobNew')}
            </Button>
          ) : null}
        </div>
      }
    >
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {counters.map((counter) => (
          <div key={counter.label} className="rounded-md border border-border p-3">
            <dt className="text-sm text-muted-foreground">{t(counter.label)}</dt>
            <dd className="text-2xl font-semibold">{counter.count}</dd>
          </div>
        ))}
      </dl>
      <MobilityAlerts />
      <Section title={t('rhMobRegistry')} count={rows.length}>
        <div className="mb-4 flex flex-wrap gap-2">
          <Input
            className="w-64"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('rhCommonSearch')}
            aria-label={t('rhCommonSearch')}
          />
          <NativeSelect
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            aria-label={t('rhCommonStatus')}
            wrapperClassName="w-56"
          >
            <NativeSelectOption value="">{t('rhMobAllStatuses')}</NativeSelectOption>
            {STATUSES.map((value) => (
              <NativeSelectOption key={value} value={value}>
                {t(`rhMobStatus_${value}`)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          <NativeSelect
            value={family}
            onChange={(e) => setFamily(e.target.value)}
            aria-label={t('rhMobFamily')}
            wrapperClassName="w-64"
          >
            <NativeSelectOption value="">{t('rhMobAllFamilies')}</NativeSelectOption>
            {data.config.families.map((item) => (
              <NativeSelectOption key={item.code} value={item.code}>
                {item.label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
        {rows.length === 0 ? (
          <RhEmpty title={t('rhMobEmpty')} description={t('rhMobEmptyHint')} />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('rhMobReference')}</TableHead>
                  <TableHead>{t('rhMobAgent')}</TableHead>
                  <TableHead>{t('rhMobType')}</TableHead>
                  <TableHead>{t('rhMobOrigin')}</TableHead>
                  <TableHead>{t('rhMobEffectiveDate')}</TableHead>
                  <TableHead>{t('rhCommonStatus')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">
                      <Link className="text-primary underline-offset-4 hover:underline" to={`/rh/mobilite/${c.id}`}>
                        {c.reference}
                      </Link>
                    </TableCell>
                    <TableCell>{employmentLabel(c.employmentId)}</TableCell>
                    <TableCell>{typeOf(c)?.label ?? c.typeCode}</TableCell>
                    <TableCell>{labelOf(data.config.origins, c.originCode)}</TableCell>
                    <TableCell>{c.effectiveDate}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{t(`rhMobStatus_${c.status}`)}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Section>
    </RhPage>
  );
}
