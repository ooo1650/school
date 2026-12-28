import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { inputClass, useOptions, type Option, type OptionSource } from './fields';

interface Props {
  label: string;
  value: string;
  onChange: (value: string) => void;
  source?: OptionSource;
  options?: Option[];
  disabled?: boolean;
  /** What an empty choice means, such as "All classes". */
  emptyLabel?: string;
}

/** A labelled drop-down outside a form, for choosing what a page shows. */
export function Picker({ label, value, onChange, source, options, disabled, emptyLabel }: Props) {
  const { t } = useTranslation();
  const id = useId();
  const loaded = useOptions(disabled ? undefined : source);
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <select
        id={id}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className={`${inputClass} disabled:bg-slate-100`}
      >
        <option value="">
          {loaded.isLoading ? t('state.loading') : (emptyLabel ?? t('form.choose'))}
        </option>
        {(options ?? loaded.options ?? []).map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {loaded.isError && (
        <span role="alert" className="text-sm text-red-700">
          {t('state.optionsError')}
        </span>
      )}
    </div>
  );
}
