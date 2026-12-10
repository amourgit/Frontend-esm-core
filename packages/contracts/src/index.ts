/**
 * Contrats des stores partagés entre apps du Core.
 *
 * `getGlobalStore` fige l'état initial du PREMIER appelant : si deux apps redéclarent un store, l'ordre de chargement
 * décide de sa forme. Un store partagé est donc déclaré ici, une seule fois, et nulle part ailleurs.
 * Ce paquet ne contient aucune logique métier : les actions restent dans l'app propriétaire (seule à écrire).
 */
import { getGlobalStore } from '@egen-civitas/esm-framework';

// Contexte du fil d'Ariane — écrivain : l'app de la page affichée ; lecteur : esm-navigation-app.

export const BREADCRUMB_CONTEXT_STORE = 'egen-breadcrumb-context';

export interface BreadcrumbContextCrumb {
  key: string;
  label: string;
  imageUrl?: string;
  copyText?: string;
  copyTitle?: string;
}

export interface BreadcrumbContextState {
  pathname: string | null;
  crumbs: BreadcrumbContextCrumb[];
  entryTitle?: string | null;
}

export const EMPTY_BREADCRUMB_CONTEXT: BreadcrumbContextState = { pathname: null, crumbs: [], entryTitle: null };

export const getBreadcrumbContextStore = () =>
  getGlobalStore<BreadcrumbContextState>(BREADCRUMB_CONTEXT_STORE, EMPTY_BREADCRUMB_CONTEXT);
