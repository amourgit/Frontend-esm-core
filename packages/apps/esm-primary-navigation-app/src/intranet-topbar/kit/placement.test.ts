import { describe, expect, it, vi } from 'vitest';
import { readPlacement } from './placement';

const parsePlacement = (raw: unknown, warn = vi.fn()) => {
  const p = readPlacement(raw, 0, 'x', warn);
  return p && (JSON.parse(JSON.stringify(p)) as typeof p);
};

describe('déclaration d’une app', () => {
  it('propose un niveau, un rang et un ordre ; l’emplacement demandé est ignoré', () => {
    expect(parsePlacement({ level: 'primary', rank: 1, order: 5, region: 'right', after: 'x' })).toEqual({
      level: 'primary',
      rank: 1,
      order: 5,
    });
  });
  it('`background` reste un décor', () => {
    expect(parsePlacement({ level: 'promo', region: 'background' })?.background).toBe(true);
  });
  it('refuse une déclaration inutilisable sans casser', () => {
    const warn = vi.fn();
    expect(parsePlacement(null, warn)).toBeNull();
    expect(parsePlacement({ level: 'Pas Valide' }, warn)).toBeNull();
    expect(warn).toHaveBeenCalledTimes(2);
  });
});
