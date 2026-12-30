import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { useNavigate } from 'react-router-dom';
import DuotoneTeamRoster from './hero-user';
import type { TeamMember } from './hero-user';
import NavExplorer from './nav-explorer.component';
import { useDirectory } from '../personnel/data/use-directory';
import { todayDateOnly } from '../../domain/dates';
import { useRhAccess, useRhPorts, useRhRole } from '../../shared/rh-data.context';
import { RhPage } from '../../shared/rh-page.component';
import { RhEmpty, RhError, RhLoading } from '../../shared/rh-page-state';

interface Counts {
  dimensions: number;
  positions: number;
  vacantPositions: number;
  persons: number | null;
}

export default function HomePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const ports = useRhPorts();
  const access = useRhAccess();
  const role = useRhRole();
  const canViewPersons = access.can('view', 'persons');
  const subject = access.subject();
  const { directory } = useDirectory(canViewPersons);

  // Mur des portraits : les personnes RH projetées par l'annuaire
  // (nom, rôle, dimension, photo/monogramme, fiche 360°).
  const rosterMembers = useMemo<TeamMember[]>(
    () =>
      (directory?.employees ?? []).filter((emp) => emp.category !== 'CANDIDATE').map((emp) => ({
        name: emp.fullName,
        role: emp.role === '—' ? emp.statusLabel : emp.role,
        craft: emp.dimension !== '—' ? emp.dimension : emp.role,
        bio: emp.skills.length > 0 ? emp.skills.slice(0, 3).join(' · ') : emp.statusLabel,
        photo: emp.avatar,
        href: `/rh/personnes/${emp.id}`,
      })),
    [directory],
  );

  const { data, error, isLoading } = useSWR<Counts>(
    ['rh/home-counts', role, canViewPersons, subject.personId],
    async () => {
      const at = todayDateOnly();
      const [dimensions, positions, vacant, persons] = await Promise.all([
        ports.repositories.dimensions.dimensions({ pageSize: 1, at }),
        ports.repositories.positions.list({ pageSize: 1, at }),
        ports.repositories.positions.list({ pageSize: 1, at, vacantOnly: true }),
        canViewPersons
          ? ports.repositories.persons.list({ pageSize: 1 })
          : subject.personId
            ? ports.repositories.persons.get(subject.personId).then(() => ({ total: 1 }))
            : Promise.resolve({ total: 0 }),
      ]);
      return {
        dimensions: dimensions.total,
        positions: positions.total,
        vacantPositions: vacant.total,
        persons: canViewPersons ? persons.total : subject.personId ? 1 : null,
      };
    },
  );

  if (isLoading)
    return (
      <RhPage title={t('rhHomeTitle')}>
        <RhLoading />
      </RhPage>
    );
  if (error)
    return (
      <RhPage title={t('rhHomeTitle')}>
        <RhError error={error} />
      </RhPage>
    );
  if (!data)
    return (
      <RhPage title={t('rhHomeTitle')}>
        <RhEmpty title={t('rhCommonEmpty')} />
      </RhPage>
    );

  const cards = [
    {
      key: 'organisation',
      label: t('rhHomeDimensions'),
      value: data.dimensions,
      to: '/rh/organisation',
      visible: access.can('view', 'organisation'),
    },
    {
      key: 'postes',
      label: t('rhHomePositions'),
      value: data.positions,
      to: '/rh/postes',
      visible: access.can('view', 'positions'),
    },
    {
      key: 'postesVacants',
      label: t('rhHomeVacantPositions'),
      value: data.vacantPositions,
      to: '/rh/postes?vacant=1',
      visible: access.can('view', 'positions'),
    },
    {
      key: 'personnes',
      label: t('rhHomePersons'),
      value: directory
        ? directory.employees.filter((emp) => emp.category === 'EMPLOYEE').length
        : (data.persons ?? '—'),
      to: '/rh/personnes',
      visible: canViewPersons,
    },
    {
      key: 'moi',
      label: t('rhHomeMySpace'),
      value: null,
      to: '/rh/moi',
      visible: access.can('view', 'mon-espace'),
    },
  ].filter((card) => card.visible);

  return (
    <RhPage title={t('rhHomeTitle')}>
      <DuotoneTeamRoster
        members={rosterMembers}
        className="rounded-2xl"
        preset="cobalt"
        height="38rem"
        eyebrow={t('rhHomeRosterEyebrow')}
        title={t('rhHomeRosterTitle')}
        intro={t('rhHomeRosterIntro')}
        cta={{ label: t('rhHomeRosterCta'), href: '/rh/personnes' }}
        labels={{
          pause: t('rhRosterPause'),
          play: t('rhRosterPlay'),
          team: t('rhRosterTeam'),
          memberLink: t('rhRosterMemberLink'),
        }}
        onMemberSelect={(member) => {
          if (member.href) navigate(member.href);
        }}
        clickFollowsLink={false}
      />
      <div className="mt-4">
        <NavExplorer />
      </div>
      <div className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(min(100%,12rem),1fr))] gap-3">
        {cards.map((card) => (
          <button
            key={card.key}
            type="button"
            onClick={() => navigate(card.to)}
            className="rounded-2xl border border-border bg-background p-4 text-left shadow-sm transition-colors hover:bg-muted/50"
          >
            <p className="text-2xl font-bold text-foreground">{card.value === null ? '—' : card.value}</p>
            <p className="text-xs text-muted-foreground">{card.label}</p>
          </button>
        ))}
      </div>
    </RhPage>
  );
}
