import { describe, expect, it } from 'vitest';
import { parseEmbedConfig } from './entries';
import { resolveIntent } from './intents';

const table = { 'dossier-ouvrir': { app: '@civitas/dossiers', route: 'dossiers', path: '/dossiers/:id' }, 'accueil-ouvrir': { app: '@civitas/dossiers', route: 'dossiers', path: '/' } };

describe('resolveIntent', () => {
  it('chemin du Shell = route de l’app fournisseuse + chemin déclaré, paramètres remplis et encodés', () => {
    expect(resolveIntent(table, 'dossier-ouvrir', { id: 42 })).toBe('/dossiers/dossiers/42');
    expect(resolveIntent(table, 'dossier-ouvrir', { id: '../admin' })).toBe('/dossiers/dossiers/..%2Fadmin');
    expect(resolveIntent(table, 'accueil-ouvrir', {})).toBe('/dossiers');
  });
  it('intent inconnu (dont les noms du prototype) : null', () => {
    expect(resolveIntent(table, 'autre-chose', {})).toBeNull();
    expect(resolveIntent(table, 'constructor', {})).toBeNull();
    expect(resolveIntent(table, '__proto__', {})).toBeNull();
  });
  it('paramètre manquant : INVALID_ARGS (pas un 404)', () => {
    expect(() => resolveIntent(table, 'dossier-ouvrir', {})).toThrowError(expect.objectContaining({ code: 'INVALID_ARGS' }));
  });
});

describe('parseEmbedConfig — intents', () => {
  const base = { version: 1, apps: [] };
  it('table valide conservée, entrées tronquées ignorées', () => {
    const c = parseEmbedConfig({ ...base, intents: { ...table, casse: { app: 'x' }, vide: null } });
    expect(Object.keys(c.intents!).sort()).toEqual(['accueil-ouvrir', 'dossier-ouvrir']);
  });
  it('ancien embed-apps.json sans intents : pas de table (navigation.intent non servie)', () => {
    expect(parseEmbedConfig(base).intents).toBeUndefined();
    expect(parseEmbedConfig({ ...base, intents: {} }).intents).toEqual({});
  });
});
