import React, { useEffect, useMemo, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { getRegionSystem, regionStyle, type RegionTreeNode } from '@egen-civitas/esm-framework/src/internal';

export interface EvenementsLayoutProps {
  /** En-tête de page (titre, sous-titre, actions). */
  header: React.ReactNode;
  /** Contenu de la colonne de gauche : visualisation d'activité. */
  left?: React.ReactNode;
  /** Contenu de la colonne principale : contrôles, stats et timeline. */
  main: React.ReactNode;
  /** Contenu de la colonne de droite : rail de filtres. */
  filter: React.ReactNode;
  /** Ref du conteneur scrollable de la colonne principale (timeline). */
  mainScrollRef?: React.RefObject<HTMLDivElement | null>;
}

const SOURCE = 'app:@egen/esm-rh-app:evenements-presence';
const COLUMN = { mode: 'flex' as const, direction: 'column' as const };
/** Hauteur du scrollport (`page.principal`) : viewport moins TopBar, pied et zone basse. */
const VIEWPORT_HEIGHT =
  'calc(100vh - var(--egen-navbar-height, 0px) - var(--egen-footer-height, 0px) - var(--egen-zone-bottom-height, 0px))';

type Translate = (key: string) => string;

/**
 * Arbre `rh.evenements` proposé au moteur de régions du shell : trois colonnes
 * à états distincts — gauche (activité, fit-content), principale
 * (timeline, scroll interne) et droite (filtres, fit-content). Chaque région
 * est déplaçable, masquable et réordonnable depuis l'éditeur de dispositions.
 */
function evenementsRegionsDocument(t: Translate) {
  return {
    regions: {
      'rh.evenements': {
        name: t('navPresenceEvents'),
        layout: { ...COLUMN, gap: '1.25rem' },
        size: { grow: 1, minHeight: '0', height: VIEWPORT_HEIGHT },
        appearance: { padding: '1rem 1.25rem 1.5rem' },
        responsive: {
          '0-1023': { size: { height: 'auto' } },
        },
      },
      'rh.evenements.entete': {
        parent: 'rh.evenements',
        order: 5,
        name: t('rhEventsRegionHeader'),
        layout: COLUMN,
        size: { shrink: 0 },
      },
      'rh.evenements.colonnes': {
        parent: 'rh.evenements',
        order: 10,
        name: t('rhEventsRegionColumns'),
        layout: { mode: 'flex', direction: 'row', gap: '1.25rem' },
        size: { grow: 1, minHeight: '0' },
        behavior: { overflow: 'hidden' },
        responsive: {
          '0-1023': {
            layout: { mode: 'flex', direction: 'column', gap: '1.25rem' },
            behavior: { overflow: 'visible' },
          },
        },
      },
      // Colonne gauche : visualisation d'activité (fit-content, sa largeur
      // vient de son contenu — ex. la heatmap presence/absences).
      'rh.evenements.colonne-gauche': {
        parent: 'rh.evenements.colonnes',
        order: 10,
        name: t('rhEventsRegionLeft'),
        layout: COLUMN,
        size: { shrink: 0 },
        behavior: { overflow: 'visible' },
      },
      // Colonne principale : toute la largeur restante, scroll interne.
      'rh.evenements.colonne-principale': {
        parent: 'rh.evenements.colonnes',
        order: 20,
        name: t('rhEventsRegionMain'),
        layout: { ...COLUMN, gap: '1.25rem' },
        size: { grow: 1, shrink: 1, basis: '0', minWidth: '0' },
        behavior: { overflow: 'auto' },
        responsive: {
          '0-1023': {
            behavior: { overflow: 'visible' },
            size: { grow: 1, shrink: 1, basis: 'auto', minWidth: '0' },
          },
        },
      },
      // Colonne droite : filtres en fit-content, centrée en hauteur.
      'rh.evenements.colonne-droite': {
        parent: 'rh.evenements.colonnes',
        order: 30,
        name: t('rhEventsRegionFilters'),
        layout: COLUMN,
        size: { shrink: 0 },
        behavior: { overflow: 'visible' },
      },
    },
  };
}

/**
 * Rend l'arbre `rh.evenements` résolu par le moteur : ordre, visibilité et
 * réglages viennent de l'arbre — les actions de l'éditeur de dispositions
 * s'appliquent donc telles quelles à la page.
 */
export function EvenementsLayout({ header, left, main, filter, mainScrollRef }: EvenementsLayoutProps) {
  const { t } = useTranslation();
  const system = getRegionSystem();
  const regionsDoc = useMemo(() => evenementsRegionsDocument((key) => t(key)), [t]);

  useEffect(() => system.propose(SOURCE, regionsDoc), [system, regionsDoc]);

  const state = useSyncExternalStore(system.store.subscribe, system.store.getState, system.store.getState);
  const tree = useMemo(() => system.resolve({}, state), [system, state]);
  const root = tree.index.get('region:rh.evenements');

  const content: Record<string, React.ReactNode> = {
    'rh.evenements.entete': header,
    'rh.evenements.colonne-gauche': left,
    'rh.evenements.colonne-principale': main,
    // Hauteur = colonne étirée : le rail de filtres reste centré en hauteur,
    // sans scroll propre (overflow visible pour laisser passer l'aperçu).
    'rh.evenements.colonne-droite': <div className="flex h-full items-center justify-center">{filter}</div>,
  };

  const renderNode = (node: RegionTreeNode): React.ReactNode => {
    const style = regionStyle(node.settings);
    const hidden = node.hidden === true;
    return (
      <div
        key={node.id}
        ref={node.id === 'rh.evenements.colonne-principale' ? mainScrollRef : undefined}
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
