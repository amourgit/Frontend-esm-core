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

// Applications externes (embarquées) publiées par le déploiement — écrivain : le Shell au démarrage ; lecteurs : toute app.

export const EXTERNAL_APPS_STORE = 'egen-external-apps';

/** Informations publiques d'une application externe (jamais sa configuration ni ses droits). */
export interface ExternalAppInfo {
  /** Nom de paquet déclaré par l'app (identifiant stable, égal à `meta.embed.app` de ses entrées de navigation). */
  name: string;
  title: string;
  version: string;
  /** Route de sa page dans le Core, relative à la base du SPA. */
  route: string;
  description?: string;
  publisher?: string;
  technology?: string;
  /** Nom d'icône (`placement.icon`). */
  icon?: string;
  /** `true` si l'app déclare une entrée de TopBar : sa visibilité suit alors celle de cette entrée (droits, drapeaux). */
  hasNavEntry: boolean;
}

export interface ExternalAppsState {
  status: 'loading' | 'ready' | 'error';
  apps: ExternalAppInfo[];
}

export const INITIAL_EXTERNAL_APPS: ExternalAppsState = { status: 'loading', apps: [] };

export const getExternalAppsStore = () => getGlobalStore<ExternalAppsState>(EXTERNAL_APPS_STORE, INITIAL_EXTERNAL_APPS);
