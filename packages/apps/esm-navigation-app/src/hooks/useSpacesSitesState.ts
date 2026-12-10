import { useStore } from '@egen-civitas/esm-framework';
import { getSpacesSitesStore, type SpacesSitesState } from '@egen/core-contracts';

/** Lecture seule du contexte Espace/Site publié par esm-spaces-sites-app. */
export function useSpacesSitesState(): SpacesSitesState {
  return useStore(getSpacesSitesStore());
}
