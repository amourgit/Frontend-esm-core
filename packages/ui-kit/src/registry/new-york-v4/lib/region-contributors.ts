import type { ComponentType } from 'react';

/**
 * Contributions que `RegionsRoot` monte dans l'arbre de régions en plus de l'ossature et des niveaux
 * transitoires. Enregistrées à l'évaluation du module par les couches hautes (`workspaces`…), lues
 * par `layout/regions-root` — le sens des dépendances interdit à `layout` d'importer `workspaces`.
 *
 * L'enregistrement a lieu au chargement du paquet (`@egen/ui-kit/internal` évalue `workspaces/workbench`),
 * donc toujours avant le premier rendu de `RegionsRoot`.
 */
const contributors: ComponentType[] = [];

export function registerRegionContributor(component: ComponentType): void {
  if (!contributors.includes(component)) contributors.push(component);
}

/** Contributions enregistrées, dans l'ordre d'enregistrement. */
export function regionContributors(): readonly ComponentType[] {
  return contributors;
}
