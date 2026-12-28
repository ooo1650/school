import { useQuery } from '@tanstack/react-query';
import { useEffect, useId, type ReactNode } from 'react';
import { Controller, useFormContext, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { listAll, type Params } from '@/lib/api';
import { DateInput } from './DateInput';
import { SearchSelect } from './SearchSelect';

export interface Option {
  value: string;
  label: string;
}

export interface OptionSource {
  endpoint: string;
  params?: Params;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- rows differ per endpoint
  label: (row: any) => string;
  /** The record most people want, chosen for them in an empty required field. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- rows differ per endpoint
  preselect?: (row: any) => boolean;
}

export interface FieldDef {
  name: string;
  label: string;
  type?:
    | 'text'
    | 'email'
    | 'tel'
    | 'password'
    | 'number'
    | 'date'
    | 'time'
    | 'textarea'
    | 'file'
    | 'checkbox'
    | 'select'
    /** Finds a record by typing. For long lists, such as students. */
    | 'search'
    | 'checklist';
  options?: Option[];
  source?: OptionSource;
  help?: string;
  autoComplete?: string;
  optional?: boolean;
}

export function useOptions(source?: OptionSource) {
  const query = useQuery({
    queryKey: ['options', source?.endpoint, source?.params],
    queryFn: () => listAll<{ id: number }>(source!.endpoint, source!.params),
    enabled: !!source,
  });
  return {
    ...query,
    options: query.data?.map((row) => ({ value: String(row.id), label: source!.label(row) })),
    preselected: source?.preselect && query.data?.find(source.preselect)?.id,
  };
}

export const inputClass =
  'min-h-11 w-full rounded-xl border border-slate-400 bg-white px-3 aria-invalid:border-red-700';

/** One labelled input inside a form. Errors and help are linked for screen readers. */
export function FormField(field: FieldDef) {
  const { t } = useTranslation();
  const id = useId();
  const { register, formState, getValues, setValue, control: form } = useFormContext();
  const value: unknown = useWatch({ name: field.name });
  const loaded = useOptions(field.type === 'search' ? undefined : field.source);
  const options = field.options ?? loaded.options ?? [];
  const preselected = field.optional ? undefined : loaded.preselected;
  useEffect(() => {
    if (preselected && !getValues(field.name))
      setValue(field.name, String(preselected), { shouldValidate: true });
  }, [preselected, field.name, getValues, setValue]);

  const raw = formState.errors[field.name]?.message;
  // Our own messages are translation keys; the server's are already sentences.
  const error =
    typeof raw === 'string' ? (raw.startsWith('validation.') ? t(raw) : raw) : undefined;
  const described =
    [error && `${id}-error`, field.help && `${id}-help`].filter(Boolean).join(' ') || undefined;
  const common = {
    id,
    'aria-invalid': !!error,
    'aria-describedby': described,
    ...register(field.name),
  };

  const notes = (
    <>
      {field.help && (
        <span id={`${id}-help`} className="text-sm text-slate-600">
          {field.help}
        </span>
      )}
      {loaded.isError && (
        <span role="alert" className="text-sm text-red-700">
          {t('state.optionsError')}
        </span>
      )}
      {error && (
        <span id={`${id}-error`} role="alert" className="text-sm text-red-700">
          {error}
        </span>
      )}
    </>
  );

  if (field.type === 'checkbox') {
    return (
      <div className="flex flex-col gap-1">
        <label className="flex min-h-11 items-center gap-3">
          <input type="checkbox" className="size-5 accent-brand-700" {...common} />
          {field.label}
        </label>
        {notes}
      </div>
    );
  }

  if (field.type === 'checklist') {
    return (
      <fieldset aria-describedby={described}>
        <legend className="font-medium">{field.label}</legend>
        <div className="mt-1 grid gap-x-4 sm:grid-cols-2">
          {options.map((option) => (
            <label key={option.value} className="flex min-h-11 items-center gap-3">
              <input
                type="checkbox"
                value={option.value}
                className="size-5 accent-brand-700"
                {...register(field.name)}
              />
              {option.label}
            </label>
          ))}
        </div>
        {notes}
      </fieldset>
    );
  }

  let control: ReactNode;
  if (field.type === 'select') {
    const selected = typeof value === 'string' ? value : '';
    // An edited record may use a choice that has since been archived. Keep it visible.
    const missing =
      selected && loaded.options && !options.some((option) => option.value === selected);
    control = (
      // Controlled, so the saved value still shows when the choices load after the form opens.
      <select className={inputClass} {...common} value={selected}>
        <option value="">{t(loaded.isLoading ? 'state.loading' : 'form.choose')}</option>
        {missing && <option value={selected}>{t('form.archivedChoice')}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    );
  } else if (field.type === 'date' || field.type === 'search') {
    control = (
      <Controller
        name={field.name}
        control={form}
        render={({ field: input }) => {
          const props = {
            id,
            value: typeof input.value === 'string' ? input.value : '',
            onChange: input.onChange,
            onBlur: input.onBlur,
            invalid: !!error,
            describedBy: described,
          };
          return field.type === 'date' ? (
            <DateInput label={field.label} {...props} />
          ) : (
            <SearchSelect source={field.source!} {...props} />
          );
        }}
      />
    );
  } else if (field.type === 'file') {
    control = (
      <Controller
        name={field.name}
        control={form}
        render={({ field: input }) => (
          <input
            id={id}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,.webp"
            aria-invalid={!!error}
            aria-describedby={described}
            onBlur={input.onBlur}
            onChange={(event) => input.onChange(event.target.files?.[0] ?? null)}
          />
        )}
      />
    );
  } else if (field.type === 'textarea') {
    control = <textarea rows={4} className={`${inputClass} py-2`} {...common} />;
  } else {
    control = (
      <input
        type={field.type === 'number' ? 'text' : (field.type ?? 'text')}
        inputMode={field.type === 'number' ? 'decimal' : undefined}
        autoComplete={field.autoComplete ?? 'off'}
        className={inputClass}
        {...common}
      />
    );
  }
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="font-medium">
        {field.label}
        {field.optional && (
          <span className="font-normal text-slate-600"> ({t('form.optional')})</span>
        )}
      </label>
      {control}
      {notes}
    </div>
  );
}
