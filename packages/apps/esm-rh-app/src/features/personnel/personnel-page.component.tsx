import React from 'react';
import { useTranslation } from 'react-i18next';
import { useRhAccess } from '../../shared/rh-data.context';
import { RhPage } from '../../shared/rh-page.component';
import { RhError, RhForbidden, RhLoading } from '../../shared/rh-page-state';
import { PersonnelDirectory } from './directory/personnel-directory.component';
import { useDirectory } from './data/use-directory';

export default function PersonnelPage() {
  const { t } = useTranslation();
  const allowed = useRhAccess().can('view', 'persons');
  const { directory, error, isLoading, refresh } = useDirectory(allowed);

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

  return <PersonnelDirectory employees={directory.employees.filter((employee) => employee.category !== 'CANDIDATE')} dimensions={directory.dimensions} onRefresh={refresh} />;
}
