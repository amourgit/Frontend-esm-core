import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@egen/ui-kit/components/ui/tabs';
import { getRegionSystem, regionStyle, type RegionTreeNode } from '@egen-civitas/esm-framework/src/internal';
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

type Translate = (key: string) => string;

const COLUMN = { mode: 'flex' as const, direction: 'column' as const };
const shrink0 = { size: { shrink: 0 } };
/** Hauteur du scrollport (`page.principal`) : viewport moins TopBar, pied et zone basse. */
const VIEWPORT_HEIGHT =
  'calc(100vh - var(--egen-navbar-height, 0px) - var(--egen-footer-height, 0px) - var(--egen-zone-bottom-height, 0px))';

function section(name: string) {
  return { name, ...shrink0 };
}

/**
 * Arbre `rh.fiche.*` proposé au moteur de régions du shell : chaque section de la
 * fiche est une région déplaçable, masquable et réordonnable depuis l'éditeur de
 * dispositions (mêmes couches et même persistance que `page.*`). Les noms passent
 * par `t()` : la proposition est re-posée si la langue change.
 */
function ficheRegionsDocument(t: Translate) {
  return {
    regions: {
      'rh.fiche': {
        name: t('rhFicheRegionFiche'),
        layout: { ...COLUMN, gap: '1.25rem' },
        // Hauteur bornée au scrollport : la page ne scrolle plus, chaque colonne
        // gère son propre débordement — la barre latérale reste ainsi fixe sans
        // dépendre de `position: sticky`.
        size: { grow: 1, minHeight: '0', height: VIEWPORT_HEIGHT },
        appearance: { padding: '1rem 1.25rem 1.5rem' },
        responsive: {
          '0-1023': { size: { height: 'auto' } },
        },
      },
      // `order` explicite partout : à ordre égal, le moteur trie par id
      // alphabétiquement — sans ça la disposition serait imprévisible.
      // L'interface ne contient que les deux colonnes : toutes les sections
      // vivent dans `colonne-gauche` ou `colonne-droite`.
      'rh.fiche.colonnes': {
        parent: 'rh.fiche',
        order: 10,
        name: t('rhFicheRegionContent'),
        layout: { mode: 'flex', direction: 'row', gap: '1.25rem' },
        size: { grow: 1, minHeight: '0' },
        // Conteneur à hauteur bornée : les deux colonnes s'étirent sur toute sa
        // hauteur (align-items: stretch par défaut) et chacune scrolle en interne.
        behavior: { overflow: 'hidden' },
        responsive: {
          '0-1023': {
            layout: { mode: 'flex', direction: 'column', gap: '1.25rem' },
            behavior: { overflow: 'visible' },
          },
        },
      },
      // Colonne de gauche : barre latérale étroite. Hauteur = conteneur (stretch)
      // et scroll interne sans barre visible — elle ne bouge jamais, c'est la
      // colonne de droite qui défile dans son propre panneau.
      'rh.fiche.colonne-gauche': {
        parent: 'rh.fiche.colonnes',
        order: 10,
        name: t('rhFicheRegionSidebar'),
        layout: { ...COLUMN, gap: '1.75rem' },
        size: { width: '20rem', minWidth: '16rem', shrink: 0 },
        behavior: { overflow: 'auto' },
        appearance: { css: { 'scrollbar-width': 'none', 'overscroll-behavior': 'contain' } },
        responsive: {
          '0-1023': {
            order: 20,
            size: { width: '100%', minWidth: '0' },
            behavior: { overflow: 'visible' },
          },
        },
      },
      'rh.fiche.synthese': { parent: 'rh.fiche.colonne-gauche', order: 10, ...section(t('rhFicheRegionSummary')) },
      'rh.fiche.raccourcis': { parent: 'rh.fiche.colonne-gauche', order: 20, ...section(t('rhFicheShortcuts')) },
      'rh.fiche.contact': { parent: 'rh.fiche.colonne-gauche', order: 30, ...section(t('rhFicheRegionContact')) },
      'rh.fiche.soldes': { parent: 'rh.fiche.colonne-gauche', order: 40, ...section(t('rhFicheLeaveBalances')) },
      'rh.fiche.equipe': { parent: 'rh.fiche.colonne-gauche', order: 50, ...section(t('rhFicheTeam')) },
      'rh.fiche.presence': { parent: 'rh.fiche.colonne-gauche', order: 55, ...section(t('rhFicheRegionPresence')) },
      'rh.fiche.sphere': { parent: 'rh.fiche.colonne-gauche', order: 15, ...section(t('rhFicheSphere')) },
      'rh.fiche.activite': { parent: 'rh.fiche.colonne-gauche', order: 60, ...section(t('rhFicheActivity')) },
      'rh.fiche.pied': { parent: 'rh.fiche.colonne-gauche', order: 70, ...section(t('rhFicheRegionFooter')) },
      // Colonne de droite : colonne principale, toute la largeur restante.
      // Elle défile dans son propre panneau (`overflow: auto`), sans faire
      // bouger la barre latérale.
      'rh.fiche.colonne-droite': {
        parent: 'rh.fiche.colonnes',
        order: 20,
        name: t('rhFicheRegionMain'),
        layout: { ...COLUMN, gap: '2rem' },
        size: { grow: 1, shrink: 1, basis: '0', minWidth: '0' },
        behavior: { overflow: 'auto' },
        responsive: {
          // Sur mobile la colonne principale passe avant la barre latérale.
          '0-1023': { order: 5, behavior: { overflow: 'visible' } },
        },
      },
      'rh.fiche.hero': { parent: 'rh.fiche.colonne-droite', order: 10, ...section(t('rhFicheRegionIdentity')) },
      'rh.fiche.informations': {
        parent: 'rh.fiche.colonne-droite',
        order: 20,
        ...section(t('rhPersonnesInformation')),
      },
      'rh.fiche.relations': { parent: 'rh.fiche.colonne-droite', order: 30, ...section(t('rhPersonnesEmployments')) },
      'rh.fiche.conges': { parent: 'rh.fiche.colonne-droite', order: 40, ...section(t('navLeaves')) },
      'rh.fiche.competences': { parent: 'rh.fiche.colonne-droite', order: 50, ...section(t('rhFicheTabSkills')) },
      'rh.fiche.documents': { parent: 'rh.fiche.colonne-droite', order: 60, ...section(t('navDocuments')) },
      'rh.fiche.formations': { parent: 'rh.fiche.colonne-droite', order: 65, ...section(t('navTraining')) },
      'rh.fiche.actions': { parent: 'rh.fiche.colonne-droite', order: 70, ...section(t('rhCommonActions')) },
    },
  };
}

const SOURCE = 'app:@egen/esm-rh-app:fiche';

/**
 * Rend l'arbre `rh.fiche` résolu par le moteur : ordre, visibilité et réglages
 * (disposition, taille, apparence, responsive) viennent de l'arbre — les actions
 * de l'éditeur de dispositions s'appliquent donc telles quelles à la fiche.
 * Chaque région feuille reçoit son contenu depuis `content` ; les conteneurs
 * (`rh.fiche`, `*.colonnes`, `*.colonne-*`) ne rendent que leurs sous-régions.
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
  const system = getRegionSystem();
  const regionsDoc = useMemo(() => ficheRegionsDocument((key) => t(key)), [t]);

  useEffect(() => system.propose(SOURCE, regionsDoc), [system, regionsDoc]);

  const state = useSyncExternalStore(system.store.subscribe, system.store.getState, system.store.getState);
  const tree = useMemo(() => system.resolve({}, state), [system, state]);
  const root = tree.index.get('region:rh.fiche');
  const colonneDroiteRef = useRef<HTMLDivElement | null>(null);
  const [activeTab, setActiveTab] = useState<string | null>(null);

  const content: Record<string, React.ReactNode> = {
    'rh.fiche.hero': <FicheHero employee={employee} onPrevEmployee={onPrevEmployee} onNextEmployee={onNextEmployee} />,
    'rh.fiche.synthese': <FicheSynthese employee={employee} />,
    'rh.fiche.raccourcis': <FicheRaccourcis />,
    'rh.fiche.informations': <PersonDetailPage embedded sections={{ information: true, employment: false }} />,
    'rh.fiche.relations': <PersonDetailPage embedded sections={{ information: false, employment: true }} />,
    'rh.fiche.conges': <FicheCongesSection rows={records.conges} />,
    'rh.fiche.competences': <FicheCompetencesSection rows={records.competences} />,
    'rh.fiche.documents': <FicheDocumentsSection rows={records.documents} loading={records.documentsLoading} />,
    'rh.fiche.formations': <FicheFormations personId={personId} />,
    'rh.fiche.actions': <FicheActions personId={personId} />,
    'rh.fiche.contact': <CollaborateurContactInfoCard employee={employee} />,
    'rh.fiche.soldes': <FicheSoldes personId={personId} />,
    'rh.fiche.equipe': <FicheEquipe employee={employee} employees={employees} />,
    'rh.fiche.presence': <FichePresence employee={employee} />,
    'rh.fiche.sphere': <FicheSphere employees={employees} onSelectEmployee={onSelectEmployee} />,
    'rh.fiche.activite': <FicheActivite conges={records.conges} documents={records.documents} />,
    'rh.fiche.pied': <FichePied />,
  };

  const renderNode = (node: RegionTreeNode): React.ReactNode => {
    const style = regionStyle(node.settings);
    const hidden = node.hidden === true;
    // Colonne principale : le héros reste au-dessus, chaque autre section
    // visible devient un onglet. La liste est sticky dans le panneau qui
    // défile (`overflow: auto` sur cette région) : elle reste collée en haut
    // pendant que le contenu de l'onglet défile en dessous.
    if (node.id === 'rh.fiche.colonne-droite') {
      const pinned = node.children.filter((child) => child.kind !== 'region' || child.id === 'rh.fiche.hero');
      const tabs = node.children.filter(
        (child) => child.kind === 'region' && child.id !== 'rh.fiche.hero' && child.hidden !== true,
      );
      const firstTab = tabs[0]?.id;
      // Onglet actif contrôlé : si l'onglet choisi est masqué/réordonné dans
      // l'éditeur de dispositions, on retombe sur le premier onglet visible.
      const currentTab = tabs.some((tab) => tab.id === activeTab) ? (activeTab as string) : firstTab;
      return (
        <div
          key={node.id}
          ref={colonneDroiteRef}
          data-region-id={node.id}
          data-region-label={node.settings.name}
          role="region"
          aria-label={node.settings.name}
          style={hidden ? { ...style, display: 'none' } : style}
          aria-hidden={hidden || undefined}
        >
          {pinned.map((child) =>
            child.kind === 'region' ? renderNode(child) : <div key={child.id} data-element-id={child.id} />,
          )}
          {firstTab ? (
            <Tabs
              className={styles['rh-fiche-tabs']}
              value={currentTab}
              onValueChange={(value) => {
                setActiveTab(value);
                if (colonneDroiteRef.current) colonneDroiteRef.current.scrollTop = 0;
              }}
            >
              <TabsList backdrop="blur" sticky stickyOffset={0}>
                {tabs.map((child) => (
                  <TabsTrigger key={child.id} value={child.id}>
                    {child.settings.name ?? child.id}
                  </TabsTrigger>
                ))}
              </TabsList>
              {tabs.map((child) => (
                <TabsContent key={child.id} value={child.id} animation="fade">
                  {renderNode(child)}
                </TabsContent>
              ))}
            </Tabs>
          ) : null}
        </div>
      );
    }
    const containerClassName =
      node.id === 'rh.fiche.colonne-gauche'
        ? styles['rh-fiche-colonne-gauche']
        : node.id === 'rh.fiche.colonnes'
          ? styles['rh-fiche-colonnes']
          : undefined;
    return (
      <div
        key={node.id}
        className={containerClassName}
        data-region-id={node.id}
        data-region-label={node.settings.name}
        role="region"
        aria-label={node.settings.name}
        style={hidden ? { ...style, display: 'none' } : style}
        aria-hidden={hidden || undefined}
      >
        {node.id === 'rh.fiche.colonnes' && employee.outOfService ? (
          <div className={styles['rh-fiche-backdrop']} aria-hidden="true">
            <ServiceStatusIcon
              state="out-of-service"
              className="h-[min(68%,30rem)] w-[min(68%,30rem)] max-w-[80%] max-h-[80%] text-destructive/60"
            />
          </div>
        ) : null}
        {node.children.map((child) =>
          child.kind === 'region' ? renderNode(child) : <div key={child.id} data-element-id={child.id} />,
        )}
        {content[node.id]}
      </div>
    );
  };

  if (!root) return null;
  return <>{renderNode(root)}</>;
}
