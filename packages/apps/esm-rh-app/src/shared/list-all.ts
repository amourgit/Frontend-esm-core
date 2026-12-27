import type { Paged, PageQuery } from '../data/ports';

/**
 * Lit toutes les pages d’une liste. Les écrans qui croisent ou comptent des
 * données ne doivent jamais travailler sur un extrait, quel que soit le plafond
 * que le serveur applique à une page.
 */
export async function listAll<T>(fetchPage: (query: PageQuery) => Promise<Paged<T>>): Promise<Paged<T>> {
  const items: T[] = [];
  let total = 0;
  for (let page = 1; ; page += 1) {
    const result = await fetchPage({ page, pageSize: 500 });
    items.push(...result.items);
    total = result.total;
    // Une page vide arrête la boucle même si le total annoncé est faux.
    if (result.items.length === 0 || items.length >= total) break;
  }
  return { items, total, page: 1, pageSize: items.length };
}
