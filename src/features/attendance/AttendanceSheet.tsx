import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/Button';
import { EmptyState, errorMessage } from '@/components/states';
import { useToast } from '@/components/Toast';
import { STATUSES, type Sheet, type Status } from './model';

const CHOSEN: Record<Status, string> = {
  present: 'has-checked:border-emerald-600 has-checked:bg-emerald-50 has-checked:text-emerald-800',
  late: 'has-checked:border-amber-600 has-checked:bg-amber-100 has-checked:text-amber-900',
  absent: 'has-checked:border-red-600 has-checked:bg-red-100 has-checked:text-red-800',
  leave: 'has-checked:border-slate-600 has-checked:bg-slate-200 has-checked:text-slate-900',
};

interface Props {
  sheet: Sheet;
  save: (rows: { id: number; status: Status }[]) => Promise<Sheet>;
}

/** Everyone starts as present, so only the exceptions need a tap. */
export function AttendanceSheet({ sheet, save }: Props) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const toast = useToast();
  const [saved, setSaved] = useState(sheet);
  const start = (from: Sheet) =>
    Object.fromEntries(from.rows.map((row) => [row.id, row.status ?? 'present'])) as Record<
      number,
      Status
    >;
  const [marks, setMarks] = useState(() => start(sheet));
  const mutation = useMutation({
    mutationFn: () => save(saved.rows.map((row) => ({ id: row.id, status: marks[row.id]! }))),
    onSuccess: async (next) => {
      setSaved(next);
      setMarks(start(next));
      await client.invalidateQueries({ queryKey: ['dashboard'] });
      toast(t('attendance.saved'));
    },
  });

  if (saved.closed) return <EmptyState text={t('attendance.closed', { reason: saved.closed })} />;
  if (!saved.rows.length) return <EmptyState text={t('attendance.nobody')} />;

  const isNew = saved.rows.every((row) => row.status === null);
  const changed = saved.rows.some((row) => row.status !== marks[row.id]);
  const count = (status: Status) => saved.rows.filter((row) => marks[row.id] === status).length;

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        mutation.mutate();
      }}
    >
      <p className="border-b border-slate-200 px-4 py-3 text-slate-700">
        {t(isNew ? 'attendance.startText' : 'attendance.changeText')}
      </p>
      <ul className="divide-y divide-slate-200">
        {saved.rows.map((row) => (
          <li
            key={row.id}
            className="grid gap-2 px-4 py-3 sm:grid-cols-[1fr_auto] sm:items-center sm:py-2"
          >
            <p className="font-medium">
              {row.roll_no !== null && (
                <span className="mr-2 inline-block min-w-6 text-slate-600 tabular-nums">
                  {row.roll_no}
                </span>
              )}
              {row.name}
            </p>
            <div role="radiogroup" aria-label={row.name} className="grid grid-cols-4 gap-1">
              {STATUSES.map((status) => (
                <label
                  key={status}
                  className={`flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-700 transition-colors duration-100 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-600 sm:min-w-20 ${CHOSEN[status]}`}
                >
                  <input
                    type="radio"
                    name={`person-${row.id}`}
                    className="sr-only"
                    checked={marks[row.id] === status}
                    onChange={() => setMarks((all) => ({ ...all, [row.id]: status }))}
                  />
                  {t(`attendance.${status}`)}
                </label>
              ))}
            </div>
          </li>
        ))}
      </ul>
      <div className="sticky bottom-[var(--tabbar)] flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-slate-200 bg-white px-4 py-3 lg:rounded-b-2xl">
        <p aria-live="polite" className="flex flex-wrap gap-x-4 text-slate-700 tabular-nums">
          {STATUSES.map((status) => (
            <span key={status}>
              {t(`attendance.${status}`)} <strong>{count(status)}</strong>
            </span>
          ))}
        </p>
        {mutation.isError && (
          <p role="alert" className="text-red-700">
            {errorMessage(mutation.error, t('state.errorText'))}
          </p>
        )}
        <Button
          type="submit"
          busy={mutation.isPending}
          disabled={!changed}
          className="grow sm:grow-0"
        >
          {t(changed ? 'attendance.save' : 'attendance.allSaved')}
        </Button>
      </div>
    </form>
  );
}
