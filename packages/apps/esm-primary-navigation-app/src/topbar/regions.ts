import { useEffect, useSyncExternalStore } from 'react';
import {
  browserRegionPersistence,
  createRegionSystem,
  useSession,
  type RegionSystem,
} from '@egen-civitas/esm-framework';
import { type ConfigSchema } from '../config-schema';

// La barre n'a aucun système de disposition à elle : tout vient du moteur de régions du framework.
// Ici on ne décide que du stockage et de ce que le déploiement propose. Aucun rôle : les droits relèvent d'un service
// métier, que le serveur appliquera.

/** Slot où les apps injectent leurs options. Elles arrivent MASQUÉES : on les place à l'écran. */
export const TOPBAR_SLOT = 'topbar-slot';
/** Préfixe des régions de la barre. */
export const TOPBAR_PREFIX = 'topbar.';
export const ORGANIZATION = 'default';

let system: RegionSystem | null = null;

export function getTopBarRegions(): RegionSystem {
  return (system ??= createRegionSystem({
    name: 'egen-topbar-regions',
    persistence: browserRegionPersistence('egen:topbar-regions:'),
  }));
}

/** Pour les tests. */
export function resetTopBarRegions(): void {
  system?.destroy();
  system = null;
}

export const useTopBarRegionsState = (regions: RegionSystem) =>
  useSyncExternalStore(regions.store.subscribe, regions.store.getState, regions.store.getState);

/** Branche le moteur sur la configuration et la session. */
export function useTopBarRegions(config: ConfigSchema['topbar']): RegionSystem {
  const regions = getTopBarRegions();
  const user = useSession()?.user?.uuid ?? 'anonymous';

  // Rang 10 : le déploiement surcharge ce que les apps proposent ; l'UI surcharge tout.
  useEffect(() => regions.propose('deployment', config.layout, 10), [regions, config.layout]);
  useEffect(() => {
    void regions.setContext({ organization: ORGANIZATION, user });
  }, [regions, user]);

  return regions;
}
