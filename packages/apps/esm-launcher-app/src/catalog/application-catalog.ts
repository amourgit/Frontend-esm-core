import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  isNavEntryMeta,
  isSafeToolWindowIconUrl,
  type NavEntryMeta,
  TOPBAR_NAV_SLOT,
  useAssignedExtensions,
  useConfig,
  useExtensionSlotMeta,
  useStore,
} from '@egen-civitas/esm-framework';
import { type ExternalAppInfo, getExternalAppsStore } from '@egen/core-contracts';
import { type ConfigSchema } from '../config-schema';

// =============================================================================
//  CATALOGUE DES APPLICATIONS — une seule liste, sans rien déclarer deux fois :
//   - apps internes : leurs entrées `topbar-nav-slot` (déjà filtrées par le framework : droits, dimensions, drapeaux),
//     une application par section ;
//   - apps externes : store partagé rempli par le Shell (`getExternalAppsStore`) + leurs entrées de TopBar ;
//   - tuiles `app-menu-slot` qui indiquent `meta.route` ou `meta.url` ;
//   - liens `externalRefLinks` de la configuration.
// =============================================================================

export interface Application {
  id: string;
  name: string;
  description?: string;
  /** Page du Core, relative à la base du SPA. */
  route?: string;
  /** Adresse hors du Core (ouverte dans un nouvel onglet). */
  url?: string;
  /** Nom d'icône (liste blanche du workbench). */
  icon?: string;
  iconUrl?: string;
  source: 'internal' | 'external' | 'link';
}

type NavMeta = NavEntryMeta & { embed?: { app?: string }; iconUrl?: unknown; sectionRoute?: string };
type Translate = (key: string, defaultValue: string) => string;

interface CatalogSources {
  navMetas: unknown[];
  tiles: Array<{ name: string; meta: Record<string, unknown> }>;
  externalApps: ExternalAppInfo[];
  links: ConfigSchema['externalRefLinks'];
  hidden?: string[];
  t: Translate;
}

const text = (value: unknown) => (typeof value === 'string' && value.trim() ? value : undefined);
const trimSlashes = (route: string) => route.replace(/^\/+|\/+$/g, '');
const safeImage = (value: unknown) => {
  const url = text(value);
  return url && isSafeToolWindowIconUrl(url) ? url : undefined;
};

export function buildApplicationCatalog({ navMetas, tiles, externalApps, links, hidden = [], t }: CatalogSources) {
  const label = (key: string | undefined, value: string | undefined) => (key ? t(key, value ?? key) : value);
  const groups = new Map<string, NavMeta[]>();
  for (const meta of navMetas) {
    if (!isNavEntryMeta(meta)) continue;
    const entry = meta as NavMeta;
    const key = entry.embed?.app ? `external:${entry.embed.app}` : `section:${entry.section}`;
    groups.set(key, [...(groups.get(key) ?? []), entry]);
  }

  const applications: Application[] = [];
  const external = new Map(externalApps.map((app) => [app.name, app]));

  for (const [id, entries] of groups) {
    const [first] = entries;
    const info = first.embed?.app ? external.get(first.embed.app) : undefined;
    const single = entries.length === 1;
    const sectionName = label(first.sectionLabelKey, first.sectionLabel);
    const entryName = label(first.labelKey, first.label) as string;
    const summary = single
      ? label(first.descriptionKey, first.description)
      : entries
          .slice(0, 3)
          .map((entry) => label(entry.labelKey, entry.label))
          .join(', ');
    const name = info?.title ?? (single ? entryName : (sectionName ?? entryName));
    applications.push({
      id,
      name,
      // L'entrée générée d'une app embarquée répète son titre en description : sans intérêt ici.
      description: info?.description ?? (summary === name ? undefined : summary),
      route: trimSlashes(info?.route ?? first.sectionRoute ?? first.route),
      icon: info?.icon ?? first.icon,
      iconUrl: safeImage(first.iconUrl),
      source: first.embed?.app ? 'external' : 'internal',
    });
  }

  // App externe sans entrée de TopBar : sa page existe quand même. Avec une entrée non visible, on la respecte.
  for (const app of externalApps) {
    if (app.hasNavEntry || groups.has(`external:${app.name}`)) continue;
    applications.push({
      id: `external:${app.name}`,
      name: app.title,
      description: app.description,
      route: trimSlashes(app.route),
      icon: app.icon,
      source: 'external',
    });
  }

  for (const { name, meta } of tiles) {
    const route = text(meta.route) && trimSlashes(meta.route as string);
    const url = text(meta.url);
    if ((!route && !url) || applications.some((app) => route && app.route === route)) continue;
    applications.push({
      id: `tile:${name}`,
      name: label(text(meta.titleKey), text(meta.title)) ?? name,
      description: text(meta.description),
      route: route || undefined,
      url: route ? undefined : url,
      icon: text(meta.icon),
      iconUrl: safeImage(meta.logoUrl) ?? safeImage(meta.iconUrl),
      source: route ? 'internal' : 'external',
    });
  }

  for (const link of links) {
    applications.push({
      id: `link:${link.redirect}`,
      name: t(link.title, link.title),
      url: link.redirect,
      source: 'link',
    });
  }

  return applications
    .filter((app) => !hidden.includes(app.id))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
}

export function useApplicationCatalog() {
  const { t } = useTranslation();
  const config = useConfig<ConfigSchema>();
  const navMeta = useExtensionSlotMeta<unknown>(TOPBAR_NAV_SLOT);
  const tiles = useAssignedExtensions('app-menu-slot');
  const external = useStore(getExternalAppsStore());

  const applications = useMemo(
    () =>
      buildApplicationCatalog({
        navMetas: Object.values(navMeta ?? {}),
        tiles: (tiles ?? []).map((tile) => ({ name: tile.name, meta: (tile.meta ?? {}) as Record<string, unknown> })),
        externalApps: external?.apps ?? [],
        links: config?.externalRefLinks ?? [],
        hidden: config?.hiddenApplications,
        t: (key, fallback) => t(key, fallback),
      }),
    [navMeta, tiles, external, config, t],
  );

  return { applications, loading: external?.status === 'loading' };
}
