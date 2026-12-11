import { type DimensionContext, type InstanceSummary, isReachable, pathOf } from '@egen-civitas/esm-dimensions';

export interface SelectorLevel {
  /** Instance dont ce niveau propose les enfants ; absente au premier niveau. */
  parent?: InstanceSummary;
  options: InstanceSummary[];
  value: string;
}

/** Les listes à afficher pour un template : une seule s'il est plat, une par niveau de la branche active s'il est arborescent. */
export function selectorLevels(context: DimensionContext, templateId: string): SelectorLevel[] {
  const options = context.instances.filter((i) => i.templateId === templateId && isReachable(context, i));
  if (options.length === 0) return [];
  const ids = new Set(options.map((i) => i.id));
  const path = pathOf(context.instances, context.selection[templateId])
    .filter((id) => ids.has(id))
    .reverse();
  const levels: SelectorLevel[] = [
    { options: options.filter((i) => !ids.has(i.parentId ?? '')), value: path[0] ?? '' },
  ];
  path.forEach((id, depth) => {
    const children = options.filter((i) => i.parentId === id);
    if (children.length === 0) return;
    const parent = options.find((i) => i.id === id)!;
    levels.push({ parent, options: [parent, ...children], value: path[depth + 1] ?? id });
  });
  return levels;
}

/** L'identifiant désigné par une adresse qui suit le modèle `…/{instanceId}/…`. */
export function instanceFromPath(route: string, pathname: string): string | null {
  const marker = route.indexOf('{instanceId}');
  if (marker < 0) return null;
  const prefix = route.slice(0, marker).replace(/^[a-z]+:\/\/[^/]+/i, '');
  if (!pathname.startsWith(prefix)) return null;
  // La suite de l'adresse peut différer (onglets d'une même page) : seul le préfixe désigne l'instance.
  const value = pathname.slice(prefix.length).split('/')[0];
  return value ? decodeURIComponent(value) : null;
}
