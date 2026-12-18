import type React from 'react';

// =============================================================================
//  ROOT — Page de service de l'app de la barre
//
//  La barre n'est plus rendue par cette app : elle est une région (`page.haut`) de l'arbre global, rendu par la racine
//  du shell (voir `docs/SUIVI-SHELL-REGIONS.md`). Cette page n'affiche donc rien ; elle existe pour que le bundle soit
//  chargé dès le départ (routes authentifiées), et que `startupApp` applique la configuration de déploiement et
//  enregistre le panneau d'édition des régions.
// =============================================================================

const Root: React.FC = () => null;

export default Root;
