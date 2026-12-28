import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/Button';
import { Panel } from '@/components/Panel';
import { ErrorState, LoadingState } from '@/components/states';
import { api, listAll, type Page } from '@/lib/api';
import type { Task } from './model';
import { TaskRow } from './TaskRow';

const RECENT = 20;

/** Every open to-do, including those without a day, whatever month is on screen. */
export function TaskList({ today }: { today: string }) {
  const { t } = useTranslation();
  const [showDone, setShowDone] = useState(false);
  const query = useQuery({
    queryKey: ['tasks', showDone],
    queryFn: async () =>
      showDone
        ? (
            await api.get<Page<Task>>('/tasks/', {
              done_at__isnull: false,
              ordering: '-done_at',
              page_size: RECENT,
            })
          ).results
        : listAll<Task>('/tasks/', { done_at__isnull: true }),
  });
  const tasks = query.data ?? [];
  const groups: [string, Task[]][] = showDone
    ? [['done', tasks]]
    : [
        ['overdue', tasks.filter((task) => task.date && task.date < today)],
        ['upcoming', tasks.filter((task) => task.date && task.date >= today)],
        ['someday', tasks.filter((task) => !task.date)],
      ];

  return (
    <Panel
      title={t('tasks.title')}
      actions={
        <Button small variant="ghost" onClick={() => setShowDone(!showDone)}>
          {t(showDone ? 'tasks.showOpen' : 'tasks.showDone')}
        </Button>
      }
    >
      <div className="px-5 py-3">
        <p className="text-sm text-slate-600">{t('tasks.private')}</p>
        {query.isPending && <LoadingState />}
        {query.isError && <ErrorState error={query.error} onRetry={() => void query.refetch()} />}
        {query.data && !tasks.length && (
          <p className="py-4 text-slate-700">{t(showDone ? 'tasks.noneDone' : 'tasks.none')}</p>
        )}
        {groups.map(
          ([name, rows]) =>
            rows.length > 0 && (
              <section key={name} className="mt-3">
                <h3
                  className={`text-sm font-semibold ${name === 'overdue' ? 'text-red-700' : 'text-slate-700'}`}
                >
                  {t(`tasks.${name}`)}
                </h3>
                <ul>
                  {rows.map((task) => (
                    <TaskRow key={task.id} task={task} showDate />
                  ))}
                </ul>
              </section>
            ),
        )}
      </div>
    </Panel>
  );
}
