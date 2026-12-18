import { getGlobalStore } from '@egen-civitas/esm-state';
import type { PageBackgroundProps } from './page-background.component';

/**
 * Niveau d'une déclaration. Chaque niveau est un élément ordonné de la région `page.fond` :
 * `page` recouvre `app`. Quitter un niveau fait réapparaître celui du dessous.
 */
export type PageBackgroundLevel = 'app' | 'page';

const RANK: Record<PageBackgroundLevel, number> = { app: 0, page: 1 };

export interface PageBackgroundEntry {
  owner: object;
  level: PageBackgroundLevel;
  config: PageBackgroundProps;
}

/**
 * État global (unique pour toute l'application) des fonds déclarés en code.
 *
 * Il passe par `@egen-civitas/esm-state` et non par un contexte React : chaque app micro-frontend est montée
 * dans sa propre racine React. Toutes les déclarations vivantes sont gardées (et non seulement la dernière) :
 * au sein d'un niveau, la plus récente gagne ; sa mise à jour ne change pas sa place.
 */
export interface PageBackgroundState {
  entries: PageBackgroundEntry[];
  /** Fond effectif (niveau le plus fort). */
  config: PageBackgroundProps | null;
}

export const pageBackgroundStore = getGlobalStore<PageBackgroundState>('pageBackground', {
  entries: [],
  config: null,
});

/** Déclaration effective d'un niveau, ou de tous les niveaux. */
export function selectPageBackground(state: PageBackgroundState, level?: PageBackgroundLevel) {
  let winner: PageBackgroundEntry | undefined;
  for (const entry of state.entries) {
    if (level && entry.level !== level) continue;
    if (!winner || RANK[entry.level] >= RANK[winner.level]) winner = entry;
  }
  return winner?.config ?? null;
}

function commit(entries: PageBackgroundEntry[]) {
  pageBackgroundStore.setState({ entries, config: selectPageBackground({ entries, config: null }) });
}

/** Déclare (ou met à jour, sans changer de place) le fond de `owner`. */
export function claimPageBackground(owner: object, config: PageBackgroundProps, level: PageBackgroundLevel = 'page') {
  const { entries } = pageBackgroundStore.getState();
  const entry = { owner, level, config };
  commit(
    entries.some((e) => e.owner === owner) ? entries.map((e) => (e.owner === owner ? entry : e)) : [...entries, entry],
  );
}

/** Retire la seule déclaration de `owner` : celle qu'elle recouvrait réapparaît. */
export function releasePageBackground(owner: object) {
  const { entries } = pageBackgroundStore.getState();
  if (entries.some((e) => e.owner === owner)) commit(entries.filter((e) => e.owner !== owner));
}

const MANUAL = {};

/** Déclaration sans composant (niveau page) ; `null` la retire. Préférer `<PageBackground>`. */
export function setGlobalPageBackground(config: PageBackgroundProps | null) {
  if (config) claimPageBackground(MANUAL, config);
  else releasePageBackground(MANUAL);
}
