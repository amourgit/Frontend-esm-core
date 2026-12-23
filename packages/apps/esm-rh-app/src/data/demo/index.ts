import type { RhPorts } from '../ports';
import type { RhRole } from '../../domain/hr';
import { createDemoAccessPolicy } from './access';
import { createDemoCommands } from './commands';
import { createDemoRepositories } from './repositories';
import { DemoRhStore } from './store';

export interface CreateDemoRhPortsOptions {
  persist?: boolean;
  latencyMs?: number;
  defaultRole?: RhRole;
}

export function createDemoRhPorts(options: CreateDemoRhPortsOptions = {}): RhPorts {
  const store = new DemoRhStore(options.persist ?? true);
  const latencyMs = options.latencyMs ?? 120;
  // Rôle de repli : gestionnaire RH confirmé (vue complète + actions, y compris
  // `administer`) — l'application est un outil de gestion, pas self-service.
  const access = createDemoAccessPolicy(options.defaultRole ?? 'hr-responsible');
  return {
    repositories: createDemoRepositories(store, latencyMs, access),
    access,
    commands: createDemoCommands(store, access),
    meta: {
      kind: 'demo',
      canReset: true,
      async reset() {
        store.reset();
      },
    },
  };
}
