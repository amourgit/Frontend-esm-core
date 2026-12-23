import React from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { useNavigate } from 'react-router-dom';
import { HeroCarousel } from '@egen/ui-kit/components/media/hero-carousel';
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

  if (isLoading) return <RhPage title={t('rhHomeTitle')}><RhLoading /></RhPage>;
  if (error) return <RhPage title={t('rhHomeTitle')}><RhError error={error} /></RhPage>;
  if (!data) return <RhPage title={t('rhHomeTitle')}><RhEmpty title={t('rhCommonEmpty')} /></RhPage>;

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
      value: data.persons ?? '—',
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
      <HeroCarousel
        className="h-[30rem] rounded-2xl border border-border"
        variant="deck"
        tone="theme"
        background={false}
        items={cards.map((card) => ({
          id: card.key,
          title: card.value === null ? card.label : String(card.value),
          description: card.value === null ? t('rhHomeOverviewDescription') : card.label,
          actions: [{ label: t('rhCommonOpen'), onClick: () => navigate(card.to) }],
        }))}
      />
    </RhPage>
  );
}
