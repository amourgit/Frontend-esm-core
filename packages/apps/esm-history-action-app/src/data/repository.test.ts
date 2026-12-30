import { describe, expect, it } from 'vitest';
import actions from './actions.json';
import type { ActionCategory, ActionStatus, HistoryAction } from './history';
import { listHistoryActions, listHistoryApps } from './repository';

const CATEGORIES: ActionCategory[] = [
  'creation',
  'modification',
  'suppression',
  'consultation',
  'authentification',
  'navigation',
  'validation',
  'export',
  'systeme',
];
const STATUSES: ActionStatus[] = ['success', 'error', 'denied', 'pending'];
const INITIATORS = ['user', 'system', 'api', 'job'];
const ENVIRONMENTS = ['development', 'staging', 'production'];

const database = actions as HistoryAction[];

describe('base JSON de l’historique', () => {
  it('chaque entrée est un document complet et valide', () => {
    const ids = new Set<string>();
    for (const action of database) {
      const { meta } = action;
      expect(meta.id).toMatch(/^act-/);
      expect(ids.has(meta.id)).toBe(false);
      ids.add(meta.id);
      expect(Number.isNaN(Date.parse(meta.occurredAt))).toBe(false);
      expect(meta.actor.id).toBeTruthy();
      expect(meta.actor.name).toBeTruthy();
      expect(meta.app.id).toMatch(/^@egen\//);
      expect(meta.app.name).toBeTruthy();
      expect(meta.action).toMatch(/^[a-z0-9.-]+$/);
      expect(meta.actionLabel).toBeTruthy();
      expect(CATEGORIES).toContain(meta.category);
      expect(STATUSES).toContain(meta.status);
      if (meta.durationMs !== undefined) expect(meta.durationMs).toBeGreaterThanOrEqual(0);
      if (meta.initiator !== undefined) expect(INITIATORS).toContain(meta.initiator);
      if (meta.environment !== undefined) expect(ENVIRONMENTS).toContain(meta.environment);
      if (meta.status === 'error' || meta.status === 'denied') {
        expect(meta.error).toBeDefined();
      }
      expect(meta.sessionId).toMatch(/^sess-/);
      expect(meta.client?.userAgent).toBeTruthy();
      if (meta.context) expect(meta.context.dimensions?.length).toBeGreaterThan(0);
    }
  });

  it('couvre plusieurs applications et catégories', () => {
    const apps = new Set(database.map((a) => a.meta.app.id));
    const categories = new Set(database.map((a) => a.meta.category));
    expect(apps.size).toBeGreaterThanOrEqual(5);
    expect(categories.size).toBeGreaterThanOrEqual(5);
  });
});

describe('listHistoryActions', () => {
  it('retourne la liste triée du plus récent au plus ancien', async () => {
    const list = await listHistoryActions();
    expect(list.length).toBe(database.length);
    for (let i = 1; i < list.length; i += 1) {
      expect(list[i - 1]!.meta.occurredAt >= list[i]!.meta.occurredAt).toBe(true);
    }
  });

  it('expose les applications distinctes pour les filtres', async () => {
    const apps = listHistoryApps(await listHistoryActions());
    expect(apps.length).toBeGreaterThanOrEqual(5);
    expect(apps.every((app) => app.id && app.name)).toBe(true);
  });
});
