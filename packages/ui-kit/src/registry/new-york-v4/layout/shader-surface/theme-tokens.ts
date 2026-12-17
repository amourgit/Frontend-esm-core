/**
 * Tokens du thème courant (contrat Tweakcn écrit par esm-theme). Les fonds n'ont AUCUNE couleur
 * propre : tout vient d'ici. Les replis sont des mots-clés CSS neutres, pour un rendu hors thème.
 */
export const THEME_TOKENS = {
  background: 'var(--background, white)',
  foreground: 'var(--foreground, black)',
  primary: 'var(--primary, gray)',
  accent: 'var(--accent, silver)',
  muted: 'var(--muted, silver)',
  mutedForeground: 'var(--muted-foreground, gray)',
  ring: 'var(--ring, gray)',
  chart1: 'var(--chart-1, gray)',
  chart2: 'var(--chart-2, gray)',
  chart3: 'var(--chart-3, gray)',
  chart4: 'var(--chart-4, gray)',
  chart5: 'var(--chart-5, gray)',
} as const;

/**
 * Présence des teintes au-dessus de `--background` : 0 = fond uni, 1 = couleurs pleines.
 * Un nombre vaut pour les deux modes.
 */
export type ThemePresence = number | { light?: number; dark?: number };

export function resolvePresence(value: ThemePresence | undefined, light: number, dark: number): [number, number] {
  const clamp = (n: number) => Math.min(1, Math.max(0, n));
  if (typeof value === 'number') return [clamp(value), clamp(value)];
  return [clamp(value?.light ?? light), clamp(value?.dark ?? dark)];
}
