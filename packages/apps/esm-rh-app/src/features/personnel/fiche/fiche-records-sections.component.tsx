import React from 'react';
import { useTranslation } from 'react-i18next';
import { FicheRecordsTable, FicheSection } from './fiche-section.component';
import type { RhRecordRow } from './use-records';

/** Section « Congés » : demandes de congé de la personne. */
export function FicheCongesSection({ rows }: { rows: RhRecordRow[] }) {
  const { t } = useTranslation();
  return (
    <FicheSection title={t('navLeaves')} seeAllTo="/rh/conges">
      <FicheRecordsTable rows={rows} />
    </FicheSection>
  );
}

/** Section « Compétences » : compétences de la personne. */
export function FicheCompetencesSection({ rows }: { rows: RhRecordRow[] }) {
  const { t } = useTranslation();
  return (
    <FicheSection title={t('rhFicheTabSkills')} seeAllTo="/rh/performance">
      <FicheRecordsTable rows={rows} />
    </FicheSection>
  );
}

/** Section « Documents » : documents RH de la personne. */
export function FicheDocumentsSection({ rows, loading }: { rows: RhRecordRow[]; loading?: boolean }) {
  const { t } = useTranslation();
  return (
    <FicheSection title={t('navDocuments')} seeAllTo="/rh/dossier-employe">
      <FicheRecordsTable rows={rows} loading={loading} />
    </FicheSection>
  );
}
