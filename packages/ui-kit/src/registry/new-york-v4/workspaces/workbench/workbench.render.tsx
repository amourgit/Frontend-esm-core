/** @module @category Workbench */
import React, { type ComponentProps } from 'react';
import { createRoot } from 'react-dom/client';
import { egenComponentDecorator } from '@egen-civitas/esm-react-utils';
import { ToolWindowZone } from './tool-window-zone.component';

/**
 * Le shell monte chaque morceau du plan de travail dans sa propre racine React, hors de toute app :
 * sans décorateur, ces racines n'ont ni `ComponentContext` (les `ExtensionSlot` de `ToolWindowZone`
 * levaient « ComponentContext has not been provided » dès qu'on ouvrait une fenêtre d'outils),
 * ni namespace i18n, ni garde d'erreur. On les décore donc comme n'importe quelle app.
 * `strictMode` est désactivé : ce sont des éléments de châssis du shell, montés une seule fois.
 */
const decoratorOptions = {
  moduleName: '@egen-civitas/esm-styleguide',
  featureName: 'workbench',
  strictMode: false,
};
const DecoratedToolWindowZone =
  egenComponentDecorator<ComponentProps<typeof ToolWindowZone>>(decoratorOptions)(ToolWindowZone);

export interface WorkbenchTargets {
  zoneLeft: HTMLElement | null;
  zoneRight: HTMLElement | null;
  zoneBottom: HTMLElement | null;
}

/**
 * Monte les zones du plan de travail du shell (gauche, droite, bas, redimensionnables). Les rails n'y sont plus : leurs
 * options sont des éléments de l'arbre de régions (`RailOptionElements`, monté par le fournisseur de régions). À utiliser uniquement par le shell, une seule fois ; les apps y déclarent
 * leurs fenêtres d'outils par extensions (voir `ToolWindowMeta`).
 *
 * Tant qu'aucune extension n'est déclarée, les zones restent repliées.
 */
export function renderWorkbench({ zoneLeft, zoneRight, zoneBottom }: WorkbenchTargets) {
  if (zoneLeft) createRoot(zoneLeft).render(<DecoratedToolWindowZone anchor="left" />);
  if (zoneRight) createRoot(zoneRight).render(<DecoratedToolWindowZone anchor="right" />);
  if (zoneBottom) createRoot(zoneBottom).render(<DecoratedToolWindowZone anchor="bottom" />);
}
