import { describe, expect, it } from 'vitest';
import { applyFilters, filterValues, paginate } from './paginate';

describe('recherche et pagination des tableaux', () => {
  const names = ['Éloïse', 'Ali', 'Alice', 'Bob'];

  it('ignore les accents et la casse', () => {
    expect(paginate(names, (n) => n, 'elo', 1, 10).rows).toEqual(['Éloïse']);
  });

  it('ramène à la dernière page quand la recherche réduit la liste', () => {
    expect(paginate(names, (n) => n, 'ali', 3, 1)).toMatchObject({ page: 2, total: 2, rows: ['Alice'] });
  });

  it('cumule les filtres et ne propose que les valeurs présentes', () => {
    const rows = [{ s: 'A', t: 'x' }, { s: 'B', t: 'x' }, { s: 'A', t: 'y' }];
    const filters = [
      { label: 'statut', valueOf: (r: (typeof rows)[number]) => r.s },
      { label: 'type', valueOf: (r: (typeof rows)[number]) => r.t },
    ];
    expect(filterValues(rows, filters[0])).toEqual(['A', 'B']);
    expect(applyFilters(rows, filters, { statut: 'A', type: 'x' })).toEqual([rows[0]]);
    expect(applyFilters(rows, filters, {})).toEqual(rows);
  });
});
