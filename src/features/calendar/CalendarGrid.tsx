import { useTranslation } from 'react-i18next';
import { Icon } from '@/components/Icon';
import { splitBS, weekdayOf } from '@/lib/dates';
import { useDates, useSession } from '@/lib/session';
import { itemsOn, KINDS, shortTime, type CalendarItem } from './model';

/** What fits in a month's square before "+2 more". */
const FITS = 3;

function Chip({ item, wide }: { item: CalendarItem; wide: boolean }) {
  const kind = KINDS[item.kind];
  return (
    <span
      className={`flex items-start gap-1 rounded px-1 py-0.5 text-left text-xs leading-4 ${kind.chip}`}
    >
      <Icon name={kind.icon} className="mt-0.5 size-3" />
      <span
        className={`min-w-0 ${wide ? 'break-words' : 'truncate'} ${item.done ? 'line-through' : ''}`}
      >
        {wide && item.start_time && (
          <span className="block tabular-nums">{shortTime(item.start_time)}</span>
        )}
        {item.title}
      </span>
    </span>
  );
}

interface Props {
  label: string;
  weeks: string[][];
  items: CalendarItem[];
  /** The month's first and last day. Days outside it are dimmed. */
  within?: { start: string; end: string };
  selected: string;
  today: string;
  onSelect: (day: string) => void;
}

export function CalendarGrid({ label, weeks, items, within, selected, today, onSelect }: Props) {
  return (
    <table className="w-full table-fixed border-collapse">
      <caption className="sr-only">{label}</caption>
      <Weekdays />
      <tbody>
        {weeks.map((week) => (
          <tr key={week[0]}>
            {week.map((day) => (
              <Day
                key={day}
                day={day}
                items={itemsOn(items, day)}
                month={!!within}
                outside={!!within && (day < within.start || day > within.end)}
                selected={day === selected}
                today={day === today}
                onSelect={onSelect}
              />
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Weekdays() {
  const { t } = useTranslation();
  return (
    <thead>
      <tr className="bg-slate-50">
        {[7, 1, 2, 3, 4, 5, 6].map((weekday) => (
          <th
            key={weekday}
            scope="col"
            className="border-b border-slate-200 py-2 text-sm font-medium text-slate-700"
          >
            <span className="sr-only md:not-sr-only">{t(`weekday.${weekday}`)}</span>
            <span aria-hidden="true" className="md:hidden">
              {t(`weekday.${weekday}`).slice(0, 2)}
            </span>
          </th>
        ))}
      </tr>
    </thead>
  );
}

interface DayProps {
  day: string;
  items: CalendarItem[];
  month: boolean;
  outside: boolean;
  selected: boolean;
  today: boolean;
  onSelect: (day: string) => void;
}

function Day({ day, items, month, outside, selected, today, onSelect }: DayProps) {
  const { t } = useTranslation();
  const dates = useDates();
  const daysOff = useSession().school?.weekly_days_off ?? [];
  const closed =
    daysOff.includes(weekdayOf(day) || 7) || items.some((item) => item.kind === 'holiday');
  const adDay = Number(day.slice(8));
  const bs = dates.display === 'BS' ? splitBS(day) : null;

  // A month's square has no room for a full school day of lessons, so they become one line.
  const lessons = month ? items.filter((item) => item.kind === 'lesson') : [];
  const listed = month ? items.filter((item) => item.kind !== 'lesson') : items;
  const room = FITS - (lessons.length ? 1 : 0);
  const shown = month && listed.length > room ? listed.slice(0, room - 1) : listed;
  const hidden = listed.length - shown.length;
  const kinds = [...new Set(items.map((item) => item.kind))];

  return (
    <td
      className={`relative border border-slate-200 p-0 align-top first:border-l-0 last:border-r-0 ${closed ? 'bg-slate-50' : ''}`}
    >
      <button
        type="button"
        aria-pressed={selected}
        aria-current={today ? 'date' : undefined}
        aria-label={[
          dates.date(day),
          closed && t('calendar.closed'),
          items.length > 0 && t('calendar.items', { count: items.length }),
        ]
          .filter(Boolean)
          .join(', ')}
        onClick={() => onSelect(day)}
        className={`flex w-full flex-col gap-1 p-1 transition-colors duration-100 hover:bg-brand-50 focus-visible:-outline-offset-2 ${month ? 'min-h-14 md:min-h-28' : 'min-h-14 md:min-h-72'} ${selected ? 'bg-brand-50 ring-2 ring-brand-600 ring-inset' : ''}`}
      >
        <span className="flex w-full items-center justify-center gap-1 md:justify-end">
          {bs && <span className="hidden text-xs text-slate-600 md:inline">{adDay}</span>}
          <span
            className={`flex size-7 items-center justify-center rounded-full text-sm tabular-nums ${today ? 'bg-brand-700 font-semibold text-white' : outside ? 'text-slate-500' : closed ? 'font-medium text-red-700' : 'font-medium'}`}
          >
            {bs?.day ?? adDay}
          </span>
        </span>
        <span className="flex min-h-1.5 w-full flex-wrap justify-center gap-0.5 md:hidden">
          {kinds.map((kind) => (
            <span key={kind} className={`size-1.5 rounded-full ${KINDS[kind].dot}`} />
          ))}
        </span>
        <span className="hidden w-full flex-col gap-1 md:flex">
          {shown.map((item) => (
            <Chip key={`${item.kind}-${item.id}`} item={item} wide={!month} />
          ))}
          {hidden > 0 && (
            <span className="px-1 text-left text-xs text-slate-700">
              {t('calendar.more', { count: hidden })}
            </span>
          )}
          {lessons.length > 0 && (
            <Chip
              item={{ ...lessons[0]!, title: t('calendar.lessons', { count: lessons.length }) }}
              wide={false}
            />
          )}
        </span>
      </button>
    </td>
  );
}
