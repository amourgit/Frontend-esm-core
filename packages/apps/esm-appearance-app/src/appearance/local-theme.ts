import { ThemeStylesRuntime, buildShadowMap, defaultThemeStyles, loadThemeFonts } from '@egen-civitas/esm-theme';
import theme from './local-theme.json';

// Thème de démarrage par défaut (document déposé dans local-theme.json).
// La surcharge du modal (localStorage) vient ensuite se superposer par-dessus,
// sans jamais le modifier : les deux coexistent en cascade CSS.
//
// Retrait du multitenancy (ADR-21 du framework) : le champ `meta.tenantId` a été supprimé de local-theme.json, le format du
// document de jetons de `@egen-civitas/esm-theme` ne le porte plus (une instance EGEN est dédiée à une organisation).
export const baseThemeDocument = theme;
export const themeDocument = theme;

// Prévisualisation locale d'un thème (document new-theme.json déposé ici tel quel).
// Le service de thèmes backend n'est pas encore branché : les variables sont injectées en
// surcouche (`:root` pour light + tokens, `.dark` pour dark) jusqu'à ce que `GET /api/theme`
// serve ce thème. À retirer quand le backend le prend en charge.
//
// Instance dédiée et NON le singleton `getTheme()` : le partage MF d'esm-theme est asynchrone
// (`eager: false`) et n'est pas garanti prêt à l'évaluation de ce module. `setOverride` ne fait
// qu'écrire un <style data-egen-override> dans <head> — il n'a pas besoin du runtime du shell.

const kebab = (s: string) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

// tokens.<groupe>.<chemin> → --<groupe>-<chemin> (kebab-case), convention du document.
export function flattenTokens(node: unknown, prefix = '', out: Record<string, string> = {}): Record<string, string> {
  if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) {
      const path = prefix ? `${prefix}-${kebab(k)}` : kebab(k);
      if (v && typeof v === 'object') flattenTokens(v, path, out);
      else out[path] = typeof v === 'boolean' ? (v ? '1' : '0') : String(v);
    }
  }
  return out;
}

// L'id de surcharge suit le nom déclaré dans le document (`meta.name`), sans nom en dur :
// n'importe quel thème déposé dans local-theme.json est prévisualisé tel quel.
const overrideId = theme.meta?.name ?? 'local-theme';

// Tokens indépendants du mode : posés sur :root, ils valent aussi en .dark.
const rootTokens = flattenTokens(theme.tokens);

// Le partage MF d'esm-theme est asynchrone (`eager: false`) : à l'évaluation de ce module,
// `ThemeStylesRuntime` peut ne pas encore être résolu. On retente jusqu'à ce que le share
// soit prêt — `setOverride` est idempotent (même id = remplacement), rejouer est sans risque.
// Les ombres `--shadow-*` sont des valeurs DÉRIVÉES des paramètres bruts
// `shadow-color/opacity/blur/spread/offset-*` (buildShadowMap du contrat de
// thème). setOverride écrit les propriétés telles quelles : sans injection,
// la surcharge n'émet que les paramètres bruts et l'échelle garde les valeurs
// du thème de base. On recalcule donc les 8 tailles dérivées pour chaque mode,
// exactement comme le fait themeStylesToVariables côté apply().
//
// `baseProps` = propriétés du thème sous-jacent (doc local pour la surcharge
// utilisateur) : les paramètres absents de la surcharge héritent de la base,
// jamais des défauts internes — sinon une surcharge partielle écraserait
// l'échelle d'ombres du thème avec des valeurs par défaut.
const SHADOW_PARAM_KEYS = [
  'shadow-color',
  'shadow-opacity',
  'shadow-blur',
  'shadow-spread',
  'shadow-offset-x',
  'shadow-offset-y',
] as const;

const shadowParamsOf = (props: Record<string, string>): Record<string, string> =>
  Object.fromEntries(SHADOW_PARAM_KEYS.filter((k) => props[k] !== undefined).map((k) => [k, props[k]]));

export function withDerivedThemeVars(
  props: Record<string, string>,
  mode: 'light' | 'dark',
  baseProps: Record<string, string> = {},
): Record<string, string> {
  const merged = {
    ...defaultThemeStyles[mode],
    ...shadowParamsOf(baseProps),
    ...shadowParamsOf(props),
  };
  return { ...props, ...buildShadowMap(merged) };
}

let attempts = 0;

export function applyLocalTheme(): void {
  try {
    new ThemeStylesRuntime().setOverride(overrideId, {
      light: withDerivedThemeVars({ ...theme.light, ...rootTokens }, 'light'),
      dark: withDerivedThemeVars(theme.dark, 'dark'),
    });
    // setOverride n'écrit que des variables : les polices nommées par le thème
    // (ex. font-sans: 'Architects Daughter') doivent être téléchargées ici,
    // sinon le navigateur retombe sur la famille générique de la pile.
    loadThemeFonts({ light: theme.light, dark: theme.dark, tokens: theme.tokens });
  } catch {
    if (attempts++ < 40) setTimeout(applyLocalTheme, 250);
    // au-delà : valeurs refusées par la grammaire de sécurité ou DOM absent — sans effet.
  }
}
