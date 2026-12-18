/**
 * Synchronise la hauteur réelle des barres du shell avec des variables CSS :
 *
 *  - TopBar  (région `page.haut`) -> `--egen-navbar-height`
 *  - Footer  (région `page.pied`) -> `--egen-footer-height`
 *
 * Pourquoi : la TopBar est une pile de N niveaux déclarés par les apps et
 * le footer une hauteur libre. Les deux régions ont une hauteur automatique
 * (elles suivent leur contenu) ; `page.principal` occupe exactement l'espace
 * entre les deux et coupe le contenu net à chaque frontière.
 * Tout ce qui est positionné par rapport à la fenêtre (workspaces, action-menu,
 * panneaux latéraux...) lit ces variables : les mesurer en direct évite qu'un
 * niveau 2 ou un footer « déborde » sur le contenu.
 */
const BARS = [
  { region: 'page.haut', cssVar: '--egen-navbar-height' },
  { region: 'page.pied', cssVar: '--egen-footer-height' },
] as const;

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
    root.style.removeProperty(cssVar);
  };
}

export function setupLayoutHeightSync(): () => void {
  if (typeof ResizeObserver === 'undefined') {
    return () => {};
  }

  const cleanups: Array<() => void> = [];
  const watchers: MutationObserver[] = [];

  for (const bar of BARS) {
    const start = (container: HTMLElement) => cleanups.push(syncHeight(container, bar.cssVar));
    const found = document.querySelector<HTMLElement>(`[data-region-id='${bar.region}']`);
    if (found) {
      start(found);
      continue;
    }
    // La région est rendue de façon asynchrone (fournisseur + compositions des apps) : on attend qu'elle apparaisse.
    const watcher = new MutationObserver(() => {
      const region = document.querySelector<HTMLElement>(`[data-region-id='${bar.region}']`);
      if (!region) return;
      watcher.disconnect();
      start(region);
    });
    watcher.observe(document.body, { childList: true, subtree: true });
    watchers.push(watcher);
  }

  return () => {
    watchers.forEach((watcher) => watcher.disconnect());
    cleanups.forEach((cleanup) => cleanup());
  };
}

/** @deprecated Conservé pour compatibilité : utiliser `setupLayoutHeightSync`. */
export const setupNavbarHeightSync = setupLayoutHeightSync;
