import type { RhConfig } from '../config-schema';
import type { RhRole } from '../domain/hr';
import type { RhDataSourceKind, RhPorts } from './ports';
import { createDemoRhPorts } from './demo';
import { createHttpRhPorts } from './http';
import { getConfig } from '@egen-civitas/esm-config';
import { moduleName } from '../constants';

let portsPromise: Promise<RhPorts> | null = null;

export function bootstrapRhPorts(): Promise<RhPorts> {
  if (!portsPromise) {
    portsPromise = createRhPorts();
  }
  return portsPromise;
}

async function createRhPorts(): Promise<RhPorts> {
  const config = (getConfig(moduleName) ?? {}) as RhConfig;
  const source: RhDataSourceKind = config.dataSource === 'http' ? 'http' : 'demo';
  if (source === 'http') {
    return createHttpRhPorts();
  }
  const defaultRole = normalizeRole(config.defaultRole);
  return createDemoRhPorts({
    persist: config.demo?.persist !== false,
    latencyMs: config.demo?.latencyMs ?? 120,
    defaultRole,
  });
}

function normalizeRole(value: unknown): RhRole | undefined {
  const roles: RhRole[] = [
    'employee',
    'manager',
    'hr-manager',
    'hr-responsible',
    'recruiter',
    'trainer',
    'auditor',
  ];
  return typeof value === 'string' && roles.includes(value as RhRole) ? (value as RhRole) : undefined;
}

export function resetRhPortsForTests(): void {
  portsPromise = null;
}
