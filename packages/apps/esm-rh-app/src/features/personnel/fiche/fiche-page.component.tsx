import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import { Table, TableBody, TableCell, TableRow } from '@egen/ui-kit';
import { useRhAccess } from '../../../shared/rh-data.context';
import { formatDate } from '../../../shared/format';
import { RhPage } from '../../../shared/rh-page.component';
import { RhEmpty, RhError, RhForbidden, RhLoading } from '../../../shared/rh-page-state';
import PersonDetailPage from '../../personnes/person-detail-page.component';
import { useDirectory } from '../data/use-directory';
import { CollaborateurContactInfoCard } from './collaborateur-contact-info-card.component';
import { CollaborateurDetailHeader, type CollaborateurTabKey } from './collaborateur-detail-header.component';
import { useRhRecords } from './use-records';

const TABS: CollaborateurTabKey[] = ['parcours', 'conges', 'competences', 'documents'];

export default function FichePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id = '', tab } = useParams<{ id: string; tab?: CollaborateurTabKey }>();
  const allowed = useRhAccess().can('view', 'persons');
  const { sources, directory, error, isLoading } = useDirectory(allowed);
  const activeTab = tab && TABS.includes(tab) ? tab : 'parcours';
  const records = useRhRecords(id, activeTab, sources);

  if (!allowed) return <RhPage title={t('navPeople')}><RhForbidden /></RhPage>;
  if (error) return <RhPage title={t('navPeople')}><RhError error={error} /></RhPage>;
  if (isLoading || !directory) return <RhPage title={t('navPeople')}><RhLoading /></RhPage>;

  const index = directory.employees.findIndex((e) => e.id === id);
  const employee = directory.employees[index];
  if (!employee) return <RhPage title={t('navPeople')}><RhEmpty title={t('rhCommonEmpty')} /></RhPage>;
  const goTo = (personId: string, next: CollaborateurTabKey) => navigate(`/rh/personnes/${personId}/${next}`);
  const previous = directory.employees[index - 1];
  const following = directory.employees[index + 1];

  return (
    <div className="h-full min-h-0 w-full overflow-y-auto">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-4 lg:flex-row lg:items-start">
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          <CollaborateurDetailHeader
            employee={employee}
            activeTab={activeTab}
            onTabChange={(next) => goTo(id, next)}
            onPrevEmployee={previous ? () => goTo(previous.id, activeTab) : undefined}
            onNextEmployee={following ? () => goTo(following.id, activeTab) : undefined}
          />
          {activeTab === 'parcours' ? (
            <PersonDetailPage />
          ) : records.error ? (
            <RhError error={records.error} />
          ) : !records.rows ? (
            <RhLoading />
          ) : records.rows.length === 0 ? (
            <RhEmpty title={t('rhCommonEmpty')} />
          ) : (
            <Table>
              <TableBody>
                {records.rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="font-medium">{row.label}</TableCell>
                    <TableCell>{row.date ? formatDate(row.date) : null}</TableCell>
                    <TableCell className="text-right">{row.value}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
        <aside className="w-full shrink-0 lg:w-[340px]">
          <CollaborateurContactInfoCard employee={employee} />
        </aside>
      </div>
    </div>
  );
}
