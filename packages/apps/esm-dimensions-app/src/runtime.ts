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
import { egenFetch, getSessionStore, userHasAccess } from '@egen-civitas/esm-api';
import { type DimensionsConfig } from './config-schema';
import { isVisible } from './platform';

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

/** Attente maximale de la session au démarrage : au-delà, le visiteur est traité comme non connecté. */
const SESSION_TIMEOUT_MS = 10_000;
const REVALIDATE_EVERY_MS = 60_000;

const currentUser = () => {
  const session = getSessionStore().getState().session;
  return session?.authenticated ? session.user : undefined;
};

/** Lecture libre ; toute écriture exige le privilège du template, à défaut celui d'administration. */
export const access: DimensionPorts['access'] = {
  can(action, template) {
    if (action === 'read') return true;
    const user = currentUser();
    if (!user) return false;
    const declared = template?.access?.[action];
    const required = declared?.length ? declared : config?.system.adminPrivilege || 'dimensions.admin';
    return userHasAccess(required, user);
  },
  canEnter(instance) {
    const user = currentUser();
    return !!user && userHasAccess(instance.access ?? [], user);
  },
  isAuthenticated: () => !!currentUser(),
  ready() {
    const store = getSessionStore();
    if (store.getState().loaded) return Promise.resolve();
    return new Promise((resolve) => {
      const done = () => {
        clearTimeout(timer);
        unsubscribe();
        resolve();
      };
      const timer = setTimeout(done, SESSION_TIMEOUT_MS);
      const unsubscribe = store.subscribe((state) => state.loaded && done());
    });
  },
  /** Contrôle serveur, actif dès que `system.verifyUrl` est configurée : seul un succès HTTP ouvre la dimension. */
  async verify(scope) {
    const url = config?.system.verifyUrl;
    if (!url) return true;
    // `egenFetch` lève sur tout statut d'erreur : le moteur traite l'exception comme un refus.
    await egenFetch(`${url}${url.includes('?') ? '&' : '?'}scope=${encodeURIComponent(scope)}`);
    return true;
  },
};

/** Choisit une instance ; le moteur met l'adresse à jour (la dimension par défaut reste à la racine). */
export function chooseInstance(templateId: string, instanceId: string): void {
  system?.select(templateId, instanceId);
}

/** Premiers segments des pages enregistrées : un template ne peut pas les prendre comme slug. */
export function reservedSlugs(modules = window.installedModules ?? []): string[] {
  const routes = modules.flatMap(([, app]) => app?.pages ?? []).flatMap((page) => [page.route].flat());
  return [...new Set(routes.flatMap((route) => (typeof route === 'string' && route ? [route.split('/')[0]] : [])))];
}

/** Droits, session, onglet, autres onglets : tout changement fait recontrôler l'adresse en direct. */
function watch(): void {
  const recheck = () => void system?.revalidate();
  getSessionStore().subscribe((state) => state.loaded && recheck());
  window.addEventListener('focus', recheck);
  window.setInterval(recheck, REVALIDATE_EVERY_MS);
  window.addEventListener('storage', (event) => {
    if (event.key === 'egen:dimensions:data') void system?.reload().then(changed);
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
    reservedSlugs: reservedSlugs(),
    isVisible,
    ports: {
      access,
      persistence: tracked(config?.system.persistence === 'memory' ? memoryPersistence() : browserPersistence()),
    },
  });
  // En attente tant que l'adresse est refusée ou redirigée : le shell ne démarre alors aucune page.
  await system.start();
  changed();
  watch();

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
