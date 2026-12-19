/**
 * Les `props` d'un élément de région arrivent mêlées à l'état d'extension de single-spa (nom, parcelles…) : seuls les
 * réglages que le composant de fond connaît lui sont transmis, jamais le reste, qui atteindrait le DOM.
 */
export function pickProps<T extends object>(props: Record<string, unknown>, keys: readonly string[]): Partial<T> {
  const picked: Record<string, unknown> = {};
  for (const key of keys) if (props[key] !== undefined) picked[key] = props[key];
  return picked as Partial<T>;
}

/** Réglages de rendu communs à tous les fonds WebGL : mouvement, qualité, cadence, pointeur. */
export const SURFACE_KEYS = [
  'speed',
  'paused',
  'motion',
  'quality',
  'maxDpr',
  'maxFps',
  'initialTime',
  'pointerScope',
  'pointerSmoothing',
] as const;
