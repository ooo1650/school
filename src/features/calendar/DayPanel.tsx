import { useMutation } from '@tanstack/react-query';
import { useState, type Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { inputClass } from '@/components/fields';
import { Icon } from '@/components/Icon';
import { errorMessage } from '@/components/states';
import { api } from '@/lib/api';
import { weekdayOf } from '@/lib/dates';
import { useDates } from '@/lib/session';
import { KINDS, shortTime, type CalendarItem } from './model';
import { TaskRow, useRefreshTasks } from './TaskRow';

function QuickAdd({ day }: { day: string }) {
  const { t } = useTranslation();
  const dates = useDates();
  const refresh = useRefreshTasks();
  const [title, setTitle] = useState('');
  const add = useMutation({
    mutationFn: () => api.post('/tasks/', { title: title.trim(), date: day }),
    onSuccess: () => {
      setTitle('');
      return refresh();
    },
  });
  return (
    <form
      className="border-t border-slate-200 px-5 py-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (title.trim() && !add.isPending) add.mutate();
      }}
    >
      <div className="flex gap-2">
        <input
          value={title}
          maxLength={150}
          autoComplete="off"
          onChange={(event) => setTitle(event.target.value)}
          aria-label={t('tasks.quick', { date: dates.date(day) })}
          placeholder={t('tasks.what')}
          className={`${inputClass} min-w-0`}
        />
        <Button type="submit" variant="secondary" busy={add.isPending}>
          {t('action.add')}
        </Button>
      </div>
      {add.isError && (
        <p role="alert" className="mt-1 text-sm text-red-700">
          {errorMessage(add.error, t('state.errorText'))}
        </p>
      )}
    </form>
  );
}

function Item({ item }: { item: CalendarItem }) {
  const { t } = useTranslation();
  const kind = KINDS[item.kind];
  const time = [shortTime(item.start_time), shortTime(item.end_time)].filter(Boolean).join('–');
  return (
    <li className="flex items-start gap-3 py-3">
      <span className={`rounded-lg p-1.5 ${kind.chip}`}>
        <Icon name={kind.icon} className="size-4" />
      </span>
      <div className="min-w-0 break-words">
        <p className="text-sm text-slate-600">
          {[t(`calendar.one.${item.kind}`), time].filter(Boolean).join(' · ')}
        </p>
        <p className="font-medium">
          {kind.to ? (
            <Link to={kind.to} className="rounded hover:underline">
              {item.title}
            </Link>
          ) : (
            item.title
          )}{' '}
          {item.cover && <Badge tone="amber">{t('calendar.cover')}</Badge>}
        </p>
        {item.detail && <p className="text-sm whitespace-pre-line text-slate-700">{item.detail}</p>}
      </div>
    </li>
  );
}

interface Props {
  day: string;
  items: CalendarItem[];
  loaded: boolean;
  headingRef: Ref<HTMLHeadingElement>;
}

/** Everything on the chosen day in full, and a quick way to add to it. */
export function DayPanel({ day, items, loaded, headingRef }: Props) {
  const { t } = useTranslation();
  const dates = useDates();
  return (
    <section className="rounded-xl border border-slate-200 bg-white">
      <h2
        ref={headingRef}
        aria-live="polite"
        className="scroll-mt-20 border-b border-slate-200 px-5 py-3 text-lg font-semibold"
      >
        {t(`weekday.${weekdayOf(day) || 7}`)}, {dates.date(day)}
      </h2>
      {items.length > 0 ? (
        <ul className="divide-y divide-slate-200 px-5">
          {items.map((item) =>
            item.kind === 'task' ? (
              <TaskRow
                key={`task-${item.id}`}
                task={{
                  id: item.id,
                  title: item.title,
                  notes: item.detail,
                  date: item.start_date,
                  time: item.start_time,
                  done: item.done,
                }}
              />
            ) : (
              <Item key={`${item.kind}-${item.id}`} item={item} />
            ),
          )}
        </ul>
      ) : (
        <p className="min-h-14 px-5 py-4 text-slate-600">{loaded && t('calendar.nothing')}</p>
      )}
      <QuickAdd key={day} day={day} />
    </section>
  );
}
