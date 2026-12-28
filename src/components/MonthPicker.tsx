import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { now } from '@/demo/clock';
import { recentMonths, type Span } from '@/lib/dates';
import { useSession } from '@/lib/session';
import { Picker } from './Picker';

/** The last twelve months of the school's own calendar. Starts on the current one. */
export function useMonth() {
  const { school } = useSession();
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: school?.timezone }).format(now());
  const months = recentMonths(today, school?.date_display ?? 'AD');
  const [start, setStart] = useState(months[0]!.start);
  const month: Span = months.find((m) => m.start === start) ?? months[0]!;
  return { months, month, setStart };
}

export function MonthPicker({ months, month, setStart }: ReturnType<typeof useMonth>) {
  const { t } = useTranslation();
  return (
    <Picker
      label={t('date.month')}
      value={month.start}
      options={months.map((m) => ({ value: m.start, label: m.label }))}
      onChange={(value) => value && setStart(value)}
    />
  );
}
