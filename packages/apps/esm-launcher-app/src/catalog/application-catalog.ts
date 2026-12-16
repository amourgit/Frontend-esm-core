import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { translateModule, useModuleTranslations } from '@egen/ui-kit/internal';
import {
  isNavEntryMeta,
  isSafeToolWindowIconUrl,
  type NavEntryMeta,
  TOPBAR_NAV_SLOT,
  useAssignedExtensions,
  useConfig,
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
/** Traduit `key` dans l'espace de noms du module qui déclare l'entrée. */
type Translate = (moduleName: string, key: string, defaultValue: string) => string;

interface CatalogSources {
  navEntries: Array<{ moduleName: string; meta: unknown }>;
  tiles: Array<{ name: string; moduleName: string; meta: Record<string, unknown> }>;
  externalApps: ExternalAppInfo[];
  links: ConfigSchema['externalRefLinks'];
  hidden?: string[];
  /** Traduit dans l'espace de noms de ce module (le launcher) : titres des liens de la configuration. */
  own?: (key: string, defaultValue: string) => string;
  t: Translate;
}

const text = (value: unknown) => (typeof value === 'string' && value.trim() ? value : undefined);
const trimSlashes = (route: string) => route.replace(/^\/+|\/+$/g, '');
const safeImage = (value: unknown) => {
  const url = text(value);
  return url && isSafeToolWindowIconUrl(url) ? url : undefined;
};

export function buildApplicationCatalog({
  navEntries,
  tiles,
  externalApps,
  links,
  hidden = [],
  own = (_key, value) => value,
  t,
}: CatalogSources) {
  const label = (moduleName: string, key: string | undefined, value: string | undefined) =>
    key ? t(moduleName, key, value ?? key) : value;
  const groups = new Map<string, Array<NavMeta & { moduleName: string }>>();
  for (const { moduleName, meta } of navEntries) {
    if (!isNavEntryMeta(meta)) continue;
    const entry = { ...(meta as NavMeta), moduleName };
    const key = entry.embed?.app ? `external:${entry.embed.app}` : `section:${entry.section}`;
    groups.set(key, [...(groups.get(key) ?? []), entry]);
  }

  const applications: Application[] = [];
  const external = new Map(externalApps.map((app) => [app.name, app]));

  for (const [id, entries] of groups) {
    const [first] = entries;
    const info = first.embed?.app ? external.get(first.embed.app) : undefined;
    const single = entries.length === 1;
    const sectionName = label(first.moduleName, first.sectionLabelKey, first.sectionLabel);
    const entryName = label(first.moduleName, first.labelKey, first.label) as string;
    const summary = single
      ? label(first.moduleName, first.descriptionKey, first.description)
      : entries
          .slice(0, 3)
          .map((entry) => label(entry.moduleName, entry.labelKey, entry.label))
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

  for (const { name, moduleName, meta } of tiles) {
    const route = text(meta.route) && trimSlashes(meta.route as string);
    const url = text(meta.url);
    if ((!route && !url) || applications.some((app) => route && app.route === route)) continue;
    applications.push({
      id: `tile:${name}`,
      name: label(moduleName, text(meta.titleKey), text(meta.title)) ?? name,
      description: text(meta.description),
      route: route || undefined,
      url: route ? undefined : url,
      icon: text(meta.icon),
      iconUrl: safeImage(meta.logoUrl) ?? safeImage(meta.iconUrl),
      source: route ? 'internal' : 'external',
    });
  }

  for (const link of links) {
    const url = text(link?.redirect);
    if (!url) continue;
    const title = text(link.title);
    applications.push({ id: `link:${url}`, name: title ? own(title, title) : url, url, source: 'link' });
  }

  return applications
    .filter((app) => !hidden.includes(app.id))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
}

export function useApplicationCatalog() {
  const { t } = useTranslation();
  const config = useConfig<ConfigSchema>();
  const navEntries = useAssignedExtensions(TOPBAR_NAV_SLOT);
  const tiles = useAssignedExtensions('app-menu-slot');
  // Les libellés se lisent dans l'espace de noms de l'app déclarante : on le charge et on suit la langue.
  const translations = useModuleTranslations([...navEntries, ...tiles].map((extension) => extension.moduleName));
  const external = useStore(getExternalAppsStore());

  const applications = useMemo(
    () =>
      buildApplicationCatalog({
        navEntries: (navEntries ?? []).map(({ moduleName, meta }) => ({ moduleName, meta })),
        tiles: (tiles ?? []).map((tile) => ({
          name: tile.name,
          moduleName: tile.moduleName,
          meta: (tile.meta ?? {}) as Record<string, unknown>,
        })),
        externalApps: external?.apps ?? [],
        links: config?.externalRefLinks ?? [],
        hidden: config?.hiddenApplications,
        own: (key, fallback) => t(key, fallback),
        t: translateModule,
      }),
    [navEntries, tiles, external, config, t, translations],
  );

  return { applications, loading: external?.status === 'loading' };
}
