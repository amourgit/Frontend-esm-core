/** Fusionne des couches d'options de la plus faible à la plus forte ; `undefined` n'écrase rien. */
export function mergeOptions<T extends object>(defaults: T, ...layers: Array<Partial<T> | undefined>): T {
  const result = { ...defaults };
  for (const layer of layers) {
    if (!layer) continue;
    for (const key of Object.keys(layer) as Array<keyof T>) {
      if (layer[key] !== undefined) result[key] = layer[key] as T[keyof T];
    }
  }
  return result;
}
