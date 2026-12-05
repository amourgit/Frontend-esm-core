import { type SiteNode, type Space } from '../store/spaces-sites.store';
import { type SiteConfig, type SpaceConfig } from './model';

type Label = (entity: { id: string; name?: string; nameKey?: string }) => string;
const plain: Label = (entity) => entity.name || entity.id;

/**
 * Les Espaces ACTIVÉS de la structure, au format du store partagé. `label` donne le nom AFFICHABLE (clé de traduction
 * résolue) : les autres apps lisent le store tel quel et ne connaissent pas nos traductions ; sans `label`, le nom retombe
 * sur l'identifiant.
 */
export function toStoreSpaces(spaces: SpaceConfig[], label: Label = plain): Space[] {
  return spaces
    .filter((space) => space.enabled)
    .map((space, index) => ({ space, index }))
    .sort((a, b) => a.space.order - b.space.order || a.index - b.index)
    .map(({ space }) => ({
      id: space.id,
      name: label(space),
      ...(space.nameKey ? { nameKey: space.nameKey } : {}),
      ...(space.subtitle ? { subtitle: space.subtitle } : {}),
    }));
}

/** Les sites ACTIVÉS de la structure, au format du registre (les champs vides sont omis ; `label` : nom affichable). */
export function toSiteNodes(sites: SiteConfig[], label: Label = plain): SiteNode[] {
  return sites
    .filter((site) => site.enabled)
    .map((site) => ({
      id: site.id,
      name: label(site),
      ...(site.nameKey ? { nameKey: site.nameKey } : {}),
      ...(site.parentId ? { parentId: site.parentId } : {}),
      ...(site.shortName ? { shortName: site.shortName } : {}),
      ...(site.category ? { category: site.category } : {}),
      ...(site.description ? { description: site.description } : {}),
      ...(site.order ? { order: site.order } : {}),
      ...(site.spaces.length > 0 && !site.spaces.includes('*') ? { spaces: site.spaces } : {}),
    }));
}
