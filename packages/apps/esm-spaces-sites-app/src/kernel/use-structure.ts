import { useMemo } from 'react';
import { useConfig } from '@egen-civitas/esm-framework';
import { type ConfigSchema } from '../config-schema';
import { readDeployment } from './deployment';
import { resolveStructure } from './structure';

/**
 * La structure du contexte (Espaces, Sites, défauts) telle que la configuration la produit, réactive : modifier la
 * configuration à chaud recalcule tout. Passe par `resolveStructure` — l'UNIQUE chemin — donc l'Espace par défaut et le
 * Site par défaut du système sont toujours présents, même quand rien n'est configuré.
 *
 * `externalSiteIds` : les sites déclarés par les apps (un site de la configuration peut en avoir un pour parent).
 */
export function useStructure(externalSiteIds?: ReadonlySet<string>) {
  const config = useConfig<ConfigSchema>();
  return useMemo(
    () => resolveStructure({ configRaw: config }, readDeployment(), { externalSiteIds }),
    [config, externalSiteIds],
  );
}
