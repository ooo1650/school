import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BS_MONTHS, formatDate, fromBS, splitBS } from '@/lib/dates';
import { useSessionContext } from '@/lib/session';

interface Props {
  id: string;
  label: string;
  /** AD, as YYYY-MM-DD. Empty when nothing is chosen. */
  value: string;
  onChange: (iso: string) => void;
  onBlur?: () => void;
  invalid?: boolean;
  describedBy?: string;
}

const boxClass =
  'min-h-11 w-full min-w-0 rounded-lg border border-slate-400 bg-white px-2 aria-invalid:border-red-700';

/** Asks for a date in the school's own calendar and always hands back AD. */
export function DateInput({ id, label, value, onChange, onBlur, invalid, describedBy }: Props) {
  const { t } = useTranslation();
  const { session } = useSessionContext();
  const saved = splitBS(value);
  const [draft, setDraft] = useState({
    day: String(saved?.day ?? ''),
    month: String(saved?.month ?? ''),
    year: String(saved?.year ?? ''),
  });
  const shared = { 'aria-invalid': invalid, 'aria-describedby': describedBy };

  if (session?.school?.date_display !== 'BS')
    return (
      <input
        id={id}
        type="date"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        className={`${boxClass} px-3`}
        {...shared}
      />
    );

  // The boxes follow the value when it's set from outside, but keep a half-typed date.
  const shown = saved
    ? { day: String(saved.day), month: String(saved.month), year: String(saved.year) }
    : draft;
  const change = (patch: Partial<typeof draft>) => {
    const next = { ...shown, ...patch };
    setDraft(next);
    const complete = next.day && next.month && /^\d{4}$/.test(next.year);
    const iso = complete
      ? fromBS({ day: Number(next.day), month: Number(next.month), year: Number(next.year) })
      : null;
    onChange(iso ?? '');
  };
  const impossible = !value && draft.day && draft.month && /^\d{4}$/.test(draft.year);

  return (
    <div
      role="group"
      aria-label={label}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) onBlur?.();
      }}
    >
      <div className="grid grid-cols-[4rem_1fr_5rem] gap-2">
        <input
          id={id}
          inputMode="numeric"
          autoComplete="off"
          maxLength={2}
          placeholder={t('date.day')}
          aria-label={t('date.day')}
          value={shown.day}
          onChange={(event) => change({ day: event.target.value.replace(/\D/g, '') })}
          className={boxClass}
          {...shared}
        />
        <select
          aria-label={t('date.month')}
          value={shown.month}
          onChange={(event) => change({ month: event.target.value })}
          className={boxClass}
          {...shared}
        >
          <option value="">{t('date.month')}</option>
          {BS_MONTHS.map((name, index) => (
            <option key={name} value={index + 1}>
              {name}
            </option>
          ))}
        </select>
        <input
          inputMode="numeric"
          autoComplete="off"
          maxLength={4}
          placeholder={t('date.year')}
          aria-label={t('date.year')}
          value={shown.year}
          onChange={(event) => change({ year: event.target.value.replace(/\D/g, '') })}
          className={boxClass}
          {...shared}
        />
      </div>
      <p className="mt-1 min-h-5 text-sm text-slate-600" aria-live="polite">
        {value && t('date.inAd', { date: formatDate(value, 'AD') })}
        {impossible && <span className="text-red-700">{t('date.impossible')}</span>}
      </p>
    </div>
  );
}
