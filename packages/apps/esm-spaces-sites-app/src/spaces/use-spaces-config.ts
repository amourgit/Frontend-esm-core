import { useEffect } from 'react';
import { toStoreSpaces } from '../kernel/store-mappers';
import { useStructure } from '../kernel/use-structure';
import { useEntityLabel } from '../labels/entity-label.component';
import { initializeSpaces } from '../store/spaces-sites.store';

/**
 * Publie les Espaces de la structure (l'Espace par défaut du système + ceux de la configuration) dans le store partagé.
 * Réactif : modifier la configuration à chaud met les sélecteurs à jour. Idempotent (voir `initializeSpaces`).
 */
export function useSpacesFromConfig(): void {
  const { config } = useStructure();
  const label = useEntityLabel();
  useEffect(() => {
    initializeSpaces(toStoreSpaces(config.spaces, label), config.defaultSpaceId);
  }, [config.spaces, config.defaultSpaceId, label]);
}
