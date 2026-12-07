import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { REMEMBER_KEY, readRememberedSpace, rememberSpace } from './remember';

const memory = () => {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
};
const broken = {
  getItem: () => {
    throw new Error('refusé');
  },
  setItem: () => {
    throw new DOMException('quota', 'QuotaExceededError');
  },
  removeItem: () => {
    throw new Error('refusé');
  },
};

describe('mémoire de l’Espace actif', () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => window.localStorage.clear());

  it('mémorise et relit l’Espace (localStorage par défaut)', () => {
    expect(rememberSpace('espace-a', { enabled: true })).toBe(true);
    expect(window.localStorage.getItem(REMEMBER_KEY)).toBe('espace-a');
    expect(readRememberedSpace({ enabled: true })).toBe('espace-a');
  });

  it('rien mémorisé : null', () => {
    expect(readRememberedSpace({ enabled: true })).toBeNull();
  });

  it('spaceId nul efface la mémoire', () => {
    rememberSpace('espace-a', { enabled: true });
    expect(rememberSpace(null, { enabled: true })).toBe(true);
    expect(readRememberedSpace({ enabled: true })).toBeNull();
  });

  it('EGEN_CTX_REMEMBER faux : ni lecture ni écriture', () => {
    const storage = memory();
    expect(rememberSpace('espace-a', { enabled: false, storage })).toBe(false);
    expect(storage.data.size).toBe(0);
    storage.data.set(REMEMBER_KEY, 'espace-a');
    expect(readRememberedSpace({ enabled: false, storage })).toBeNull();
  });

  it('une valeur stockée invalide (altérée) est ignorée', () => {
    for (const value of ['Espace A', '<x>', '', 'x'.repeat(65)]) {
      window.localStorage.setItem(REMEMBER_KEY, value);
      expect(readRememberedSpace({ enabled: true })).toBeNull();
    }
  });

  it('un stockage qui lève (navigation privée, quota) ne lève jamais', () => {
    expect(() => readRememberedSpace({ enabled: true, storage: broken })).not.toThrow();
    expect(readRememberedSpace({ enabled: true, storage: broken })).toBeNull();
    expect(rememberSpace('espace-a', { enabled: true, storage: broken })).toBe(false);
    expect(rememberSpace(null, { enabled: true, storage: broken })).toBe(false);
  });
});
