import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Icon } from '@/components/Icon';
import { itemsOn, KINDS, shortTime, type CalendarItem } from '@/features/calendar/model';
import { api } from '@/lib/api';
import { useMoney } from '@/lib/session';

export const cardClass = 'rounded-xl border border-slate-200 bg-white p-5';

/** Attendance as the register shows it: one square per student. */
export function Register({ all, marked, absent }: { all: number; marked: number; absent: number }) {
  const { t } = useTranslation();
  const here = marked - absent;
  return (
    <section className={cardClass}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-xl font-semibold">{t('dashboard.register')}</h2>
        <Link to="/attendance" className="rounded font-medium text-brand-700 underline">
          {t('dashboard.registerOpen')}
        </Link>
      </div>
      <p className="mt-2 font-display text-4xl leading-none font-bold tabular-nums">
        {marked ? t('dashboard.registerCount', { here, all }) : t('dashboard.registerNone')}
      </p>
      {absent > 0 && (
        <p className="mt-1 font-medium text-red-700">
          {t('dashboard.registerAbsent', { count: absent })}
        </p>
      )}
      <div aria-hidden="true" className="mt-4 flex flex-wrap gap-1.5">
        {Array.from({ length: Math.min(all, 60) }, (_, index) => (
          <span
            key={index}
            className={`size-5 rounded-[4px] ${
              index < here
                ? 'bg-brand-600'
                : index < marked
                  ? 'bg-red-600'
                  : 'border border-slate-300 bg-white'
            }`}
          />
        ))}
      </div>
    </section>
  );
}

/** Money in against money still owed, to scale. */
export function FeesBar({ paid, owed, overdue }: { paid: number; owed: number; overdue: number }) {
  const { t } = useTranslation();
  const money = useMoney();
  const parts = [
    {
      label: t('card.collected_this_month'),
      value: paid,
      tone: 'bg-brand-600',
      to: '/fees/payments',
    },
    {
      label: t('dashboard.notDue'),
      value: owed - overdue,
      tone: 'bg-marigold',
      to: '/fees?owing=true',
    },
    { label: t('card.fees_overdue'), value: overdue, tone: 'bg-red-600', to: '/fees?overdue=true' },
  ];
  const total = Math.max(paid + owed, 1);
  return (
    <section className={cardClass}>
      <h2 className="font-display text-xl font-semibold">{t('dashboard.fees')}</h2>
      <div aria-hidden="true" className="mt-4 flex h-5 gap-1">
        {parts.map(({ label, value, tone }) => (
          <span
            key={label}
            className={`rounded-[4px] ${tone}`}
            style={{ width: `${(Math.max(value, 0) / total) * 100}%` }}
          />
        ))}
      </div>
      <dl className="mt-4 divide-y divide-slate-200">
        {parts.map(({ label, value, tone, to }) => (
          <div key={label} className="relative flex items-center gap-3 py-2 hover:text-brand-800">
            <span aria-hidden="true" className={`size-3 rounded-[3px] ${tone}`} />
            <dt className="flex-1">{label}</dt>
            <dd className="font-display text-xl font-semibold tabular-nums">
              <Link to={to} className="after:absolute after:inset-0">
                {money(String(value))}
              </Link>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Today's lessons, events and to-dos in order, as in a school diary. */
export function Today({ day }: { day: string }) {
  const { t } = useTranslation();
  const query = useQuery({
    queryKey: ['resource', 'today', day],
    queryFn: () => api.get<CalendarItem[]>('/calendar/', { start: day, end: day }),
  });
  if (!query.data) return null;
  const items = itemsOn(query.data, day).sort((a, b) =>
    (a.start_time ?? '99').localeCompare(b.start_time ?? '99'),
  );
  return (
    <section className={cardClass}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-xl font-semibold">{t('dashboard.today')}</h2>
        <Link to="/calendar" className="rounded font-medium text-brand-700 underline">
          {t('dashboard.calendar')}
        </Link>
      </div>
      {!items.length && <p className="mt-3 text-slate-600">{t('dashboard.todayNone')}</p>}
      <ul className="mt-2 divide-y divide-slate-200">
        {items.map((item) => (
          <li key={`${item.kind}-${item.id}`} className="flex items-start gap-4 py-2.5">
            <span className="w-14 shrink-0 text-slate-600 tabular-nums">
              {item.start_time ? shortTime(item.start_time) : t('dashboard.allDay')}
            </span>
            <span className="min-w-0 flex-1">
              <span className={`block font-medium ${item.done ? 'line-through' : ''}`}>
                {item.title}
              </span>
              {item.detail && (
                <span className="line-clamp-1 text-sm text-slate-600">{item.detail}</span>
              )}
            </span>
            <span
              className={`flex items-center gap-1.5 rounded-md px-2 py-0.5 text-sm ${KINDS[item.kind].chip}`}
            >
              <Icon name={KINDS[item.kind].icon} className="size-3.5" />
              {t(`calendar.one.${item.kind}`)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
