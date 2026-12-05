import { useEffect, useMemo } from 'react';
import { useExtensionSlotMeta } from '@egen-civitas/esm-framework';
import { type ConfigSite } from '../config-schema';
import { ancestorsOf, sitesVisibleInSpace } from '../kernel/registry';
import { toSiteNodes } from '../kernel/store-mappers';
import { useStructure } from '../kernel/use-structure';
import { useEntityLabel } from '../labels/entity-label.component';
import { setActiveSite, setSites, useSpacesSites, type SiteNode } from '../store/spaces-sites.store';
import { buildSiteTree, isValidSite, mergeSiteSources, type SiteTree } from './site-tree';

/**
 * Slot de DONNÉES : une app y déclare un site par extension (composant qui ne rend rien), dans `meta.site` :
 * `{ "id": "mon-site", "parentId": null, "name": "Mon site", "shortName": "MS", "spaces": ["*"] }`.
 * `spaces` (facultatif) : Espaces d'appartenance, `["*"]` ou absent = tous ; les enfants héritent de leur parent.
 */
export const SITES_REGISTRY_SLOT = 'sites-registry-slot';

/** Les sites déclarés par les apps : `meta.site` de chaque extension du slot ; les déclarations invalides sont ignorées. */
export function sitesFromDeclarations(declared: Record<string, unknown> | undefined): SiteNode[] {
  return Object.values(declared ?? {})
    .map((meta) => (meta as { site?: unknown } | null)?.site)
    .filter(isValidSite)
    .map(withValidSpaces);
}

/** `spaces` d'un site déclaré par une app : un tableau de chaînes, sinon ignoré (le site reste disponible partout). */
function withValidSpaces(site: SiteNode): SiteNode {
  const { spaces, ...rest } = site;
  const valid = Array.isArray(spaces) ? spaces.filter((id): id is string => typeof id === 'string' && id !== '') : [];
  return Array.isArray(spaces) && valid.length > 0 ? { ...rest, spaces: valid } : rest;
}

/** Les sites de la configuration du déploiement (les champs vides sont ignorés). */
/** Accepte des éléments partiels : le framework applique les défauts du schéma, mais les tests et les gabarits peuvent n'en fournir qu'une partie. */
export function sitesFromConfig(items: ReadonlyArray<Partial<ConfigSite> & { id: string }> | undefined): SiteNode[] {
  return (items ?? []).filter(isValidSite).map(({ parentId, shortName, category, description, order, ...site }) => ({
    ...site,
    ...(parentId ? { parentId } : {}),
    ...(shortName ? { shortName } : {}),
    ...(category ? { category } : {}),
    ...(description ? { description } : {}),
    ...(order ? { order } : {}),
  }));
}

/**
 * Le registre des sites : déclarations des apps + configuration du déploiement (la config complète/remplace, par
 * identifiant). Publie le résultat dans le store partagé pour les autres apps, et signale les anomalies corrigées.
 */
export function useSiteRegistry(): { tree: SiteTree; sites: SiteNode[] } {
  const { spaceId, siteId } = useSpacesSites();
  const declared = useExtensionSlotMeta<unknown>(SITES_REGISTRY_SLOT);
  const declaredIds = useMemo(() => new Set(sitesFromDeclarations(declared).map((site) => site.id)), [declared]);
  const { config: structure } = useStructure(declaredIds);
  const label = useEntityLabel();

  const sites = useMemo(
    () => mergeSiteSources(sitesFromDeclarations(declared), toSiteNodes(structure.sites.items, label)),
    [declared, structure.sites.items, label],
  );
  // Le registre publié contient TOUS les sites (les autres apps les lisent) ; les sélecteurs, eux, ne montrent que ceux de l'Espace actif.
  const visibleSites = useMemo(() => sitesVisibleInSpace(sites, spaceId), [sites, spaceId]);
  const tree = useMemo(() => buildSiteTree(visibleSites), [visibleSites]);

  useEffect(() => {
    tree.warnings.forEach((warning) => console.warn(`[spaces-sites] ${warning}`));
  }, [tree]);

  useEffect(() => {
    setSites(sites, structure.defaultSiteId);
  }, [sites, structure.defaultSiteId]);

  // Changer d'Espace : un site actif qui n'y est plus visible est remplacé par le Site par défaut (un site est toujours actif).
  useEffect(() => {
    if (!siteId || ancestorsOf(visibleSites, siteId).length > 0) return;
    const fallback =
      structure.defaultSiteId && visibleSites.some((site) => site.id === structure.defaultSiteId)
        ? structure.defaultSiteId
        : null;
    setActiveSite(fallback);
  }, [visibleSites, siteId, structure.defaultSiteId]);

  return { tree, sites };
}
