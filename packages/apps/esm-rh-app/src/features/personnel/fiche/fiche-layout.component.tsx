import React, { useEffect, useMemo, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { getRegionSystem, regionStyle, type RegionTreeNode } from '@egen-civitas/esm-framework/src/internal';
import PersonDetailPage from '../../personnes/person-detail-page.component';
import type { DirectoryEmployee } from '../data/directory-data';
import { CollaborateurContactInfoCard } from './collaborateur-contact-info-card.component';
import { FicheActivite } from './fiche-activite.component';
import { FicheCompetencesSection, FicheCongesSection, FicheDocumentsSection } from './fiche-records-sections.component';
import { FicheEquipe } from './fiche-equipe.component';
import { FicheHero } from './fiche-hero.component';
import { FichePied } from './fiche-pied.component';
import { FicheRaccourcis } from './fiche-raccourcis.component';
import { FicheSoldes } from './fiche-soldes.component';
import { FicheSynthese } from './fiche-synthese.component';
import type { RhFicheRecords } from './use-records';
import './fiche-layout.css';

export interface FicheLayoutProps {
  employee: DirectoryEmployee;
  personId: string;
  employees: DirectoryEmployee[];
  records: RhFicheRecords;
  onPrevEmployee?: () => void;
  onNextEmployee?: () => void;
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
      'rh.fiche.parcours': { parent: 'rh.fiche.colonne-droite', order: 20, ...section(t('rhFicheTabCareer')) },
      'rh.fiche.conges': { parent: 'rh.fiche.colonne-droite', order: 30, ...section(t('navLeaves')) },
      'rh.fiche.competences': { parent: 'rh.fiche.colonne-droite', order: 40, ...section(t('rhFicheTabSkills')) },
      'rh.fiche.documents': { parent: 'rh.fiche.colonne-droite', order: 50, ...section(t('navDocuments')) },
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
}: FicheLayoutProps) {
  const { t } = useTranslation();
  const system = getRegionSystem();
  const regionsDoc = useMemo(() => ficheRegionsDocument((key) => t(key)), [t]);

  useEffect(() => system.propose(SOURCE, regionsDoc), [system, regionsDoc]);

  const state = useSyncExternalStore(system.store.subscribe, system.store.getState, system.store.getState);
  const tree = useMemo(() => system.resolve({}, state), [system, state]);
  const root = tree.index.get('region:rh.fiche');

  const content: Record<string, React.ReactNode> = {
    'rh.fiche.hero': <FicheHero employee={employee} onPrevEmployee={onPrevEmployee} onNextEmployee={onNextEmployee} />,
    'rh.fiche.synthese': <FicheSynthese employee={employee} />,
    'rh.fiche.raccourcis': <FicheRaccourcis />,
    'rh.fiche.parcours': <PersonDetailPage embedded />,
    'rh.fiche.conges': <FicheCongesSection rows={records.conges} />,
    'rh.fiche.competences': <FicheCompetencesSection rows={records.competences} />,
    'rh.fiche.documents': <FicheDocumentsSection rows={records.documents} loading={records.documentsLoading} />,
    'rh.fiche.contact': <CollaborateurContactInfoCard employee={employee} />,
    'rh.fiche.soldes': <FicheSoldes personId={personId} />,
    'rh.fiche.equipe': <FicheEquipe employee={employee} employees={employees} />,
    'rh.fiche.activite': <FicheActivite conges={records.conges} documents={records.documents} />,
    'rh.fiche.pied': <FichePied />,
  };

  const renderNode = (node: RegionTreeNode): React.ReactNode => {
    const style = regionStyle(node.settings);
    const hidden = node.hidden === true;
    return (
      <div
        key={node.id}
        className={node.id === 'rh.fiche.colonne-gauche' ? 'rh-fiche-colonne-gauche' : undefined}
        data-region-id={node.id}
        data-region-label={node.settings.name}
        role="region"
        aria-label={node.settings.name}
        style={hidden ? { ...style, display: 'none' } : style}
        aria-hidden={hidden || undefined}
      >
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
