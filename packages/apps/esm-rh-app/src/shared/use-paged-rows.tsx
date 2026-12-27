import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Input } from '@egen/ui-kit';
import { Pagination } from '@egen/ui-kit/registry/new-york-v4/forms/pagination/index';
import { paginate } from './paginate';

/** Recherche et pages pour un tableau : les lignes à afficher, et les deux commandes. */
export function usePagedRows<T>(all: T[], textOf: (row: T) => string) {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const result = paginate(all, textOf, query, page, pageSize);

  const search = (
    <Input
      type="search"
      className="mb-2 w-72"
      value={query}
      onChange={(event) => {
        setQuery(event.target.value);
        setPage(1);
      }}
      placeholder={t('rhTableSearch')}
      aria-label={t('rhTableSearch')}
    />
  );
  const pager = (
    <Pagination
      currentItems={result.rows.length}
      totalItems={result.total}
      pageNumber={result.page}
      pageSize={pageSize}
      onPageNumberChange={(change) => {
        setPage(change.page);
        setPageSize(change.pageSize);
      }}
    />
  );

  return { rows: result.rows, search, pager };
}
