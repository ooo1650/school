import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from './Button';
import { Icon } from './Icon';
import { inputClass, useOptions, type Option, type OptionSource } from './fields';
import { Sheet } from './Sheet';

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

  const selects = filters.map((filter) => (
    <FilterSelect
      key={filter.name}
      filter={filter}
      value={values[filter.name] ?? ''}
      onChange={(value) => onChange(filter.name, value)}
    />
  ));

  return (
    <div
      role="search"
      className="flex gap-2 border-b border-slate-200 px-4 py-3 sm:grid sm:grid-cols-2 sm:gap-3 sm:py-4 lg:grid-cols-4"
    >
      {search !== undefined && (
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <label htmlFor={id} className="text-sm font-medium max-sm:sr-only">
            {t('table.search')}
          </label>
          <div className="relative">
            <Icon
              name="search"
              className="pointer-events-none absolute top-3.5 left-3.5 size-4 text-slate-500"
            />
            <input
              id={id}
              type="search"
              enterKeyHint="search"
              value={text}
              placeholder={t('table.search')}
              onChange={(event) => setText(event.target.value)}
              className={`${inputClass} pl-10 max-sm:border-transparent sm:placeholder:text-transparent max-sm:bg-slate-100`}
            />
          </div>
        </div>
      )}
      {/* On phones the filters wait in a sheet, so the records themselves are in view. */}
      {filters.length > 0 && (
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
          className={`flex min-h-11 items-center gap-2 rounded-xl px-3.5 font-medium sm:hidden ${active ? 'bg-brand-100 text-brand-900' : 'bg-slate-100 text-slate-700'}`}
        >
          <Icon name="settings" className="size-4" />
          {active ? t('table.filtersOn', { count: active }) : t('table.filters')}
        </button>
      )}
      <div className="hidden sm:contents">{selects}</div>
      {open && (
        <Sheet title={t('table.filters')} onClose={() => setOpen(false)}>
          {(close) => (
            <div className="flex flex-col gap-4 pt-2">
              {selects}
              <Button onClick={close}>{t('table.showResults')}</Button>
            </div>
          )}
        </Sheet>
      )}
    </div>
  );
}
