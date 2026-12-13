import { describe, expect, it } from 'vitest';
import { createFilterPredicate, evaluateFilter, isFilterReady, matchesFilters } from './filter-bar.component';

const types = ['text', 'number', 'date', 'select', 'boolean'] as const;
const operators = [
  'is_empty',
  'is_not_empty',
  'contains',
  'not_contains',
  'starts_with',
  'equals',
  'is',
  'is_not',
  'is_any_of',
  'eq',
  'neq',
  'gt',
  'gte',
  'lt',
  'lte',
  'between',
  'on',
  'before',
  'after',
  'inconnu',
];
const items: unknown[] = [
  undefined,
  null,
  '',
  'Abc',
  'abc def',
  0,
  5,
  '5',
  true,
  false,
  [],
  ['a', 'Abc'],
  [null],
  '2026-03-01',
  new Date('2026-03-01'),
  { x: 1 },
  NaN,
];
const values = [
  [],
  [''],
  ['abc'],
  ['0'],
  ['5', '10'],
  ['', '3'],
  ['true'],
  ['2026-01-01', '2026-12-31'],
  ['2026-03-01'],
];

describe('matchesFilters passe par le moteur sans changer les décisions', () => {
  it('donne le même verdict que evaluateFilter, y compris pour null et undefined', () => {
    const diff: string[] = [];
    for (const type of types)
      for (const operator of operators)
        for (const item of items)
          for (const value of values) {
            const fieldType = type === 'boolean' ? 'select' : type;
            const before = !isFilterReady(operator, value) || evaluateFilter(fieldType, operator, item, value);
            const after = matchesFilters(
              { v: item },
              [{ id: '1', field: 'v', operator, values: value } as never],
              { fields: [{ id: 'v', type }] } as never,
              (entry) => entry.v,
            );
            if (before !== after)
              diff.push(`${type} ${operator} ${String(item)} ${JSON.stringify(value)}: ${before} -> ${after}`);
          }
    expect(diff.length + ' écarts : ' + diff.slice(0, 12).join(' | ')).toBe('0 écarts : ');
  });
});

describe('createFilterPredicate', () => {
  const schema = { fields: [{ id: 'age', type: 'number' }] } as never;
  const getValue = (row: { age: number | null }) => row.age;

  it('prépare une fois et teste chaque élément', () => {
    const filters = [{ id: '1', field: 'age', operator: 'gte', values: ['0'] }] as never;
    const rows = [{ age: 5 }, { age: null }, { age: -1 }];
    expect(rows.filter(createFilterPredicate(filters, schema, getValue))).toEqual([{ age: 5 }, { age: null }]);
  });

  it('laisse tout passer sans filtre prêt', () => {
    expect(createFilterPredicate([], schema, getValue)({ age: null })).toBe(true);
  });
});
