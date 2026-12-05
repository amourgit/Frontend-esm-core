import { type SiteNode } from '../store/spaces-sites.store';
import { WILDCARD } from './model';

// =============================================================================
//  LIEN ESPACE ↔ SITE — fonctions PURES (docs/architecture-espace-site/04 §3.2 et 14)
//
//  Un site déclare les Espaces auxquels il appartient (`spaces`) :
//    - absent, vide ou `['*']` : tous les Espaces ;
//    - `['a', 'b']`            : ces Espaces seulement.
//  Un site ENFANT hérite de la visibilité de son parent : il n'est jamais visible dans un Espace où son parent ne l'est pas.
// =============================================================================

const belongsTo = (site: SiteNode, spaceId: string): boolean =>
  !site.spaces || site.spaces.length === 0 || site.spaces.includes(WILDCARD) || site.spaces.includes(spaceId);

/**
 * Les sites visibles dans un Espace. `spaceId` nul (système éteint ou niveau « espaces » absent) : tous les sites.
 * L'ordre d'entrée est conservé. Tolère les cycles et les parents inconnus (un parent inconnu ne masque pas l'enfant :
 * il peut être déclaré par une app absente, l'arbre le rattachera à la racine).
 */
export function sitesVisibleInSpace(sites: SiteNode[], spaceId: string | null): SiteNode[] {
  if (!spaceId) return sites;
  const byId = new Map(sites.map((site) => [site.id, site]));
  const memo = new Map<string, boolean>();

  const visible = (site: SiteNode, trail: Set<string>): boolean => {
    const known = memo.get(site.id);
    if (known !== undefined) return known;
    if (trail.has(site.id)) return belongsTo(site, spaceId); // cycle : on ne remonte plus
    const own = belongsTo(site, spaceId);
    let result = own;
    const parent = site.parentId ? byId.get(site.parentId) : undefined;
    if (own && parent) result = visible(parent, new Set(trail).add(site.id));
    memo.set(site.id, result);
    return result;
  };

  return sites.filter((site) => visible(site, new Set()));
}

/**
 * La chaîne d'ancêtres d'un site, du plus proche au plus lointain, site inclus : `['site-1-1', 'site-1']`.
 * Site inconnu ou absent : `[]`. Tolère les cycles (la remontée s'arrête à la première répétition).
 */
export function ancestorsOf(sites: SiteNode[], siteId: string | null): string[] {
  if (!siteId) return [];
  const byId = new Map(sites.map((site) => [site.id, site]));
  if (!byId.has(siteId)) return [];
  const chain: string[] = [];
  const seen = new Set<string>();
  let current: string | null | undefined = siteId;
  while (current && byId.has(current) && !seen.has(current)) {
    chain.push(current);
    seen.add(current);
    current = byId.get(current)?.parentId;
  }
  return chain;
}
