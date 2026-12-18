/**
 * Synchronise la hauteur réelle des barres du shell avec des variables CSS :
 *
 *  - TopBar  (région `page.haut`, ou à défaut `#egen-top-nav-app-container`) -> `--egen-navbar-height`
 *  - Footer  (région `page.pied`, ou à défaut `#egen-footer-app-container`) -> `--egen-footer-height`
 *
 * Pourquoi : la TopBar est une pile de N niveaux déclarés par les apps et
 * le footer une hauteur libre. Les deux conteneurs ont une hauteur automatique
 * (ils suivent leur contenu) ; la zone de scroll `#egen-scroll-region` occupe
 * exactement l'espace entre les deux et coupe le contenu net à chaque frontière.
 * Tout ce qui est positionné par rapport à la fenêtre (workspaces, action-menu,
 * panneaux latéraux...) lit ces variables : les mesurer en direct évite qu'un
 * niveau 2 ou un footer « déborde » sur le contenu.
 */
const BARS = [
  {
    // La barre vit dans la région `page.haut` (rendue après le démarrage) ; le conteneur historique sert de repli.
    find: () => document.querySelector<HTMLElement>("[data-region-id='page.haut']"),
    fallback: () => document.getElementById('egen-top-nav-app-container'),
    cssVar: '--egen-navbar-height',
  },
  {
    // Le footer vit dans la région `page.pied` (rendue après le démarrage) ; le conteneur historique sert de repli.
    find: () => document.querySelector<HTMLElement>("[data-region-id='page.pied']"),
    fallback: () => document.getElementById('egen-footer-app-container'),
    cssVar: '--egen-footer-height',
  },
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
    const fallback = 'fallback' in bar ? bar.fallback : undefined;
    const start = (container: HTMLElement) => cleanups.push(syncHeight(container, bar.cssVar));
    const found = bar.find();
    if (found) {
      start(found);
    } else if (fallback) {
      // Pas encore de région : on attend qu'elle apparaisse, et on mesure en attendant le conteneur historique.
      const legacy = fallback();
      let stopLegacy = legacy ? syncHeight(legacy, bar.cssVar) : () => {};
      const watcher = new MutationObserver(() => {
        const region = bar.find();
        if (!region) return;
        watcher.disconnect();
        stopLegacy();
        stopLegacy = () => {};
        start(region);
      });
      watcher.observe(document.body, { childList: true, subtree: true });
      watchers.push(watcher);
      cleanups.push(() => stopLegacy());
    }
  }

  return () => {
    watchers.forEach((watcher) => watcher.disconnect());
    cleanups.forEach((cleanup) => cleanup());
  };
}

/** @deprecated Conservé pour compatibilité : utiliser `setupLayoutHeightSync`. */
export const setupNavbarHeightSync = setupLayoutHeightSync;
