import { describe, expect, it } from 'vitest';
import { paginate } from './paginate';

describe('recherche et pagination des tableaux', () => {
  const names = ['Éloïse', 'Ali', 'Alice', 'Bob'];

  it('ignore les accents et la casse', () => {
    expect(paginate(names, (n) => n, 'elo', 1, 10).rows).toEqual(['Éloïse']);
  });

  it('ramène à la dernière page quand la recherche réduit la liste', () => {
    expect(paginate(names, (n) => n, 'ali', 3, 1)).toMatchObject({ page: 2, total: 2, rows: ['Alice'] });
  });
});
