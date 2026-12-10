import { applyBaseTheme } from './base-theme';
import { applyStoredThemeOverride } from './override-live';

/**
 * Applique les couches de thème propres à EGEN au démarrage :
 * le thème de base (base-theme.json) puis la surcharge utilisateur
 * persistée en localStorage. Chacune écrit ses variables dans un
 * <style data-egen-override> — sans rapport avec le singleton esm-theme,
 * et l'ordre cascade base → surcharge est garanti par ThemeStylesRuntime
 * (la base #egen-theme est toujours insérée avant les overrides).
 *
 * Le shell l'exécute via l'import d'effets de bord `@egen-civitas/ui-kit/setup`,
 * en parallèle de `setupTheme()` : le thème est donc complet sur TOUTES
 * les routes, y compris les pages publiques (login, logout…) où l'app
 * appearance — qui ne fait plus que personnaliser — n'est pas montée.
 */
export function applyBootTheme(): void {
  applyBaseTheme();
  applyStoredThemeOverride();
}
