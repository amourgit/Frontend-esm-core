import { useMemo, useSyncExternalStore } from 'react';
import { type Instance, type Registry, SYSTEM_ID } from '@egen-civitas/esm-dimensions';
import { access, declaredData, getAdminRevision, getConfigValue, getDimensionSystem, subscribeAdmin } from '../runtime';

export function useAdminModel() {
  const revision = useSyncExternalStore(subscribeAdmin, getAdminRevision);
  return useMemo(() => {
    const registry: Registry = getDimensionSystem()?.getRegistry() ?? {
      templates: [],
      instances: [],
      assignments: [],
      defaults: {},
      settings: {},
      issues: [],
    };
    const declared = declaredData();
    return {
      revision,
      registry,
      // Le template système ne s'administre pas.
      templates: registry.templates.filter((t) => t.id !== SYSTEM_ID),
      instances: declared.instances.filter((i) => i.id !== SYSTEM_ID),
      assignments: declared.assignments,
      system: getConfigValue()?.system,
      allowed: access.can('modify'),
    };
  }, [revision]);
}

export type AdminModel = ReturnType<typeof useAdminModel>;

/** Instances d'un template dans l'ordre de l'arbre, avec leur profondeur. Tolère cycles et parents absents. */
export function treeOf(instances: Instance[], templateId: string): Array<{ instance: Instance; depth: number }> {
  const own = instances
    .filter((i) => i.templateId === templateId)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.name.localeCompare(b.name));
  const ids = new Set(own.map((i) => i.id));
  const rows: Array<{ instance: Instance; depth: number }> = [];
  const seen = new Set<string>();
  const visit = (instance: Instance, depth: number) => {
    if (seen.has(instance.id)) return;
    seen.add(instance.id);
    rows.push({ instance, depth });
    own.filter((i) => i.parentId === instance.id).forEach((child) => visit(child, depth + 1));
  };
  own.filter((i) => !ids.has(i.parentId ?? '')).forEach((root) => visit(root, 0));
  own.forEach((rest) => visit(rest, 0));
  return rows;
}

/** Prochaine version mineure proposée. */
export function nextVersion(versions: string[]): string {
  if (versions.length === 0) return '1.0.0';
  const last = versions
    .map((v) => v.split('.').map(Number))
    .sort((a, b) => b[0] - a[0] || b[1] - a[1] || b[2] - a[2])[0];
  return `${last[0]}.${last[1] + 1}.0`;
}

/** Le bloc à coller dans la configuration du déploiement pour appliquer l'état courant à tout le monde. */
export function exportConfiguration(model: AdminModel): string {
  const defaults = Object.fromEntries(Object.entries(model.registry.defaults).filter(([id]) => id !== SYSTEM_ID));
  return JSON.stringify(
    {
      '@egen/esm-dimensions-app': {
        templates: model.templates.map(({ level: _level, ...template }) => template),
        instances: model.instances,
        assignments: model.assignments,
        defaults,
      },
    },
    null,
    2,
  );
}
