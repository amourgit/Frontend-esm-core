import './tailwind.tw.css';
import React from 'react';
import ComponentShowcasePage from './ui-kit/component-showcase.page';

// =============================================================================
//  ROOT — Composant racine de l'app UI Kit
//
//  Page unique : la vitrine des composants réutilisables (ex home/showcase de
//  esm-home-app, déplacée ici). Rendue dans l'espace authentifié — la TopBar de
//  @egen-civitas/esm-primary-navigation-app s'affiche au-dessus comme pour
//  toute autre route du tenant (route 'ui-kit', voir routes.json).
// =============================================================================

const Root: React.FC = () => <ComponentShowcasePage />;

export default Root;
