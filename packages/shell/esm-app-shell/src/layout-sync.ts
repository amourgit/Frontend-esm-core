/**
 * Synchronise la hauteur réelle des barres du shell avec des variables CSS :
 *
 *  - TopBar  (région `page.haut`) -> `--egen-navbar-height`
 *  - Bas     (région `page.bas`, qui contient `page.pied`) -> `--egen-footer-height`
 *
 * Pourquoi : la TopBar est une pile de N niveaux déclarés par les apps et
 * le bas une hauteur libre. Les deux régions ont une hauteur automatique
 * (elles suivent leur contenu) ; `page.principal` occupe exactement l'espace
 * entre les deux et coupe le contenu net à chaque frontière.
 * Tout ce qui est positionné par rapport à la fenêtre (workspaces, action-menu,
 * panneaux latéraux...) lit ces variables : les mesurer en direct évite qu'un
 * niveau 2 ou un footer « déborde » sur le contenu.
 */
const BARS = [
  { region: 'page.haut', cssVar: '--egen-navbar-height' },
  { region: 'page.bas', cssVar: '--egen-footer-height' },
] as const;

/** Observe la taille d'un nœud et écrit sa hauteur dans une variable CSS (sans jamais la retirer : voir `watchRegion`). */
function syncHeight(container: HTMLElement, cssVar: string): () => void {
  const root = document.documentElement;
  let last = -1;
  let pending = -1;
  let raf = 0;

  // L'écriture DOM est différée à la frame suivante : écrire une variable CSS
  // dans le callback ResizeObserver peut déclencher une nouvelle notification
  // dans la même frame (« ResizeObserver loop completed with undelivered
  // notifications »).
  const flush = () => {
    raf = 0;
    if (pending !== last) {
      last = pending;
      root.style.setProperty(cssVar, `${pending}px`);
    }
  };

  const apply = () => {
    // display:none (routes publiques) -> 0 ; sinon hauteur mesurée.
    pending = Math.round(container.getBoundingClientRect().height);
    if (!raf) raf = requestAnimationFrame(flush);
  };

  const observer = new ResizeObserver(apply);
  observer.observe(container);
  apply();

  return () => {
    observer.disconnect();
    if (raf) cancelAnimationFrame(raf);
  };
}

/**
 * Mesure la région `regionId` TANT QU'ELLE EXISTE : l'arbre de régions peut remonter son nœud (région déplacée sous un
 * autre parent, réorganisation par l'utilisateur) ; on suit alors le nouveau nœud au lieu de rester sur un nœud détaché.
 */
function watchRegion(regionId: string, cssVar: string): () => void {
  let current: HTMLElement | null = null;
  let stopSync = () => {};
  const find = () => {
    if (current?.isConnected) return;
    const region = document.querySelector<HTMLElement>(`[data-region-id='${regionId}']`);
    if (region === current) return;
    stopSync();
    current = region;
    // Région retirée de l'arbre (règle de route, ex. page de login) : plus de place réservée.
    if (!region) document.documentElement.style.setProperty(cssVar, '0px');
    stopSync = region ? syncHeight(region, cssVar) : () => {};
  };
  find();
  const watcher = new MutationObserver(find);
  watcher.observe(document.body, { childList: true, subtree: true });
  return () => {
    watcher.disconnect();
    stopSync();
    document.documentElement.style.removeProperty(cssVar);
  };
}

export function setupLayoutHeightSync(): () => void {
  if (typeof ResizeObserver === 'undefined') {
    return () => {};
  }
  const cleanups = BARS.map((bar) => watchRegion(bar.region, bar.cssVar));
  return () => cleanups.forEach((cleanup) => cleanup());
}

/** @deprecated Conservé pour compatibilité : utiliser `setupLayoutHeightSync`. */
export const setupNavbarHeightSync = setupLayoutHeightSync;
