import { describe, expect, it } from 'vitest';
import { type SiteNode } from '../store/spaces-sites.store';
import { ancestorsOf, sitesVisibleInSpace } from './registry';

const site = (id: string, parentId?: string, spaces?: string[]): SiteNode => ({
  id,
  name: id,
  ...(parentId ? { parentId } : {}),
  ...(spaces ? { spaces } : {}),
});
const ids = (sites: SiteNode[]) => sites.map((s) => s.id);

describe('sitesVisibleInSpace — sites visibles dans un Espace', () => {
  const sites = [
    site('s1'),
    site('s1-1', 's1'),
    site('s2', undefined, ['espace-a']),
    site('s2-1', 's2'),
    site('s3', undefined, ['espace-b']),
    site('s3-1', 's3', ['*']),
    site('s4', undefined, ['espace-a', 'espace-b']),
  ];

  it('un site sans déclaration, vide ou « * » est visible dans tous les Espaces', () => {
    expect(
      ids(sitesVisibleInSpace([site('a'), site('b', undefined, []), site('c', undefined, ['*'])], 'espace-x')),
    ).toEqual(['a', 'b', 'c']);
  });

  it('un site restreint n’est visible que dans ses Espaces', () => {
    expect(ids(sitesVisibleInSpace(sites, 'espace-a'))).toEqual(['s1', 's1-1', 's2', 's2-1', 's4']);
    expect(ids(sitesVisibleInSpace(sites, 'espace-b'))).toEqual(['s1', 's1-1', 's3', 's3-1', 's4']);
  });

  it('un enfant HÉRITE de la visibilité de son parent : jamais visible là où son parent ne l’est pas', () => {
    const visible = ids(sitesVisibleInSpace(sites, 'espace-b'));
    expect(visible).not.toContain('s2-1');
    // …même quand l'enfant déclare « * » (s3-1 est visible parce que son parent s3 l'est dans espace-b).
    expect(ids(sitesVisibleInSpace(sites, 'espace-a'))).not.toContain('s3-1');
  });

  it('un Espace sans aucun site propre ne voit que les sites partagés', () => {
    expect(ids(sitesVisibleInSpace(sites, 'espace-c'))).toEqual(['s1', 's1-1']);
  });

  it('sans Espace (système éteint) : tous les sites', () => {
    expect(sitesVisibleInSpace(sites, null)).toBe(sites);
  });

  it('conserve l’ordre d’entrée et ne mute pas l’entrée', () => {
    const input = [site('b'), site('a', undefined, ['espace-a'])];
    const copy = JSON.parse(JSON.stringify(input));
    expect(ids(sitesVisibleInSpace(input, 'espace-a'))).toEqual(['b', 'a']);
    expect(input).toEqual(copy);
  });

  it('un parent INCONNU ne masque pas l’enfant (il peut être déclaré par une app absente)', () => {
    expect(ids(sitesVisibleInSpace([site('orphelin', 'inconnu')], 'espace-a'))).toEqual(['orphelin']);
  });

  it('tolère les cycles (termine, sans exception)', () => {
    const cyclic = [site('a', 'b', ['espace-a']), site('b', 'a', ['espace-a'])];
    expect(() => sitesVisibleInSpace(cyclic, 'espace-a')).not.toThrow();
    expect(ids(sitesVisibleInSpace(cyclic, 'espace-a'))).toEqual(['a', 'b']);
    expect(ids(sitesVisibleInSpace(cyclic, 'espace-b'))).toEqual([]);
  });

  it('tient sur une chaîne de 5 000 niveaux', () => {
    const chain = Array.from({ length: 5000 }, (_, i) => site(`s-${i}`, i === 0 ? undefined : `s-${i - 1}`));
    expect(sitesVisibleInSpace(chain, 'espace-a')).toHaveLength(5000);
  });
});

describe('ancestorsOf — chaîne d’ancêtres', () => {
  const sites = [site('r'), site('a', 'r'), site('b', 'a'), site('autre')];

  it('du plus proche au plus lointain, site inclus', () => {
    expect(ancestorsOf(sites, 'b')).toEqual(['b', 'a', 'r']);
    expect(ancestorsOf(sites, 'a')).toEqual(['a', 'r']);
  });

  it('une racine n’a qu’elle-même', () => {
    expect(ancestorsOf(sites, 'r')).toEqual(['r']);
    expect(ancestorsOf(sites, 'autre')).toEqual(['autre']);
  });

  it('un site inconnu, vide ou nul n’a aucun ancêtre', () => {
    expect(ancestorsOf(sites, 'inconnu')).toEqual([]);
    expect(ancestorsOf(sites, null)).toEqual([]);
    expect(ancestorsOf(sites, '')).toEqual([]);
  });

  it('s’arrête sur un parent inconnu (le site reste rattaché à ce qu’on connaît)', () => {
    expect(ancestorsOf([site('x', 'inconnu')], 'x')).toEqual(['x']);
  });

  it('tolère les cycles (la remontée s’arrête à la première répétition)', () => {
    expect(ancestorsOf([site('a', 'b'), site('b', 'a')], 'a')).toEqual(['a', 'b']);
    expect(ancestorsOf([site('s', 's')], 's')).toEqual(['s']);
  });

  it('tient sur une chaîne de 5 000 niveaux', () => {
    const chain = Array.from({ length: 5000 }, (_, i) => site(`s-${i}`, i === 0 ? undefined : `s-${i - 1}`));
    expect(ancestorsOf(chain, 's-4999')).toHaveLength(5000);
  });
});
