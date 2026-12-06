import { getSpacesSitesStore, setActiveSpace } from '../store/spaces-sites.store';
import { resolveActive } from './active-context';
import { type DeploymentConfig } from './deployment';
import { readRememberedSpace, rememberSpace } from './remember';
import { readSpaceFromUrl, subscribeUrl, writeSpaceToUrl, type UrlSyncOptions } from './url-sync';

// =============================================================================
//  SYNCHRONISATION DE L'ESPACE ACTIF : store ⇄ URL ⇄ mémoire du navigateur
//
//  Au démarrage : l'Espace actif est résolu (URL > courant > mémoire > défaut > premier, `resolveActive`) puis reflété dans
//  l'URL et mémorisé. Ensuite :
//    - un changement d'Espace dans le STORE (sélecteur, administration) met à jour l'URL (`replaceState`) et la mémoire ;
//    - un changement d'URL (Précédent/Suivant, navigation) met à jour le STORE, si l'Espace désigné existe.
//  Anti-boucle : chaque sens ne fait RIEN quand l'autre côté porte déjà la bonne valeur.
// =============================================================================

type SyncDeployment = Pick<DeploymentConfig, 'levels' | 'urlSync' | 'spaceParam' | 'remember' | 'tenantScoped'>;

const urlOptions = (d: SyncDeployment): UrlSyncOptions => ({ enabled: d.urlSync, param: d.spaceParam });
const memoryScope = (d: SyncDeployment, tenantId: string | null) => ({
  enabled: d.remember,
  tenantScoped: d.tenantScoped,
  tenantId,
});

/**
 * Résout l'Espace actif à PARTIR DE L'URL, DE LA MÉMOIRE ET DU DÉFAUT, le POSE dans le store et le reflète dans l'URL et la
 * mémoire. À appeler UNE fois, au démarrage, une fois les Espaces publiés dans le store.
 *
 * Le choix « courant » du store n'est volontairement pas consulté : à ce stade le store ne contient que l'Espace par défaut
 * que `initializeSpaces` y a posé, pas un choix de l'utilisateur — il masquerait la mémoire du navigateur.
 */
export function applyInitialSpace(deployment: SyncDeployment, tenantId: string | null = null): void {
  if (!deployment.levels.spaces) return;
  const state = getSpacesSitesStore().getState();
  const { spaceId } = resolveActive({
    levels: { spaces: true, sites: false },
    spaceIds: state.spaces.map((space) => space.id),
    sites: [],
    fromUrl: { space: readSpaceFromUrl(window.location, urlOptions(deployment)) },
    remembered: { space: readRememberedSpace(memoryScope(deployment, tenantId)) },
    defaults: { space: state.defaultSpaceId },
  });
  if (spaceId !== null && spaceId !== state.spaceId) setActiveSpace(spaceId);
  reflect(spaceId, deployment, tenantId);
}

function reflect(spaceId: string | null, deployment: SyncDeployment, tenantId: string | null): void {
  writeSpaceToUrl(spaceId, urlOptions(deployment));
  rememberSpace(spaceId, memoryScope(deployment, tenantId));
}

/**
 * Maintient la synchronisation après le démarrage (store → URL/mémoire, URL → store). Retourne la fonction d'arrêt.
 */
export function startSpaceSync(deployment: SyncDeployment, tenantId: string | null = null): () => void {
  if (!deployment.levels.spaces) return () => undefined;
  const store = getSpacesSitesStore();
  let lastSpace = store.getState().spaceId;

  // store → URL + mémoire
  const unsubscribeStore = store.subscribe(() => {
    const { spaceId } = store.getState();
    if (spaceId === lastSpace) return;
    lastSpace = spaceId;
    reflect(spaceId, deployment, tenantId);
  });

  // URL → store
  const unsubscribeUrl = subscribeUrl(() => {
    const fromUrl = readSpaceFromUrl(window.location, urlOptions(deployment));
    const state = store.getState();
    if (fromUrl && fromUrl !== state.spaceId && state.spaces.some((space) => space.id === fromUrl)) {
      lastSpace = fromUrl; // l'URL porte déjà la valeur : inutile de la réécrire
      setActiveSpace(fromUrl);
      rememberSpace(fromUrl, memoryScope(deployment, tenantId));
    }
  });

  return () => {
    unsubscribeStore();
    unsubscribeUrl();
  };
}
