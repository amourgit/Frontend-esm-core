import { listAll } from '../../shared/list-all';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { Link } from 'react-router-dom';
import {
  Badge,
  Checkbox,
  Input,
  Section,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@egen/ui-kit';
import type { DimensionSnapshot } from '../../domain/dimensions';
import type { Paged, PositionListItem } from '../../data/ports';
import { todayDateOnly, type DateOnly } from '../../domain/dates';
import { personDisplayName, type JobFunction, type PositionEmployment } from '../../domain/hr';
import { useRhAccess, useRhPorts, useRhRole } from '../../shared/rh-data.context';
import { RhAtDate } from '../../shared/rh-at-date.component';
import { formatFte } from '../../shared/format';
import { RhPage } from '../../shared/rh-page.component';
import { RhEmpty, RhError, RhForbidden, RhLoading } from '../../shared/rh-page-state';

interface PostesData {
  positions: Paged<PositionListItem>;
  snapshot: DimensionSnapshot;
  positionFunctions: PositionEmployment[];
  jobFunctions: JobFunction[];
}

export default function PostesPage() {
  const { t } = useTranslation();
  const ports = useRhPorts();
  const access = useRhAccess();
  const role = useRhRole();
  const [search, setSearch] = useState('');
  const [vacantOnly, setVacantOnly] = useState(false);
  const [atEnabled, setAtEnabled] = useState(false);
  const [at, setAt] = useState<DateOnly>(todayDateOnly());
  const effectiveAt = atEnabled ? at : undefined;
  const allowed = access.can('view', 'positions');

  const { data, error, isLoading } = useSWR<PostesData>(
    allowed ? ['rh/postes', search, vacantOnly, effectiveAt, role] : null,
    async () => {
      const [positions, snapshot, positionFunctions, jobFunctions] = await Promise.all([
        listAll((page) => ports.repositories.positions.list({ ...page, search: search || undefined,
          vacantOnly,
          at: effectiveAt })),
        ports.repositories.dimensions.snapshot(),
        listAll((page) => ports.repositories.positionEmployments.list(page)),
        listAll((page) => ports.repositories.jobFunctions.list(page)),
      ]);
      return { positions, snapshot, positionFunctions: positionFunctions.items, jobFunctions: jobFunctions.items };
    },
  );

  if (!allowed)
    return (
      <RhPage title={t('rhPostesTitle')}>
        <RhForbidden />
      </RhPage>
    );
  if (isLoading)
    return (
      <RhPage title={t('rhPostesTitle')}>
        <RhLoading />
      </RhPage>
    );
  if (error)
    return (
      <RhPage title={t('rhPostesTitle')}>
        <RhError error={error} />
      </RhPage>
    );

  const dimensionName = (id: string) => {
    const dimension = data?.snapshot.dimensions.find((item) => item.id === id);
    return dimension ? `${dimension.code} — ${dimension.name}` : id;
  };

  // Emplois associés au poste (position_employment), principal en premier.
  const functionsOf = (positionId: string) => {
    const links = (data?.positionFunctions ?? [])
      .filter((link) => link.positionId === positionId && link.validTo === null)
      .sort((a, b) => Number(b.primary) - Number(a.primary));
    return links
      .map((link) => {
        const fn = data?.jobFunctions.find((item) => item.id === link.functionId);
        return fn ? `${fn.code} — ${fn.name}` : link.functionId;
      })
      .join(' · ');
  };

  return (
    <RhPage title={t('rhPostesTitle')}>
      <Section title={t('rhPostesList')} count={data?.positions.total ?? 0}>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="max-w-md flex-1">
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t('rhCommonSearch')}
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={vacantOnly} onCheckedChange={(checked) => setVacantOnly(checked === true)} />
            {t('rhPostesVacantOnly')}
          </label>
          {atEnabled ? (
            <RhAtDate
              value={at}
              onChange={(value) => {
                setAt(value);
                setAtEnabled(true);
              }}
            />
          ) : (
            <button
              type="button"
              className="text-sm text-primary underline-offset-4 hover:underline"
              onClick={() => setAtEnabled(true)}
            >
              {t('rhCommonAtDateEnable')}
            </button>
          )}
        </div>

        {!data || data.positions.items.length === 0 ? (
          <RhEmpty title={t('rhCommonEmpty')} />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('rhPostesCode')}</TableHead>
                <TableHead>{t('rhPostesTitleColumn')}</TableHead>
                <TableHead>{t('rhPostesDimension')}</TableHead>
                <TableHead>{t('rhPostesFunction')}</TableHead>
                <TableHead>{t('rhCommonStatus')}</TableHead>
                <TableHead>{t('rhPostesOccupants')}</TableHead>
                <TableHead>{t('rhAssignmentsFte')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.positions.items.map((position) => (
                <TableRow key={position.id}>
                  <TableCell className="font-medium">
                    <Link className="text-primary underline-offset-4 hover:underline" to={`/rh/postes/${position.id}`}>
                      {position.code}
                    </Link>
                  </TableCell>
                  <TableCell>{position.title}</TableCell>
                  <TableCell>{dimensionName(position.dimensionId)}</TableCell>
                  <TableCell>{functionsOf(position.id) || '—'}</TableCell>
                  <TableCell>
                    <Badge variant={position.occupancy.vacant ? 'outline' : 'secondary'}>
                      {position.occupancy.vacant ? t('rhPostesVacant') : t('rhPostesOccupied')}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {position.occupancy.occupants.length === 0
                      ? '—'
                      : position.occupancy.occupants.map((occupant) => personDisplayName(occupant.person)).join(', ')}
                  </TableCell>
                  <TableCell>{formatFte(position.occupancy.totalFte)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Section>
    </RhPage>
  );
}
