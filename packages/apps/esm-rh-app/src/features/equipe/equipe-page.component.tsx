import { listAll } from '../../shared/list-all';
import { StatusName } from '../../shared/status-name';
import { ContractTypeName } from '../../shared/contract-types';
import React from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { Link } from 'react-router-dom';
import { Badge, Section, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@egen/ui-kit';
import type { Position } from '../../domain/hr';
import { personDisplayName } from '../../domain/hr';
import { teamMembersAt, type TeamMember } from '../../domain/team';
import { todayDateOnly } from '../../domain/dates';
import { useRhAccess, useRhPorts, useRhRole } from '../../shared/rh-data.context';
import { UpcomingSchedule } from '../../shared/upcoming-schedule.component';
import { RhPage } from '../../shared/rh-page.component';
import { RhEmpty, RhError, RhForbidden, RhLoading } from '../../shared/rh-page-state';

interface EquipeData {
  members: TeamMember[];
  positions: Position[];
  dimensionNames: Record<string, string>;
}

/** Mon équipe : subordonnés par supervision de poste et managerEmploymentId. */
export default function EquipePage() {
  const { t } = useTranslation();
  const ports = useRhPorts();
  const access = useRhAccess();
  const role = useRhRole();
  const subject = access.subject();
  const allowed = access.can('view', 'equipe') && Boolean(subject.employmentId);

  const { data, error, isLoading } = useSWR<EquipeData>(
    allowed ? ['rh/equipe', subject.employmentId, role] : null,
    async () => {
      const at = todayDateOnly();
      const [assignments, positions, employments, persons, snapshot] = await Promise.all([
        listAll((page) => ports.repositories.assignments.list(page)),
        listAll((page) => ports.repositories.positions.list({ ...page, at })),
        listAll((page) => ports.repositories.employments.list(page)),
        listAll((page) => ports.repositories.persons.list(page)),
        ports.repositories.dimensions.snapshot(),
      ]);
      // `positions.list` ne retourne que les postes en vigueur ; on recharge tout
      // via la liste complète pour la résolution de supervision.
      const allPositions = positions.items;
      const members = teamMembersAt(subject.employmentId!, {
        assignments: assignments.items,
        positions: allPositions,
        employments: employments.items,
        persons: persons.items,
        at,
      });
      const dimensionNames = Object.fromEntries(
        snapshot.dimensions.map((dimension) => [dimension.id, `${dimension.code} — ${dimension.name}`]),
      );
      return { members, positions: allPositions, dimensionNames };
    },
  );

  if (!allowed) return <RhPage title={t('rhEquipeTitle')}><RhForbidden /></RhPage>;
  if (isLoading) return <RhPage title={t('rhEquipeTitle')}><RhLoading /></RhPage>;
  if (error) return <RhPage title={t('rhEquipeTitle')}><RhError error={error} /></RhPage>;
  if (!data) return <RhPage title={t('rhEquipeTitle')}><RhEmpty title={t('rhCommonEmpty')} /></RhPage>;

  return (
    <RhPage title={t('rhEquipeTitle')}>
      <Section title={t('rhEquipeMembers')} count={data.members.length}>
        {data.members.length === 0 ? (
          <RhEmpty title={t('rhEquipeEmpty')} />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('rhEquipeName')}</TableHead>
                <TableHead>{t('rhEquipePosition')}</TableHead>
                <TableHead>{t('rhEquipeDimension')}</TableHead>
                <TableHead>{t('rhCommonContractType')}</TableHead>
                <TableHead>{t('rhCommonKind')}</TableHead>
                <TableHead>{t('rhCommonStatus')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.members.map((member) => (
                <TableRow key={`${member.employment.id}:${member.position.id}`}>
                  <TableCell>
                    <Link className="font-medium text-primary underline-offset-4 hover:underline" to={`/rh/personnes/${member.person.id}`}>
                      {personDisplayName(member.person)}
                    </Link>
                  </TableCell>
                  <TableCell>{member.position.title}</TableCell>
                  <TableCell className="max-w-56 truncate">{data.dimensionNames[member.position.dimensionId] ?? member.position.dimensionId}</TableCell>
                  <TableCell><ContractTypeName code={member.employment.contractType} /></TableCell>
                  <TableCell><Badge variant="outline">{member.kind}</Badge></TableCell>
                  <TableCell><Badge variant={member.employment.status === 'ACTIVE' ? 'secondary' : 'outline'}><StatusName code={member.employment.status} /></Badge></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Section>
      <UpcomingSchedule employmentIds={[...new Set(data.members.map((member) => member.employment.id))]} />
    </RhPage>
  );
}
