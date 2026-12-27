const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Fusion profonde : la surcharge gagne, ce qu'elle ne dit pas est hérité. */
export function mergeSettings<T extends object>(base: T, override?: T): T {
  if (!override) return base;
  const result: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [key, value] of Object.entries(override)) {
    if (value === undefined) continue;
    const current = result[key];
    result[key] = isObject(current) && isObject(value) ? mergeSettings(current, value) : value;
  }
  return result as T;
}
