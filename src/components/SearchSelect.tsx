import { useQuery } from '@tanstack/react-query';
import { useEffect, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api, type Page } from '@/lib/api';
import { inputClass, type OptionSource } from './fields';

interface Props {
  id: string;
  source: OptionSource;
  value: string;
  onChange: (id: string) => void;
  onBlur?: () => void;
  invalid?: boolean;
  describedBy?: string;
}

/** Finds one record by typing part of its name. For lists too long for a drop-down. */
export function SearchSelect({ id, source, value, onChange, onBlur, invalid, describedBy }: Props) {
  const { t } = useTranslation();
  const listId = useId();
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  useEffect(() => {
    const timer = setTimeout(() => setSearch(text), 250);
    return () => clearTimeout(timer);
  }, [text]);

  const query = useQuery({
    queryKey: ['options', source.endpoint, source.params, 'search', search],
    queryFn: () =>
      api.get<Page<{ id: number }>>(source.endpoint, { ...source.params, search, page_size: 8 }),
    enabled: open,
  });
  const rows = (query.data?.results ?? []).map((row) => ({
    id: String(row.id),
    label: source.label(row),
  }));
  const choose = (row: { id: string; label: string }) => {
    setText(row.label);
    onChange(row.id);
    setOpen(false);
  };
  const type = (next: string) => {
    setText(next);
    setOpen(true);
    setActive(0);
    if (value) onChange('');
  };
  const keys = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape' && open) {
      // Close the list, not the dialog around it.
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setOpen(true);
      const step = event.key === 'ArrowDown' ? 1 : -1;
      if (rows.length) setActive((active + step + rows.length) % rows.length);
    } else if (event.key === 'Enter' && open && rows[active]) {
      event.preventDefault();
      choose(rows[active]);
    }
  };

  return (
    <div className="relative">
      <input
        id={id}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && rows[active] ? `${listId}-${active}` : undefined}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        autoComplete="off"
        placeholder={t('form.typeToSearch')}
        value={text}
        onChange={(event) => type(event.target.value)}
        onFocus={() => !value && setOpen(true)}
        onBlur={() => {
          setOpen(false);
          onBlur?.();
        }}
        onKeyDown={keys}
        className={inputClass}
      />
      {open && (
        <ul
          id={listId}
          role="listbox"
          className="absolute inset-x-0 top-full z-20 mt-1 max-h-64 overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg"
        >
          {rows.map((row, index) => (
            <li
              key={row.id}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === active}
              // Before blur, so the click isn't lost when the input closes the list.
              onPointerDown={(event) => {
                event.preventDefault();
                choose(row);
              }}
              className={`flex min-h-10 cursor-pointer items-center rounded-md px-3 hover:bg-slate-100 ${index === active ? 'bg-brand-100' : ''}`}
            >
              {row.label}
            </li>
          ))}
          {!rows.length && (
            <li className="px-3 py-2 text-slate-600">
              {t(
                query.isError
                  ? 'state.optionsError'
                  : query.isPending
                    ? 'state.loading'
                    : 'form.noneFound',
              )}
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
