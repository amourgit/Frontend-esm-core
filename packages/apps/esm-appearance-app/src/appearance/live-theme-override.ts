import { ThemeStylesRuntime, loadThemeFonts } from '@egen-civitas/esm-theme';
import { baseThemeDocument, flattenTokens, withDerivedThemeVars } from './local-theme';
import {
  clearStoredThemeOverride,
  readStoredThemeOverride,
  validateThemeOverride,
  writeStoredThemeOverride,
  type ThemeOverrideDocument,
  type ThemeOverrideValidation,
} from './theme-override';

// Surcharge de thème à chaud : un document JSON (même format que local-theme.json)
// persisté en localStorage, appliqué PAR-DESSUS le thème de démarrage par un second
// <style data-egen-override> — la cascade CSS laisse les tokens non fournis au thème
// de base. Id distinct de celui de local-theme.json : jamais de conflit, remplacement
// à chaud par id, effacement en réécrivant un override vide.

export const THEME_OVERRIDE_ID = 'egen-appearance-theme-user';

const toStringMap = (section: unknown): Record<string, string> => {
  const out: Record<string, string> = {};
  if (section && typeof section === 'object') {
    for (const [k, v] of Object.entries(section)) {
      if (typeof v === 'string' || typeof v === 'number') out[k] = String(v);
    }
  }
  return out;
};

/** Document → props d'override ({ light: vars+tokens sur :root, dark: vars sur .dark }). */
export function buildOverrideStyles(doc: ThemeOverrideDocument): {
  light: Record<string, string>;
  dark: Record<string, string>;
} {
  return {
    light: withDerivedThemeVars(
      { ...toStringMap(doc.light), ...flattenTokens(doc.tokens) },
      'light',
      baseThemeDocument.light as Record<string, string>,
    ),
    dark: withDerivedThemeVars(toStringMap(doc.dark), 'dark', baseThemeDocument.dark as Record<string, string>),
  };
}

let attempts = 0;

/** Applique la surcharge persistée (ou la retire si absente/invalide). Retry jusqu'au runtime prêt. */
export function applyStoredThemeOverride(): void {
  const raw = readStoredThemeOverride();
  const checked = raw ? validateThemeOverride(raw) : null;
  const styles = checked?.ok ? buildOverrideStyles(checked.document) : { light: {}, dark: {} };
  try {
    new ThemeStylesRuntime().setOverride(THEME_OVERRIDE_ID, styles);
    // Comme pour le thème de base : setOverride n'écrit que des variables, les polices
    // nommées par la surcharge doivent être téléchargées pour s'afficher réellement.
    if (checked?.ok)
      loadThemeFonts({
        light: toStringMap(checked.document.light),
        dark: toStringMap(checked.document.dark),
        tokens: checked.document.tokens,
      });
    attempts = 0;
  } catch {
    if (attempts++ < 40) setTimeout(applyStoredThemeOverride, 250);
    // au-delà : valeurs refusées par la grammaire de sécurité ou DOM absent — sans effet.
  }
}

export function hasThemeOverride(): boolean {
  const raw = readStoredThemeOverride();
  return raw !== null && validateThemeOverride(raw).ok;
}

export function getStoredThemeOverrideRaw(): string | null {
  return readStoredThemeOverride();
}

/** Valide, normalise (formats acceptés convertis), persiste et applique une surcharge JSON. */
export function applyThemeOverride(text: string): ThemeOverrideValidation {
  const checked = validateThemeOverride(text);
  if (!checked.ok) return checked;
  writeStoredThemeOverride(JSON.stringify(checked.document, null, 2));
  applyStoredThemeOverride();
  return checked;
}

/** Retire la surcharge persistée et ré-affiche le thème de base. */
export function resetThemeOverride(): void {
  clearStoredThemeOverride();
  applyStoredThemeOverride();
}

/** Télécharge un document JSON (surcharge active ou thème de base). */
export function downloadThemeJson(filename: string, raw: string): void {
  const blob = new Blob([raw], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportActiveThemeOverride(): void {
  const raw = readStoredThemeOverride();
  downloadThemeJson(
    raw && hasThemeOverride() ? 'theme-override.json' : 'theme-base.json',
    raw ?? JSON.stringify(baseThemeDocument, null, 2),
  );
}

export function exportBaseThemeDocument(): void {
  downloadThemeJson('theme-base.json', JSON.stringify(baseThemeDocument, null, 2));
}
