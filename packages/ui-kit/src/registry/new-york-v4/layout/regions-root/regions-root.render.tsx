/** @module @category Layout */
import React from 'react';
import { createRoot } from 'react-dom/client';
import { browserRegionPersistence, configureRegionSystem } from '@egen-civitas/esm-regions';
import { egenComponentDecorator } from '@egen-civitas/esm-react-utils';
import { migrateLegacyTopBarLayers } from './legacy-topbar-layers';
import { RegionsRoot } from './regions-root.component';

// Comme le plan de travail : une racine du shell, hors de toute app, a besoin du décorateur (contexte de composant,
// i18n, garde d'erreur). `strictMode` désactivé : élément de châssis, monté une seule fois.
const DecoratedRegionsRoot = egenComponentDecorator({
  moduleName: '@egen-civitas/esm-styleguide',
  featureName: 'regions-root',
  strictMode: false,
})(RegionsRoot);

let mounted: HTMLElement | null = null;

/**
 * Monte la racine unique des régions du shell, une seule fois. `display: contents` : elle n'impose aucune boîte,
 * la disposition vient entièrement de l'arbre de régions. Rend le nœud qui l'héberge.
 */
export function renderRegionsRoot(): HTMLElement {
  if (mounted?.isConnected) return mounted;
  // Avant le premier chargement des couches : reprend celles de l'ancien moteur de la barre.
  migrateLegacyTopBarLayers();
  configureRegionSystem({ persistence: browserRegionPersistence('egen:regions:') });
  const host = document.createElement('div');
  host.id = 'egen-regions-root';
  host.style.display = 'contents';
  document.body.appendChild(host);
  createRoot(host).render(<DecoratedRegionsRoot />);
  mounted = host;
  return host;
}
