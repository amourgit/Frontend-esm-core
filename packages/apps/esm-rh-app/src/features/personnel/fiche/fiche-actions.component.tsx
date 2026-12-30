import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { Link } from 'react-router-dom';
import { Button } from '@egen/ui-kit';
import { LeaveRequestSheet } from '../../../shared/leave-request-sheet.component';
import { useRhAccess, useRhPorts, useRhRole } from '../../../shared/rh-data.context';
import { RhEmpty, RhLoading } from '../../../shared/rh-page-state';
import { AllocationSection } from '../../conges/allocation-section.component';
import { JourneyTemplatesSection } from '../../parcours/journey-templates-section.component';

/** Ce que le gestionnaire peut faire pour cette personne, sans quitter sa fiche. */
export function FicheActions({ personId }: { personId: string }) {
  const { t } = useTranslation();
  const access = useRhAccess();
  const ports = useRhPorts();
  const role = useRhRole();
  const [leaveOpen, setLeaveOpen] = useState(false);
  const { data } = useSWR(['rh/fiche-actions', personId, role], async () => {
    const all = { page: 1, pageSize: 10000 };
    const [employments, leaveTypes] = await Promise.all([
      ports.repositories.employments.list(all),
      ports.repositories.leaveTypes.list(all),
    ]);
    return {
      employmentIds: employments.items
        .filter((e) => e.personId === personId && e.status !== 'TERMINATED')
        .map((e) => e.id),
      leaveTypes: leaveTypes.items.filter((type) => type.active),
    };
  });

  if (!data) return <RhLoading />;
  if (data.employmentIds.length === 0) return <RhEmpty title={t('rhFicheNoRelation')} />;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Button type="button" onClick={() => setLeaveOpen(true)}>
          {t('rhFicheRequestLeave')}
        </Button>
        {access.can('create', 'mobilite') ? (
          <Button asChild type="button" variant="outline" className="ml-2">
            <Link to={`/rh/mobilite/nouveau?employment=${data.employmentIds[0]}`}>{t('rhMobPrepare')}</Link>
          </Button>
        ) : null}
        <LeaveRequestSheet open={leaveOpen} onOpenChange={setLeaveOpen} defaultEmploymentId={data.employmentIds[0]} />
      </div>
      {access.can('administer', 'conges') ? (
        <AllocationSection
          key={data.employmentIds.join()}
          leaveTypes={data.leaveTypes}
          employmentIds={data.employmentIds}
          forEveryone={false}
        />
      ) : null}
      {access.can('administer', 'rh') ? (
        <JourneyTemplatesSection key={data.employmentIds.join()} employmentIds={data.employmentIds} applyOnly />
      ) : null}
    </div>
  );
}
