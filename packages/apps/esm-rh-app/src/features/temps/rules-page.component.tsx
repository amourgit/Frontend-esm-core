import React from 'react';
import { useTranslation } from 'react-i18next';
import { useRhAccess } from '../../shared/rh-data.context';
import { RhPage } from '../../shared/rh-page.component';
import { RhForbidden } from '../../shared/rh-page-state';
import RulesTab from './planning/rules-tab.component';

export default function RulesPage() {
  const { t } = useTranslation();
  const allowed = useRhAccess().can('view', 'temps');
  if (!allowed)
    return (
      <RhPage title={t('rhTimeRules')}>
        <RhForbidden />
      </RhPage>
    );
  return (
    <RhPage title={t('rhTimeRules')}>
      <RulesTab />
    </RhPage>
  );
}
