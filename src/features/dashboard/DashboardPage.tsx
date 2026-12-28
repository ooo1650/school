import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Icon, type IconName } from '@/components/Icon';
import { BookCover, BookLabel } from '@/components/BookCover';
import { ErrorState, LoadingState } from '@/components/states';
import type { Notice } from '@/features/communication/NoticesPage';
import { actionLabel, type AuditEntry } from '@/features/audit/actions';
import { todayIn } from '@/features/shared';
import { api, type Page } from '@/lib/api';
import { isPositive } from '@/lib/money';
import { useCan, useDates, useMoney, useSession } from '@/lib/session';
import { cardClass, FeesBar, Register, Today } from './Overview';

interface Dashboard {
  role: string;
  academic_year: string | null;
  cards: { key: string; value: string | number; kind?: 'number' | 'money' }[];
  recent_activity: AuditEntry[];
  upcoming_holidays: { id: number; name: string; start_date: string; end_date: string }[];
}

/** Where each figure is explained. */
const LINKS: Record<string, string> = {
  students: '/students',
  my_students: '/students',
  children: '/students',
  active_users: '/users',
  classes: '/academics/classes',
  sections: '/academics/sections',
  subjects: '/academics/subjects',
  fees_outstanding: '/fees?owing=true',
  fees_overdue: '/fees?overdue=true',
  collected_this_month: '/fees/payments',
  fees_due: '/fees',
  absent_today: '/attendance',
  marked_today: '/attendance',
  tasks_due: '/calendar',
  books_out: '/library/loans?state=out',
  books_overdue: '/library/loans?state=overdue',
};
/** Figures that rarely change go after the ones people check each day. */
const SETUP = new Set(['active_users', 'teachers', 'classes', 'sections', 'subjects']);
const URGENT = new Set(['fees_overdue', 'absent_today', 'books_overdue']);

const ACTIONS: { permission: string; to: string; label: string; icon: IconName }[] = [
  {
    permission: 'attendance.mark',
    to: '/attendance',
    label: 'dashboard.takeAttendance',
    icon: 'check',
  },
  { permission: 'fees.manage', to: '/fees', label: 'fees.recordPayment', icon: 'money' },
  { permission: 'homework.manage', to: '/homework', label: 'homework.add', icon: 'book' },
  { permission: 'library.manage', to: '/library/loans', label: 'library.lend', icon: 'book' },
  { permission: 'communication.manage', to: '/notices', label: 'notices.add', icon: 'message' },
  { permission: 'accounting.manage', to: '/accounts', label: 'accounts.summary', icon: 'chart' },
  // For families, who come to look things up.
  { permission: 'homework.view', to: '/homework', label: 'nav.homework', icon: 'book' },
  { permission: 'exams.view', to: '/exams/results', label: 'nav.results', icon: 'chart' },
  { permission: 'timetable.view', to: '/timetable', label: 'nav.timetable', icon: 'calendar' },
  { permission: 'fees.view', to: '/fees', label: 'nav.balances', icon: 'money' },
];

/** The jobs people open the app for, on the cover before any figures. */
function QuickActions() {
  const { t } = useTranslation();
  const can = useCan();
  const shown = ACTIONS.filter(({ permission }) => can({ permission, scope: 'school' }))
    // Someone who both sees and manages homework needs one way in, not two.
    .filter((action, index, all) => all.findIndex(({ to }) => to === action.to) === index)
    .slice(0, 4);
  if (!shown.length) return null;
  return (
    <ul className="grid flex-1 content-center gap-x-8 sm:grid-cols-2">
      {shown.map((action) => (
        <li key={action.to} className="border-b border-brand-600">
          <Link
            to={action.to}
            className="group flex min-h-14 items-center gap-3 rounded-md px-2 text-lg leading-tight font-medium outline-white transition-colors duration-100 hover:bg-brand-800"
          >
            <Icon name={action.icon} />
            <span className="flex-1">{t(action.label)}</span>
            <Icon
              name="chevron"
              className="size-4 transition-transform duration-150 ease-enter group-hover:translate-x-1"
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}

function LatestNotices() {
  const { t } = useTranslation();
  const dates = useDates();
  const query = useQuery({
    queryKey: ['resource', '/notices/', 'latest'],
    queryFn: () => api.get<Page<Notice>>('/notices/', { page_size: 3 }),
  });
  if (!query.data?.results.length) return null;
  return (
    <section className={cardClass}>
      <h2 className="font-display text-xl font-semibold">
        <Link to="/notices" className="rounded hover:underline">
          {t('nav.notices')}
        </Link>
      </h2>
      <ul className="mt-2 divide-y divide-slate-200">
        {query.data.results.map((notice) => (
          <li key={notice.id} className="py-3">
            <p className="font-medium">{notice.title}</p>
            <p className="line-clamp-2 text-slate-700">{notice.body}</p>
            <p className="text-sm text-slate-600">{dates.date(notice.created_at)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function DashboardPage() {
  const { t } = useTranslation();
  const session = useSession();
  const dates = useDates();
  const money = useMoney();
  const can = useCan();
  const [role, setRole] = useState(session.roles[0] ?? '');
  useEffect(() => {
    document.title = `${t('dashboard.title')} · ${t('app.name')}`;
  }, [t]);
  const query = useQuery({
    queryKey: ['dashboard', role],
    queryFn: () => api.get<Dashboard>('/dashboard/', { role }),
  });
  const data = query.data;
  const today = todayIn(session.school?.timezone);
  const figure = (key: string) => {
    const card = data?.cards.find((item) => item.key === key);
    return card && Number(card.value);
  };
  const everyone = figure('students') ?? figure('my_students');
  const marked = figure('marked_today');
  const collected = figure('collected_this_month');
  // Figures with a drawing of their own aren't repeated in the list.
  const drawn = [
    ...(everyone && marked !== undefined ? ['marked_today', 'absent_today'] : []),
    ...(collected !== undefined
      ? ['collected_this_month', 'fees_outstanding', 'fees_overdue']
      : []),
  ];
  const drawings = [
    !!everyone && marked !== undefined && (
      <Register
        key="register"
        all={everyone}
        marked={marked}
        absent={figure('absent_today') ?? 0}
      />
    ),
    collected !== undefined && (
      <FeesBar
        key="fees"
        paid={collected}
        owed={figure('fees_outstanding') ?? 0}
        overdue={figure('fees_overdue') ?? 0}
      />
    ),
  ].filter((drawing) => !!drawing);
  const cards = data?.cards
    .filter((card) => !drawn.includes(card.key))
    .sort((a, b) => Number(SETUP.has(a.key)) - Number(SETUP.has(b.key)));

  return (
    <>
      <h1 className="sr-only">{t('dashboard.title')}</h1>
      <BookCover className="mb-6 flex flex-col gap-6 py-6 pr-5 pl-10 [--spine:1.25rem] sm:pr-8 sm:pl-14 lg:flex-row lg:gap-12">
        <div className="lg:w-[26rem]">
          <BookLabel
            items={[
              [t('dashboard.name'), session.user.full_name],
              [t('dashboard.school'), session.school?.name ?? t('app.platform')],
              [
                t('dashboard.role'),
                session.roles.length > 1 ? (
                  <select
                    aria-label={t('dashboard.viewAs')}
                    value={role}
                    onChange={(event) => setRole(event.target.value)}
                    className="-ml-1 rounded bg-white font-display font-semibold"
                  >
                    {session.roles.map((code) => (
                      <option key={code} value={code}>
                        {t(`role.${code}`)}
                      </option>
                    ))}
                  </select>
                ) : (
                  t(`role.${role}`)
                ),
              ],
              [t('dashboard.date'), dates.date(today)],
            ]}
          />
        </div>
        <QuickActions />
      </BookCover>
      {query.isPending && <LoadingState />}
      {query.isError && <ErrorState error={query.error} onRetry={() => void query.refetch()} />}
      {data && (
        <div className="flex flex-col gap-6">
          {drawings.length > 1 && <div className="grid gap-6 lg:grid-cols-2">{drawings}</div>}
          {!!cards?.length && (
            <dl className="flex flex-wrap gap-x-10 gap-y-5 px-1">
              {cards.map((card) => {
                const link = LINKS[card.key];
                const urgent = URGENT.has(card.key) && isPositive(String(card.value));
                const shown = card.kind === 'money' ? money(String(card.value)) : card.value;
                return (
                  <div key={card.key} className="relative flex flex-col-reverse">
                    <dt className={urgent ? 'text-red-800' : 'text-slate-600'}>
                      {t(`card.${card.key}`)}
                    </dt>
                    <dd
                      className={`font-display text-3xl leading-tight font-bold tabular-nums ${urgent ? 'text-red-700' : ''}`}
                    >
                      {link ? (
                        // Stretched over the label too, so there's a big target.
                        <Link
                          to={link}
                          className="decoration-2 underline-offset-4 after:absolute after:-inset-2 hover:underline"
                        >
                          {shown}
                        </Link>
                      ) : (
                        shown
                      )}
                    </dd>
                  </div>
                );
              })}
            </dl>
          )}
          <div className="grid items-start gap-6 lg:grid-cols-[2fr_1fr]">
            <div className="flex flex-col gap-6">
              {/* One drawing alone sits in the column, so no space is left beside it. */}
              {drawings.length === 1 && drawings}
              {session.school && <Today day={today} />}
              {data.recent_activity.length > 0 && (
                <section className={cardClass}>
                  <h2 className="font-display text-xl font-semibold">{t('dashboard.activity')}</h2>
                  <ul className="mt-2 divide-y divide-slate-200">
                    {data.recent_activity.slice(0, 6).map((entry) => (
                      <li key={entry.id} className="py-3">
                        <p className="break-words">
                          <span className="font-medium">{actionLabel(t, entry.action)}</span>{' '}
                          {entry.object_label}
                        </p>
                        <p className="text-sm text-slate-600">
                          {entry.actor_name ?? t('audit.system')},{' '}
                          {dates.dateTime(entry.created_at)}
                        </p>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
            {session.school && (
              <div className="flex flex-col gap-6">
                {can({ permission: 'communication.view' }) && <LatestNotices />}
                <section className={cardClass}>
                  <h2 className="font-display text-xl font-semibold">{t('dashboard.holidays')}</h2>
                  {data.upcoming_holidays.length === 0 ? (
                    <p className="mt-3 text-slate-600">{t('dashboard.noHolidays')}</p>
                  ) : (
                    <ul className="mt-2 divide-y divide-slate-200">
                      {data.upcoming_holidays.map((holiday) => (
                        <li key={holiday.id} className="py-3">
                          <p className="font-medium">{holiday.name}</p>
                          <p className="text-sm text-slate-600">
                            {dates.date(holiday.start_date)}
                            {holiday.end_date !== holiday.start_date &&
                              ` – ${dates.date(holiday.end_date)}`}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
