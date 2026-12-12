import { describe, expect, it, vi } from 'vitest';

vi.mock('@egen-civitas/esm-framework', () => import('@egen-civitas/esm-framework/mock'));

import { findInstanceChain } from './findInstanceChain';

const make = (id: string, parentId: string | null = null) => ({
  id,
  parentId,
  slug: id,
  templateId: 't',
  name: id,
  alsoIn: [],
  values: {},
});
const instances = [make('hub'), make('lab', 'hub'), make('bench', 'lab'), make('other')];
const ids = (path: string) => findInstanceChain(instances, path).map((i) => i.id);

describe('findInstanceChain', () => {
  it('retrouve la chaîne de l’instance la plus profonde, sans tenir compte de la casse', () => {
    expect(ids('/spa/x/BENCH/apps')).toEqual(['hub', 'lab', 'bench']);
    expect(ids('/spa/x/hub')).toEqual(['hub']);
  });

  it('ne confond pas un préfixe, et reste vide hors instance', () => {
    expect(ids('/spa/x/labels')).toEqual([]);
    expect(ids('/spa/home')).toEqual([]);
  });
});
