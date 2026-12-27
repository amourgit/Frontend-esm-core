import { describe, expect, it } from 'vitest';
import { listAll } from './list-all';

describe('lecture complète d’une liste', () => {
  it('enchaîne les pages même quand le serveur les plafonne', async () => {
    const data = Array.from({ length: 7 }, (_, i) => i);
    const result = await listAll(async ({ page = 1 }) => ({ items: data.slice((page - 1) * 3, page * 3), page, pageSize: 3, total: data.length }));
    expect(result.items).toEqual(data);
  });
});
