import React from 'react';
import { useTranslation } from 'react-i18next';
import { useRhAccess } from '../../shared/rh-data.context';
import { RhPage } from '../../shared/rh-page.component';
import { RhForbidden } from '../../shared/rh-page-state';
import PlanningTab from './planning/planning-tab.component';

export default function PlanningPage() {
  const { t } = useTranslation();
  const allowed = useRhAccess().can('view', 'temps');
  if (!allowed)
    return (
      <RhPage title={t('rhTimePlanning')}>
        <RhForbidden />
      </RhPage>
    );
  return (
    <RhPage title={t('rhTimePlanning')}>
      <PlanningTab />
    </RhPage>
  );
}
