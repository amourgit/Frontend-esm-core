import { themeColorToHex } from '../page-background/theme-palette';

export type Rgb = [number, number, number];

const VAR = /^var\(\s*(--[\w-]+)\s*(?:,\s*(.+))?\)$/;

/**
 * Résout une couleur CSS (hex, rgb, hsl, oklch, nom, `var(--token, repli)`) en RGB 0-1.
 * Les variables sont lues sur `element` : un thème local à un sous-arbre est respecté.
 */
export function resolveShaderColor(input: string, element?: Element | null, depth = 0): Rgb {
  const value = input.trim();
  const match = VAR.exec(value);
  if (match && depth < 5) {
    const [, name, fallback] = match;
    const computed = element ? getComputedStyle(element).getPropertyValue(name).trim() : '';
    const next = computed || fallback;
    return next ? resolveShaderColor(next, element, depth + 1) : [0.5, 0.5, 0.5];
  }
  const hex = themeColorToHex(value);
  if (!hex) return [0.5, 0.5, 0.5];
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
