import React from 'react';
import { AnimatedHomeBackground, PageBackground } from '@egen-civitas/ui-kit/internal';

// =============================================================================
//  HOME BACKGROUND — Arrière-plan de la page d'accueil
//
//  Le fond n'est plus rendu ici : le shell monte UN SEUL hôte d'arrière-plan
//  (#egen-page-background-container) et la page ne fait que DÉCLARER ce
//  qu'elle veut y afficher, avec <PageBackground>. Ici : le fond système du
//  framework (aplat `--background` du thème — l'animation WebGL a été retirée).
//
//  Le shell monte l'hôte en `fallback="animated"` : une page sans
//  <PageBackground> a déjà ce même fond. La déclaration ci-dessous reste
//  explicite et garante même si le fallback du shell change.
//
//  Référence de module (et non JSX inline dans le rendu) : <PageBackground>
//  ré-enregistre son fond à chaque changement de `customComponent` ; une
//  référence stable évite de le redéclarer à chaque rendu de la page.
// =============================================================================

const HOME_BACKGROUND = <AnimatedHomeBackground />;

export function HomeBackground() {
  return <PageBackground customComponent={HOME_BACKGROUND} />;
}

export default HomeBackground;
