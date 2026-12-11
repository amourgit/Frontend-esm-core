import { type InstanceSummary, pathOf } from '@egen-civitas/esm-dimensions';

/**
 * La chaîne (racine → instance) de l'instance la PLUS PROFONDE dont l'identifiant figure comme segment du chemin d'URL.
 * La remontée (framework) est itérative et ne boucle jamais. Vide si le chemin ne désigne aucune instance.
 */
export function findInstanceChain(instances: InstanceSummary[], pathname: string): InstanceSummary[] {
  const segments = new Set(pathname.toLowerCase().split('/').filter(Boolean));
  const named = instances.filter((instance) => segments.has(instance.id.toLowerCase()));
  if (named.length === 0) return [];
  const byId = new Map(instances.map((instance) => [instance.id, instance]));
  const longest = named
    .map((instance) => pathOf(instances, instance.id))
    .reduce((best, chain) => (chain.length > best.length ? chain : best), []);
  return longest.map((id) => byId.get(id)!).reverse();
}
