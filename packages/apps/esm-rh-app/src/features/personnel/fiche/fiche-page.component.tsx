import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import { useRhAccess } from '../../../shared/rh-data.context';
import { RhPage } from '../../../shared/rh-page.component';
import { RhEmpty, RhError, RhForbidden, RhLoading } from '../../../shared/rh-page-state';
import { useDirectory } from '../data/use-directory';
import { FicheLayout } from './fiche-layout.component';
import { useRhFicheRecords } from './use-records';

export default function FichePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id = '' } = useParams<{ id: string }>();
  const allowed = useRhAccess().can('view', 'persons');
  const { sources, directory, error, isLoading } = useDirectory(allowed);
  const records = useRhFicheRecords(id, sources);

  if (!allowed)
    return (
      <RhPage title={t('navPeople')}>
        <RhForbidden />
      </RhPage>
    );
  if (error)
    return (
      <RhPage title={t('navPeople')}>
        <RhError error={error} />
      </RhPage>
    );
  if (isLoading || !directory)
    return (
      <RhPage title={t('navPeople')}>
        <RhLoading />
      </RhPage>
    );

  const index = directory.employees.findIndex((e) => e.id === id);
  const employee = directory.employees[index];
  if (!employee)
    return (
      <RhPage title={t('navPeople')}>
        <RhEmpty title={t('rhCommonEmpty')} />
      </RhPage>
    );

  const goTo = (personId: string) => navigate(`/rh/personnes/${personId}`);
  const previous = directory.employees[index - 1];
  const following = directory.employees[index + 1];

  return (
    <FicheLayout
      employee={employee}
      personId={employee.id}
      employees={directory.employees}
      records={records}
      onPrevEmployee={previous ? () => goTo(previous.id) : undefined}
      onNextEmployee={following ? () => goTo(following.id) : undefined}
      onSelectEmployee={goTo}
    />
  );
}
