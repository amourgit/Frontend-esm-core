import {
  browserPersistence,
  createDimensionSystem,
  type DimensionData,
  type DimensionPorts,
  type DimensionSettings,
  type DimensionSystem,
  getDimensionContextStore,
  memoryPersistence,
} from '@egen-civitas/esm-dimensions';
import { getConfig, getConfigStore } from '@egen-civitas/esm-config';
import { getSessionStore, userHasAccess } from '@egen-civitas/esm-api';
import { interpolateUrl, navigate } from '@egen-civitas/esm-navigation';
import { type DimensionsConfig } from './config-schema';
import { instanceFromPath } from './levels';

// Point de branchement UNIQUE du Core sur le moteur : tout ce que le Core surcharge (droits, persistance, routes) est ici.

let system: DimensionSystem | undefined;
let config: DimensionsConfig | undefined;

export const getDimensionSystem = (): DimensionSystem | undefined => system;

const toData = (value: DimensionsConfig | undefined): DimensionData =>
  ({
    templates: value?.templates ?? [],
    instances: value?.instances ?? [],
    assignments: value?.assignments ?? [],
    defaults: value?.defaults ?? {},
  }) as DimensionData;

export function toSettings(value: DimensionsConfig | undefined): Partial<DimensionSettings> {
  const s = value?.system;
  if (!s) return {};
  return {
    defaultName: s.defaultName,
    undeclared: s.undeclared === 'everywhere' ? 'everywhere' : 'default',
    defaultScope: s.defaultScope === 'self' ? 'self' : 'subtree',
    urlSync: s.urlSync,
    remember: s.remember,
    locked: s.locked,
  };
}

/** Lecture libre ; toute écriture exige le privilège du template, à défaut celui d'administration. */
export const access: DimensionPorts['access'] = {
  can(action, template) {
    if (action === 'read') return true;
    const user = getSessionStore().getState().session?.user;
    if (!user) return false;
    const declared = template?.access?.[action];
    const required = declared?.length ? declared : config?.system.adminPrivilege || 'dimensions.admin';
    return userHasAccess(required, user);
  },
};

/** Choisit une instance et, si le template a une page, y navigue. */
export function chooseInstance(templateId: string, instanceId: string): void {
  if (!system?.select(templateId, instanceId)) return;
  const route = config?.system.routes?.[templateId];
  if (route) navigate({ to: interpolateUrl(route.replace('{instanceId}', encodeURIComponent(instanceId))) });
}

function followRoutes(): void {
  Object.entries(config?.system.routes ?? {}).forEach(([templateId, route]) => {
    const instanceId = instanceFromPath(interpolateUrl(route), window.location.pathname);
    if (instanceId && getDimensionContextStore().getState().selection[templateId] !== instanceId) {
      system?.select(templateId, instanceId);
    }
  });
}

export async function startDimensions(moduleName: string): Promise<void> {
  try {
    config = await getConfig<DimensionsConfig>(moduleName);
  } catch (error) {
    // Une configuration illisible ne bloque pas l'application : la dimension système prend le relais.
    console.warn('[dimensions] configuration indisponible :', error);
  }
  system = createDimensionSystem({
    sources: { config: toData(config) },
    settings: toSettings(config),
    ports: {
      access,
      persistence: config?.system.persistence === 'browser' ? browserPersistence() : memoryPersistence(),
    },
  });
  await system.start();
  followRoutes();
  window.addEventListener('single-spa:routing-event', followRoutes);
  window.addEventListener('popstate', followRoutes);

  // Rechargement à chaud de la configuration.
  getConfigStore(moduleName).subscribe((state) => {
    const next = state.config as unknown as DimensionsConfig | undefined;
    if (!state.loaded || !next?.system) return;
    config = next;
    system?.setSources({ config: toData(next) });
    system?.setSettings(toSettings(next));
  });
}
