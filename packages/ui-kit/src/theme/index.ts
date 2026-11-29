/**
 * Thème du UI Kit — façade fine sur `@egen-civitas/esm-theme` (package
 * framework publié). AUCUNE valeur de thème n'est codée en dur dans ce
 * package : le contenu complet des thèmes (clair, sombre, toutes les
 * variables du contrat Tweakcn) provient du runtime du framework, qui
 * applique les variables CSS sur `:root` / `.dark` de façon dynamique.
 *
 * Consommateurs :
 *  - apps internes du core : le shell a déjà appelé `setupTheme()` — ne pas
 *    rappeler ici (singleton), utiliser `getThemeMode()`/`toggleThemeMode()` ;
 *  - applications externes (Storybook…) : appeler `setupUiKitTheme()` une
 *    fois au démarrage. Si l'app est servie à la même origine que le Core,
 *    `GET /api/theme` renvoie le thème résolu de la session (tenant,
 *    utilisateur, surcharges) — exactement le thème courant. Sinon, le thème
 *    de repli embarqué dans esm-theme s'applique en attendant.
 */
import { setupTheme, type SetupThemeOptions } from '@egen-civitas/esm-theme';

export {
  ThemeStylesRuntime,
  themeKeyToVariable,
  defaultThemeStyles,
  themeStylesToCss,
  getTheme,
  getThemeMode,
  setThemeMode,
  toggleThemeMode,
  reloadTheme,
} from '@egen-civitas/esm-theme';
export type {
  ThemeStyles,
  ThemeMode,
  ThemeStyleProps,
  ThemeStylesRuntimeOptions,
  ThemeRuntimeEvent,
  PartialThemeStyles,
  SetupThemeOptions,
  ResolvedTheme,
} from '@egen-civitas/esm-theme';

export interface SetupUiKitThemeOptions extends SetupThemeOptions {
  /** Identifiant d'application transmis au backend (`?app=`). Défaut : `egen-ui-kit`. */
  app?: string;
}

/**
 * Initialise le thème pour une application externe qui consomme @egen/ui-kit.
 * Ne lève jamais : le thème de repli d'esm-theme reste appliqué en cas
 * d'échec réseau ou de réponse invalide.
 */
export const setupUiKitTheme = (options: SetupUiKitThemeOptions = {}) => setupTheme({ app: 'egen-ui-kit', ...options });
