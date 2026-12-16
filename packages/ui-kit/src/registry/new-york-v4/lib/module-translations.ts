import { useEffect, useReducer } from 'react';
import { translateFrom } from '@egen-civitas/esm-translations';

/**
 * Libellé déclaré par un module (`routes.json` : `labelKey`, `titleKey`…), traduit dans l'espace de noms de ce module.
 * Toujours une chaîne : tant qu'i18next n'est pas prêt (ou que la clé manque), c'est le texte de repli déclaré.
 */
export function translateModule(moduleName: string, key: string | undefined, fallback: string): string {
  if (!key) return fallback;
  const translated: unknown = translateFrom(moduleName, key, fallback);
  return typeof translated === 'string' && translated !== '' ? translated : fallback;
}

const AWAIT_INTERVAL_MS = 50;
const AWAIT_ATTEMPTS = 400;

/**
 * Charge les traductions des modules (apps) dont on affiche les libellés, et provoque un nouveau rendu quand elles
 * arrivent ou que la langue change.
 *
 * Pourquoi : un libellé déclaré par une app (`routes.json` : `labelKey`, `titleKey`…) se lit dans l'espace de noms
 * de **cette** app (`translateFrom`). Or `translateFrom` ne charge rien : tant que l'app n'est pas montée, ses
 * traductions sont absentes et le texte reste celui de repli. Appeler ce hook dans tout composant ou hook qui lit
 * des déclarations d'autres modules.
 *
 * @param moduleNames Modules déclarants (doublons et valeurs vides ignorés).
 * @returns Un compteur qui change à chaque rechargement : à mettre dans les dépendances des `useMemo` de libellés.
 */
export function useModuleTranslations(moduleNames: readonly string[]): number {
  const [version, refresh] = useReducer((current: number) => current + 1, 0);
  const wanted = [...new Set(moduleNames.filter(Boolean))].sort().join('|');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let detach: (() => void) | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let attempts = 0;

    // Les rails et menus se montent avant que le shell ait créé `window.i18next` : on l'attend au lieu d'abandonner.
    const attach = () => {
      const i18n = window.i18next;
      if (!i18n?.on) {
        if (attempts++ < AWAIT_ATTEMPTS) timer = setTimeout(attach, AWAIT_INTERVAL_MS);
        return;
      }
      i18n.on('languageChanged', refresh);
      i18n.on('loaded', refresh);
      i18n.on('initialized', refresh);
      detach = () => {
        i18n.off('languageChanged', refresh);
        i18n.off('loaded', refresh);
        i18n.off('initialized', refresh);
      };
      const missing = wanted.split('|').filter((name) => name && !i18n.hasLoadedNamespace?.(name));
      if (missing.length) void Promise.resolve(i18n.loadNamespaces(missing)).then(refresh, () => undefined);
      refresh();
    };
    attach();

    return () => {
      clearTimeout(timer);
      detach?.();
    };
  }, [wanted]);

  return version;
}
