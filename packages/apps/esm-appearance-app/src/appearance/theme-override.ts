// Surcharge de thème à chaud : document JSON (même format que local-theme.json)
// persisté en localStorage, fusionné par-dessus le thème de base à chaque application.
// Fonctions pures — aucune dépendance au runtime ni au DOM (testables en Node).

export const THEME_OVERRIDE_STORAGE_KEY = 'egen:appearance-theme-override';

export interface ThemeOverrideDocument {
  meta?: Record<string, unknown>;
  light?: Record<string, unknown>;
  dark?: Record<string, unknown>;
  tokens?: Record<string, unknown>;
  [key: string]: unknown;
}

export type ThemeOverrideValidation = { ok: true; document: ThemeOverrideDocument } | { ok: false; error: string };

const isPlainObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

const toVarMap = (node: unknown): Record<string, string> => {
  const out: Record<string, string> = {};
  if (isPlainObject(node)) {
    for (const [k, v] of Object.entries(node)) {
      if (typeof v === 'string' || typeof v === 'number') out[k] = String(v);
    }
  }
  return out;
};

/** Déclarations `--x: v` d'un bloc css → clés `x` (format light/dark du document). */
const cssDeclsToVars = (node: unknown): Record<string, string> => {
  const out: Record<string, string> = {};
  if (isPlainObject(node)) {
    for (const [k, v] of Object.entries(node)) {
      if (k.startsWith('--') && (typeof v === 'string' || typeof v === 'number')) out[k.slice(2)] = String(v);
    }
  }
  return out;
};

/**
 * Item registry shadcn (`{ name, cssVars: { theme, light, dark }, css }`) →
 * document EGEN `{ meta, light, dark }`. `null` si ce n'est pas ce format ou
 * s'il ne contient aucune variable.
 *
 * - `cssVars.theme` (variables partagées) fusionné dans `light` → `:root`,
 *   donc actif dans les deux modes ;
 * - `cssVars.light` / `cssVars.dark` → sections `light` / `dark` ;
 * - le bloc `css` n'est exploité que pour ses déclarations `--*` : `:root`
 *   rejoint `light`, `.dark` rejoint `dark` ; les autres sélecteurs
 *   (`body`, …) et métadonnées (`$schema`, `type`, `dependencies`…) sont ignorés.
 */
function normalizeRegistryTheme(parsed: Record<string, unknown>): ThemeOverrideDocument | null {
  const cssVars = parsed.cssVars;
  if (!isPlainObject(cssVars)) return null;

  const light = { ...toVarMap(cssVars.theme), ...toVarMap(cssVars.light) };
  const dark = toVarMap(cssVars.dark);

  const css = isPlainObject(parsed.css) ? parsed.css : {};
  const layer = isPlainObject(css['@layer base']) ? css['@layer base'] : css;
  for (const [selector, decls] of Object.entries(layer)) {
    const vars = cssDeclsToVars(decls);
    if (selector === ':root' || selector === 'root') Object.assign(light, vars);
    else if (selector === '.dark' || selector === 'dark') Object.assign(dark, vars);
  }

  if (Object.keys(light).length + Object.keys(dark).length === 0) return null;

  return {
    meta: { name: typeof parsed.name === 'string' ? parsed.name : 'registry-theme' },
    light,
    dark,
  };
}

/** Fusion récursive : `override` gagne, les objets sont fusionnés, le reste remplacé. */
export function mergeThemeDocuments(
  base: ThemeOverrideDocument,
  override: ThemeOverrideDocument,
): ThemeOverrideDocument {
  const out: ThemeOverrideDocument = { ...base };
  for (const [key, value] of Object.entries(override)) {
    if (key === 'meta') continue; // le nom/le format restent ceux du thème de base
    const baseValue = out[key];
    out[key] =
      isPlainObject(baseValue) && isPlainObject(value)
        ? mergeThemeDocuments(baseValue as ThemeOverrideDocument, value as ThemeOverrideDocument)
        : value;
  }
  return out;
}

/**
 * Valide un texte JSON de surcharge. Doit être un objet déclarant au moins une
 * section (`light`, `dark` ou `tokens`) — les tokens manquants retombent sur le
 * thème de base (fusion), pas d'erreur.
 */
export function validateThemeOverride(text: string): ThemeOverrideValidation {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: 'JSON invalide : le contenu n’est pas analysable.' };
  }
  if (!isPlainObject(parsed)) {
    return { ok: false, error: 'Le document doit être un objet JSON ({ "light": …, "dark": … }).' };
  }
  // Accepte aussi les items registry shadcn (`cssVars` + `css`) en les convertissant.
  const candidate = normalizeRegistryTheme(parsed) ?? (parsed as ThemeOverrideDocument);
  const sections = (['light', 'dark', 'tokens'] as const).filter((k) => isPlainObject(candidate[k]));
  if (sections.length === 0) {
    return { ok: false, error: 'Aucune section reconnue : il faut au moins "light", "dark" ou "tokens" (objets).' };
  }
  for (const key of ['light', 'dark'] as const) {
    const section = candidate[key];
    if (section !== undefined && !isPlainObject(section)) {
      return { ok: false, error: `"${key}" doit être un objet de variables.` };
    }
    if (isPlainObject(section)) {
      for (const [varKey, value] of Object.entries(section)) {
        if (typeof value !== 'string' && typeof value !== 'number') {
          return { ok: false, error: `"${key}.${varKey}" doit être une chaîne ou un nombre.` };
        }
      }
    }
  }
  return { ok: true, document: candidate };
}

/** Lit la surcharge persistée ; `null` si absente ou illisible. */
export function readStoredThemeOverride(): string | null {
  try {
    return window.localStorage.getItem(THEME_OVERRIDE_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function writeStoredThemeOverride(raw: string): void {
  try {
    window.localStorage.setItem(THEME_OVERRIDE_STORAGE_KEY, raw);
  } catch {
    // Quota ou mode privé : la surcharge reste appliquée pour la session.
  }
}

export function clearStoredThemeOverride(): void {
  try {
    window.localStorage.removeItem(THEME_OVERRIDE_STORAGE_KEY);
  } catch {
    // ignore
  }
}
