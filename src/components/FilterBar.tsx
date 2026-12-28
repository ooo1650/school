import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from './Icon';
import { inputClass, useOptions, type Option, type OptionSource } from './fields';

export interface FilterDef {
  name: string;
  label: string;
  options?: Option[];
  source?: OptionSource;
}

interface Props {
  search?: string;
  filters: FilterDef[];
  values: Record<string, string>;
  onChange: (name: string, value: string) => void;
}

function FilterSelect({
  filter,
  value,
  onChange,
}: {
  filter: FilterDef;
  value: string;
  onChange: (value: string) => void;
}) {
  const { t } = useTranslation();
  const id = useId();
  const { options } = useOptions(filter.source);
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {filter.label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={inputClass}
      >
        <option value="">{t('table.all')}</option>
        {(filter.options ?? options ?? []).map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function FilterBar({ search, filters, values, onChange }: Props) {
  const { t } = useTranslation();
  const id = useId();
  const filtersId = useId();
  const [open, setOpen] = useState(false);
  const active = filters.filter((filter) => values[filter.name]).length;
  const [text, setText] = useState(search ?? '');
  const latest = useRef(onChange);
  useEffect(() => {
    latest.current = onChange;
  });

  useEffect(() => {
    if (search === undefined || text === search) return;
    const timer = setTimeout(() => latest.current('search', text), 300);
    return () => clearTimeout(timer);
  }, [text, search]);

  return (
    <div
      role="search"
      className="grid gap-3 border-b border-slate-200 p-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      {search !== undefined && (
        <div className="flex flex-col gap-1">
          <label htmlFor={id} className="text-sm font-medium">
            {t('table.search')}
          </label>
          <input
            id={id}
            type="search"
            value={text}
            onChange={(event) => setText(event.target.value)}
            className={inputClass}
          />
        </div>
      )}
      {/* On phones the filters wait behind a button, so the records themselves are in view. */}
      {filters.length > 0 && (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={filtersId}
          onClick={() => setOpen(!open)}
          className="flex min-h-11 items-center justify-between rounded-lg px-1 font-medium text-brand-800 sm:hidden"
        >
          {active ? t('table.filtersOn', { count: active }) : t('table.filters')}
          <Icon name={open ? 'up' : 'down'} />
        </button>
      )}
      <div id={filtersId} className={`${open ? 'grid gap-3' : 'hidden'} sm:contents`}>
        {filters.map((filter) => (
          <FilterSelect
            key={filter.name}
            filter={filter}
            value={values[filter.name] ?? ''}
            onChange={(value) => onChange(filter.name, value)}
          />
        ))}
      </div>
    </div>
  );
}
