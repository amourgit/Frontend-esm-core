import {
  browserPersistence,
  type Command,
  type CommandResult,
  createDimensionSystem,
  type DimensionData,
  type DimensionPorts,
  type DimensionSettings,
  type DimensionSystem,
  type PersistencePort,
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
export const getConfigValue = (): DimensionsConfig | undefined => config;

// ── Administration : le Core garde la couche écrite pour montrer AUSSI ce que le moteur écarte (instance désactivée). ──
let written: DimensionData = {};
let revision = 0;
const listeners = new Set<() => void>();

const changed = () => {
  revision += 1;
  listeners.forEach((listener) => listener());
};

export const subscribeAdmin = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
export const getAdminRevision = () => revision;

function tracked(port: PersistencePort): PersistencePort {
  return {
    async load() {
      const data = await port.load();
      written = data ?? {};
      return data;
    },
    async save(data) {
      await port.save(data);
      written = data;
    },
  };
}

/** Toutes les instances et affectations déclarées (configuration puis administration), utilisables ou non. */
export function declaredData(): Required<Pick<DimensionData, 'instances' | 'assignments'>> {
  const instances = new Map<string, NonNullable<DimensionData['instances']>[number]>();
  const assignments = new Map<string, NonNullable<DimensionData['assignments']>[number]>();
  for (const layer of [toData(config), written]) {
    layer.removed?.instances?.forEach((id) => instances.delete(id));
    layer.removed?.assignments?.forEach((id) => assignments.delete(id));
    layer.instances?.forEach((instance) => instances.set(instance.id, instance));
    layer.assignments?.forEach((assignment) => assignments.set(assignment.contribution, assignment));
  }
  return { instances: [...instances.values()], assignments: [...assignments.values()] };
}

export async function executeCommand(command: Command): Promise<CommandResult> {
  if (!system) return { ok: false, error: 'LOCKED' };
  const result = await system.execute(command);
  if (result.ok) changed();
  return result;
}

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
      persistence: tracked(config?.system.persistence === 'browser' ? browserPersistence() : memoryPersistence()),
    },
  });
  await system.start();
  changed();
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
    changed();
  });
}
