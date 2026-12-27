import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Input } from '@egen/ui-kit';
import { Pagination } from '@egen/ui-kit/registry/new-york-v4/forms/pagination/index';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import { applyFilters, filterValues, paginate, type RowFilter } from './paginate';

/** Recherche et pages pour un tableau : les lignes à afficher, et les deux commandes. */
export function usePagedRows<T>(all: T[], textOf: (row: T) => string, filters: RowFilter<T>[] = []) {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const result = paginate(applyFilters(all, filters, chosen), textOf, query, page, pageSize);

  const search = (
    <div className="mb-2 flex flex-wrap gap-2">
    <Input
      type="search"
      className="w-72"
      value={query}
      onChange={(event) => {
        setQuery(event.target.value);
        setPage(1);
      }}
      placeholder={t('rhTableSearch')}
      aria-label={t('rhTableSearch')}
    />
      {filters.map((filter) => (
        <NativeSelect
          key={filter.label}
          aria-label={filter.label}
          wrapperClassName="w-48"
          value={chosen[filter.label] ?? ''}
          onChange={(event) => {
            setChosen({ ...chosen, [filter.label]: event.target.value });
            setPage(1);
          }}
        >
          <NativeSelectOption value="">{filter.label}</NativeSelectOption>
          {filterValues(all, filter).map((value) => (
            <NativeSelectOption key={value} value={value}>
              {filter.nameOf?.(value) ?? value}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      ))}
    </div>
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
