import { listAll } from '../../shared/list-all';
import React from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { ReferenceSection } from '../../shared/reference-section.component';
import { useRhAccess, useRhPorts, useRhRole } from '../../shared/rh-data.context';
import { RhPage } from '../../shared/rh-page.component';
import { RhError, RhForbidden, RhLoading } from '../../shared/rh-page-state';
import { ApprovalCircuitsSection } from './approval-circuits-section.component';
import { ContractTypesSection } from './contract-types-section.component';
import { MatriculeFormatSection } from './matricule-format-section.component';
import { PosteListsSection } from './poste-lists-section.component';
import { LeaveTypesSection } from './leave-types-section.component';

/** Toutes les règles que l’organisation définit elle-même, au même endroit. */
export default function ReglagesPage() {
  const { t } = useTranslation();
  const access = useRhAccess();
  const ports = useRhPorts();
  const role = useRhRole();
  const rh = access.can('administer', 'rh');
  const leaves = access.can('administer', 'conges');
  const { data: leaveTypes, error } = useSWR(leaves ? ['rh/leave-type-settings', role] : null, async () =>
    (await listAll((page) => ports.repositories.leaveTypes.list(page))).items,
  );
  const title = t('navSettings');

  if (!rh && !leaves) return <RhPage title={title}><RhForbidden /></RhPage>;
  if (error) return <RhPage title={title}><RhError error={error} /></RhPage>;
  if (leaves && !leaveTypes) return <RhPage title={title}><RhLoading /></RhPage>;

  return (
    <RhPage title={title}>
      {leaveTypes ? <LeaveTypesSection leaveTypes={leaveTypes} /> : null}
      {leaves ? <ApprovalCircuitsSection /> : null}
      {rh ? (
        <>
          <MatriculeFormatSection />
          <ContractTypesSection />
          <ReferenceSection list="departureReason" title={t('rhRefDepartureReasons')} />
          <ReferenceSection list="documentKind" title={t('rhRefDocumentKinds')} />
          <ReferenceSection list="caseKind" title={t('rhRefCaseKinds')} />
          <PosteListsSection />
        </>
      ) : null}
    </RhPage>
  );
}
