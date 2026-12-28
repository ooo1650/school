import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from './Button';
import { Icon } from './Icon';

export interface Column<T> {
  key: string;
  label: string;
  render: (row: T) => ReactNode;
  /** The API's ordering name. Leave out if the column can't be sorted. */
  sort?: string;
  /** Lines amounts up on the right so they can be compared down the column. */
  numeric?: boolean;
}

interface Props<T> {
  caption: string;
  columns: Column<T>[];
  rows: T[];
  ordering?: string;
  onSort?: (ordering: string) => void;
  actions?: (row: T) => ReactNode;
}

/** A table on wide screens and an app-style list on phones, from the same markup. */
export function DataTable<T extends { id: number }>({
  caption,
  columns,
  rows,
  ordering = '',
  onSort,
  actions,
}: Props<T>) {
  const { t } = useTranslation();
  const descending = ordering.startsWith('-');
  const active = ordering.replace(/^-/, '');

  return (
    <table role="table" className="block w-full text-left md:table">
      <caption className="sr-only">{caption}</caption>
      <thead role="rowgroup" className="hidden border-b border-slate-200 md:table-header-group">
        <tr role="row">
          {columns.map((column) => {
            const sorted = !!column.sort && column.sort === active;
            return (
              <th
                key={column.key}
                role="columnheader"
                aria-sort={sorted ? (descending ? 'descending' : 'ascending') : undefined}
                className={`px-4 py-3 text-sm font-medium text-slate-600 ${column.numeric ? 'text-right' : ''}`}
              >
                {column.sort && onSort ? (
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 rounded hover:text-brand-700"
                    onClick={() => onSort(sorted && !descending ? `-${column.sort}` : column.sort!)}
                  >
                    {column.label}
                    {sorted && <Icon name={descending ? 'down' : 'up'} className="size-4" />}
                  </button>
                ) : (
                  column.label
                )}
              </th>
            );
          })}
          {actions && (
            <th role="columnheader" className="px-4 py-3">
              <span className="sr-only">{t('table.actions')}</span>
            </th>
          )}
        </tr>
      </thead>
      <tbody role="rowgroup" className="block divide-y divide-slate-200 md:table-row-group">
        {rows.map((row) => (
          <tr
            role="row"
            key={row.id}
            className="grid grid-cols-2 gap-x-4 gap-y-2.5 px-4 py-3.5 transition-colors duration-100 hover:bg-slate-50 md:table-row md:p-0"
          >
            {columns.map((column, index) => (
              <td
                role="cell"
                key={column.key}
                className={`flex min-w-0 flex-col md:table-cell md:px-4 md:py-3 ${index ? '' : 'col-span-2'} ${column.numeric ? 'tabular-nums md:text-right' : ''}`}
              >
                {/* On phones the first column is the row's title, so it needs no label. */}
                <span
                  aria-hidden="true"
                  className={`text-sm text-slate-600 md:hidden ${index ? '' : 'hidden'}`}
                >
                  {column.label}
                </span>
                <span
                  className={`min-w-0 break-words ${index ? '' : 'text-lg leading-snug font-semibold md:text-base md:font-medium'} ${column.numeric ? '' : 'md:text-left'}`}
                >
                  {column.render(row)}
                </span>
              </td>
            ))}
            {actions && (
              <td role="cell" className="col-span-2 md:table-cell md:px-4 md:py-1.5">
                <div className="flex flex-wrap items-center gap-1 max-md:-ml-3 md:justify-end xl:flex-nowrap">
                  {actions(row)}
                </div>
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

interface PaginationProps {
  page: number;
  totalPages: number;
  count: number;
  onChange: (page: number) => void;
}

export function Pagination({ page, totalPages, count, onChange }: PaginationProps) {
  const { t } = useTranslation();
  return (
    <nav
      aria-label={t('table.pagination')}
      className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 text-sm"
    >
      <span>{t('table.summary', { count, page, totalPages })}</span>
      {totalPages > 1 && (
        <div className="flex gap-2">
          <Button small variant="secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}>
            {t('table.previous')}
          </Button>
          <Button
            small
            variant="secondary"
            disabled={page >= totalPages}
            onClick={() => onChange(page + 1)}
          >
            {t('table.next')}
          </Button>
        </div>
      )}
    </nav>
  );
}
