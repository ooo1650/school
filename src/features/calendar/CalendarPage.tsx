import { useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { Button } from '@/components/Button';
import { FormButton } from '@/components/FormButton';
import { Icon } from '@/components/Icon';
import { PageHeader } from '@/components/PageHeader';
import { ErrorState } from '@/components/states';
import { api } from '@/lib/api';
import { addDays, monthOf, weekdayOf } from '@/lib/dates';
import { useCan, useDates, useSession } from '@/lib/session';
import { eventForm } from '../communication/eventForm';
import { todayIn } from '../shared';
import { CalendarGrid } from './CalendarGrid';
import { DayPanel } from './DayPanel';
import {
  itemsOn,
  KIND_ORDER,
  KINDS,
  taskForm,
  weeksOf,
  type CalendarItem,
  type Kind,
} from './model';
import { TaskList } from './TaskList';

const isDay = (value: string | null): value is string =>
  !!value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));

/** Brings the chosen day's details into view where they sit below the calendar. */
function reveal(heading: HTMLElement | null) {
  if (!heading || heading.getBoundingClientRect().bottom <= window.innerHeight * 0.8) return;
  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  heading.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
}

export default function CalendarPage() {
  const { t } = useTranslation();
  const can = useCan();
  const dates = useDates();
  const today = todayIn(useSession().school?.timezone);
  const heading = useRef<HTMLHeadingElement>(null);
  const [hidden, setHidden] = useState<Kind[]>([]);

  // Kept in the address, so going back from a notice returns to the same day.
  const [params, setParams] = useSearchParams();
  const view = params.get('view') === 'week' ? 'week' : 'month';
  const asked = params.get('day');
  const day = isDay(asked) && monthOf(asked, dates.display) ? asked : today;
  const show = (next: { day?: string; view?: string }) =>
    setParams({ view, day, ...next }, { replace: true });

  const month = monthOf(day, dates.display)!;
  const sunday = addDays(day, -weekdayOf(day));
  const weeks = view === 'month' ? weeksOf(month.start, month.end) : weeksOf(day, day);
  const start = weeks[0]![0]!;
  const end = weeks.at(-1)![6]!;
  const label =
    view === 'month' ? month.label : `${dates.date(sunday)} – ${dates.date(addDays(sunday, 6))}`;

  /** The day to land on one month or week away. Today, when it's there. */
  const step = (by: 1 | -1) => {
    if (view === 'week') {
      const next = addDays(day, 7 * by);
      return monthOf(next, dates.display) && next;
    }
    const next = monthOf(day, dates.display, by);
    if (!next) return null;
    return next.start <= today && today <= next.end ? today : next.start;
  };

  const query = useQuery({
    queryKey: ['calendar', start, end],
    queryFn: () => api.get<CalendarItem[]>('/calendar/', { start, end }),
    // Other pages change what belongs here, so always check again on opening.
    staleTime: 0,
  });
  const kinds = KIND_ORDER.filter((kind) => {
    const { permission } = KINDS[kind];
    return !permission || can({ permission });
  });
  const items = (query.data ?? []).filter((item) => !hidden.includes(item.kind));

  const arrow = (by: 1 | -1) => {
    const target = step(by);
    const name = `${by < 0 ? 'previous' : 'next'}${view === 'month' ? 'Month' : 'Week'}`;
    return (
      <button
        type="button"
        aria-label={t(`calendar.${name}`)}
        disabled={!target}
        onClick={() => target && show({ day: target })}
        className="flex size-11 items-center justify-center rounded-lg hover:bg-slate-100 disabled:opacity-40"
      >
        <Icon name="chevron" className={by < 0 ? 'size-5 rotate-180' : 'size-5'} />
      </button>
    );
  };

  return (
    <>
      <PageHeader
        title={t('nav.calendar')}
        text={t('calendar.text')}
        action={
          <FormButton
            floating
            size="normal"
            variant="primary"
            label={t('tasks.add')}
            form={taskForm(t, { date: day })}
            onSubmit={(body) => api.post('/tasks/', body)}
          />
        }
      >
        {can({ permission: 'communication.manage' }) && (
          <FormButton
            size="normal"
            label={t('notices.addEvent')}
            form={eventForm(t, day)}
            onSubmit={(body) => api.post('/events/', body)}
          />
        )}
      </PageHeader>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <section aria-label={t('nav.calendar')} className="overflow-hidden card bleed">
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
            <div className="flex flex-wrap items-center gap-1 max-sm:w-full">
              {arrow(-1)}
              <h2 aria-live="polite" className="min-w-28 text-center sm:min-w-36 font-semibold">
                {label}
              </h2>
              {arrow(1)}
              <Button
                small
                variant="ghost"
                className="max-sm:ml-auto"
                onClick={() => show({ day: today })}
              >
                {t('calendar.today')}
              </Button>
            </div>
            <div
              role="group"
              aria-label={t('calendar.viewAs')}
              className="flex rounded-xl bg-slate-100 p-1 max-sm:w-full max-sm:*:flex-1"
            >
              {(['month', 'week'] as const).map((name) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={view === name}
                  onClick={() => show({ view: name })}
                  className={`min-h-10 rounded-lg px-4 text-sm font-medium ${view === name ? 'bg-white text-brand-800 shadow-sm' : 'text-slate-700 hover:text-slate-900'}`}
                >
                  {t(`calendar.${name}`)}
                </button>
              ))}
            </div>
          </div>
          <div
            role="group"
            aria-label={t('calendar.show')}
            className="swipe flex gap-x-1 border-b border-slate-200 px-3 pb-2 md:flex-wrap"
          >
            {kinds.map((kind) => {
              const on = !hidden.includes(kind);
              return (
                <button
                  key={kind}
                  type="button"
                  aria-pressed={on}
                  onClick={() =>
                    setHidden(on ? [...hidden, kind] : hidden.filter((k) => k !== kind))
                  }
                  className={`flex min-h-10 shrink-0 items-center gap-2 rounded-lg px-2 text-sm hover:bg-slate-100 ${on ? '' : 'text-slate-600 line-through'}`}
                >
                  <span
                    className={`size-3 rounded-sm ${on ? KINDS[kind].dot : 'border border-slate-400'}`}
                  />
                  {t(`calendar.kind.${kind}`)}
                </button>
              );
            })}
          </div>
          {query.isError ? (
            <ErrorState error={query.error} onRetry={() => void query.refetch()} />
          ) : (
            <CalendarGrid
              label={label}
              weeks={weeks}
              items={items}
              within={view === 'month' ? month : undefined}
              selected={day}
              today={today}
              onSelect={(next) => {
                show({ day: next });
                reveal(heading.current);
              }}
            />
          )}
        </section>
        <div className="flex min-w-0 flex-col gap-6">
          <DayPanel
            day={day}
            items={itemsOn(items, day)}
            loaded={query.isSuccess}
            headingRef={heading}
          />
          <TaskList today={today} />
        </div>
      </div>
    </>
  );
}
