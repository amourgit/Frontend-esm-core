/** Filtre sur le texte visible de chaque ligne, puis découpe en pages (numérotées dès 1). */
export function paginate<T>(rows: T[], textOf: (row: T) => string, query: string, page: number, pageSize: number) {
  const fold = (value: string) => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const wanted = fold(query.trim());
  const found = wanted ? rows.filter((row) => fold(textOf(row)).includes(wanted)) : rows;
  const pages = Math.max(1, Math.ceil(found.length / pageSize));
  const current = Math.min(Math.max(1, page), pages);
  return { rows: found.slice((current - 1) * pageSize, current * pageSize), total: found.length, page: current };
}

export interface RowFilter<T> {
  /** Nom du filtre, affiché quand aucune valeur n’est choisie. */
  label: string;
  valueOf: (row: T) => string;
  /** Libellé d’une valeur ; la valeur brute sinon. */
  nameOf?: (value: string) => string;
}

/** Valeurs présentes dans les lignes, triées : un filtre ne propose rien de vide. */
export const filterValues = <T>(rows: T[], filter: RowFilter<T>): string[] =>
  [...new Set(rows.map(filter.valueOf))].sort();

export const applyFilters = <T>(rows: T[], filters: RowFilter<T>[], chosen: Record<string, string>): T[] =>
  rows.filter((row) => filters.every((f) => !chosen[f.label] || f.valueOf(row) === chosen[f.label]));
