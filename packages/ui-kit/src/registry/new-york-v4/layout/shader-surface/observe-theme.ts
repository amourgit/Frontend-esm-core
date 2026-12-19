/**
 * Appelle `onChange` quand le thème qui s'applique à `host` change : classe, style ou attribut de thème sur
 * l'élément ou l'un de ses ancêtres (un sous-arbre peut porter son propre thème), feuilles de style injectées,
 * réglage clair/sombre du système. Renvoie la fonction qui arrête l'observation.
 */
export function observeTheme(host: Element, onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  for (let node: Element | null = host; node; node = node.parentElement) {
    observer.observe(node, { attributes: true, attributeFilter: ['class', 'style', 'data-theme', 'data-mode'] });
  }
  observer.observe(document.head, { childList: true, characterData: true, subtree: true });
  const scheme = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null;
  scheme?.addEventListener?.('change', onChange);
  return () => {
    observer.disconnect();
    scheme?.removeEventListener?.('change', onChange);
  };
}
