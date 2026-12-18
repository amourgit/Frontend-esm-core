import { useStore } from '@egen-civitas/esm-react-utils';
import { createGlobalStore, getGlobalStore } from '@egen-civitas/esm-state';
import type { TransientDateRules } from './transient/transient-time';

/** Réglages de déploiement de la racine, posés par l'app qui les configure (ici l'app de la barre). */
export interface RegionsRootOptions {
  /** Touches maintenues pour trier à la souris (défaut du moteur : `Control+AltLeft`). */
  sortChord?: string;
  /** Règles de dates des annonces (bandeaux éphémères). */
  announcements?: Partial<TransientDateRules>;
}

const NAME = 'egen-regions-root-options';
createGlobalStore<RegionsRootOptions>(NAME, {});
const store = () => getGlobalStore<RegionsRootOptions>(NAME, {});

export const setRegionsRootOptions = (options: RegionsRootOptions): void =>
  store().setState((previous) => ({ ...previous, ...options }));

export const useRegionsRootOptions = (): RegionsRootOptions => useStore(store());
