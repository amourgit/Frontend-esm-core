import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@egen/ui-kit/components/ui/tabs';
import { ThreeColumnsLayout } from '@egen/ui-kit/internal';
import PersonDetailPage from '../../personnes/person-detail-page.component';
import type { DirectoryEmployee } from '../data/directory-data';
import { CollaborateurContactInfoCard } from './collaborateur-contact-info-card.component';
import { FicheActivite } from './fiche-activite.component';
import { FicheCompetencesSection, FicheCongesSection, FicheDocumentsSection } from './fiche-records-sections.component';
import { FicheActions } from './fiche-actions.component';
import { FicheFormations } from './fiche-formations.component';
import { FicheEquipe } from './fiche-equipe.component';
import { FicheHero } from './fiche-hero.component';
import { FichePied } from './fiche-pied.component';
import { FichePresence } from './fiche-presence.component';
import { FicheRaccourcis } from './fiche-raccourcis.component';
import { FicheSoldes } from './fiche-soldes.component';
import { FicheSphere } from './fiche-sphere.component';
import { ServiceStatusIcon } from '../service-status-icon.component';
import { FicheSynthese } from './fiche-synthese.component';
import type { RhFicheRecords } from './use-records';
import styles from './fiche-layout.css';

export interface FicheLayoutProps {
  employee: DirectoryEmployee;
  personId: string;
  employees: DirectoryEmployee[];
  records: RhFicheRecords;
  onPrevEmployee?: () => void;
  onNextEmployee?: () => void;
  /** Appelé quand une personne est choisie dans la sphère de la colonne latérale. */
  onSelectEmployee?: (personId: string) => void;
}

/** Onglets de la colonne principale. */
function FicheOnglets({ personId, records }: { personId: string; records: RhFicheRecords }) {
  const { t } = useTranslation();
  const [current, setCurrent] = useState('informations');
  const ref = useRef<HTMLDivElement>(null);
  const tabs: Array<[string, string, React.ReactNode]> = [
    [
      'informations',
      t('rhPersonnesInformation'),
      <PersonDetailPage embedded sections={{ information: true, employment: false }} />,
    ],
    [
      'relations',
      t('rhPersonnesEmployments'),
      <PersonDetailPage embedded sections={{ information: false, employment: true }} />,
    ],
    ['conges', t('navLeaves'), <FicheCongesSection rows={records.conges} />],
    ['competences', t('rhFicheTabSkills'), <FicheCompetencesSection rows={records.competences} />],
    [
      'documents',
      t('navDocuments'),
      <FicheDocumentsSection rows={records.documents} loading={records.documentsLoading} />,
    ],
    ['formations', t('navTraining'), <FicheFormations personId={personId} />],
    ['actions', t('rhCommonActions'), <FicheActions personId={personId} />],
  ];

  return (
    <div ref={ref}>
      <Tabs
        className={styles['rh-fiche-tabs']}
        value={current}
        onValueChange={(value) => {
          setCurrent(value);
          // Le défilement appartient à la colonne de la mise en page, pas à ce composant.
          const column = ref.current?.closest('[data-region-id="rh.fiche.principale"]');
          if (column) column.scrollTop = 0;
        }}
      >
        <TabsList backdrop="blur" sticky stickyOffset={0}>
          {tabs.map(([key, label]) => (
            <TabsTrigger key={key} value={key}>
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
        {tabs.map(([key, , content]) => (
          <TabsContent key={key} value={key} animation="fade">
            {content}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}

/**
 * Fiche collaborateur sur la mise en page commune `ThreeColumnsLayout` : synthèse à gauche, identité et onglets au
 * centre. La structure (colonnes, défilement, mobile, édition) appartient à la mise en page ; la fiche ne déclare que
 * ses contenus et ses surcharges.
 */
export function FicheLayout({
  employee,
  personId,
  employees,
  records,
  onPrevEmployee,
  onNextEmployee,
  onSelectEmployee,
}: FicheLayoutProps) {
  const { t } = useTranslation();
  const block = (key: string, name: string, content: React.ReactNode) => ({ key, name, content });

  return (
    <ThreeColumnsLayout
      id="rh.fiche"
      scroll="columns"
      settings={{
        root: { name: t(employee.category === 'CANDIDATE' ? 'rhFicheRegionCandidate' : 'rhFicheRegionFiche'), appearance: { padding: '1rem 1.25rem 1.5rem' } },
        columns: { name: t('rhFicheRegionContent') },
        left: {
          name: t('rhFicheRegionSidebar'),
          layout: { gap: '1.75rem' },
          size: { width: '20rem', minWidth: '16rem' },
          appearance: { css: { 'scrollbar-width': 'none', 'overscroll-behavior': 'contain' } },
          // Sur mobile la colonne principale passe avant la barre latérale.
          responsive: { '0-1023': { order: 30, size: { minWidth: '0' } } },
        },
        main: { name: t('rhFicheRegionMain'), layout: { gap: '2rem' } },
      }}
      backdrop={
        employee.outOfService ? (
          <ServiceStatusIcon
            state="out-of-service"
            className="h-[min(68%,30rem)] w-[min(68%,30rem)] max-w-[80%] max-h-[80%] text-destructive/60"
          />
        ) : undefined
      }
      sections={{
        left: [
          block('synthese', t('rhFicheRegionSummary'), <FicheSynthese employee={employee} />),
          block(
            'sphere',
            t('rhFicheSphere'),
            <FicheSphere employees={employees} onSelectEmployee={onSelectEmployee} />,
          ),
          block('raccourcis', t('rhFicheShortcuts'), <FicheRaccourcis />),
          block('contact', t('rhFicheRegionContact'), <CollaborateurContactInfoCard employee={employee} />),
          ...(employee.category === 'CANDIDATE'
            ? []
            : [
          block('soldes', t('rhFicheLeaveBalances'), <FicheSoldes personId={personId} />),
          block('equipe', t('rhFicheTeam'), <FicheEquipe employee={employee} employees={employees} />),
          block('presence', t('rhFicheRegionPresence'), <FichePresence employee={employee} />),
              ]),
          block(
            'activite',
            t('rhFicheActivity'),
            <FicheActivite conges={records.conges} documents={records.documents} />,
          ),
          block('pied', t('rhFicheRegionFooter'), <FichePied />),
        ],
        main: [
          block(
            'identite',
            t('rhFicheRegionIdentity'),
            <FicheHero employee={employee} onPrevEmployee={onPrevEmployee} onNextEmployee={onNextEmployee} />,
          ),
          // Les onglets repartent du premier quand on change de personne.
          block('onglets', t('rhFicheRegionContent'), <FicheOnglets personId={personId} records={records} />),
        ],
      }}
    />
  );
}
