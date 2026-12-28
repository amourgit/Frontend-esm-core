import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { interpolateUrl, navigate } from '@egen-civitas/esm-framework';
import { listHistoryActions } from '../data/repository';
import { RecentActionsCard } from './recent-actions-card.component';
import styles from './quick-access.module.css';

// =============================================================================
//  HISTORY SECTION — extension `quick-access-section-slot`
//
//  Contribuée par cette app dans le panneau « Accès rapide » : les 5 actions
//  les plus récentes du compte (déroulables jusqu'à 10), avec fiche détaillée
//  animée et bouton « Tout voir » vers la page `historique`.
// =============================================================================

const WIDGET_MAX = 10;

const HistorySection: React.FC = () => {
  const { t } = useTranslation();
  const { data, error, isLoading } = useSWR('history-actions', listHistoryActions);
  const actions = useMemo(() => (data ?? []).slice(0, WIDGET_MAX), [data]);

  return (
    <section className={styles.section} aria-label={t('widgetTitle')}>
      <h3 className={styles.sectionTitle}>{t('widgetTitle')}</h3>
      <RecentActionsCard
        actions={actions}
        loading={isLoading}
        error={Boolean(error)}
        onViewAll={() => navigate({ to: interpolateUrl('${egenSpaBase}/historique') })}
      />
    </section>
  );
};

export default HistorySection;
