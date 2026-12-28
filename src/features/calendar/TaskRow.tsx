import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Form } from '@/components/Form';
import { Menu } from '@/components/Menu';
import { Modal } from '@/components/Modal';
import { errorMessage } from '@/components/states';
import { useToast } from '@/components/Toast';
import { api } from '@/lib/api';
import { useDates } from '@/lib/session';
import { shortTime, taskForm, type Task } from './model';

/** A to-do shows in the calendar, in the list and as a dashboard figure. */
export function useRefreshTasks() {
  const client = useQueryClient();
  return () =>
    Promise.all(
      ['calendar', 'tasks', 'dashboard'].map((key) =>
        client.invalidateQueries({ queryKey: [key] }),
      ),
    );
}

export function TaskRow({ task, showDate }: { task: Task; showDate?: boolean }) {
  const { t } = useTranslation();
  const dates = useDates();
  const toast = useToast();
  const refresh = useRefreshTasks();
  const [open, setOpen] = useState<'edit' | 'delete' | null>(null);
  const url = `/tasks/${task.id}/`;
  const tick = useMutation({
    mutationFn: (done: boolean) => api.patch(url, { done }),
    onSuccess: refresh,
  });
  // Answers the click at once. If saving fails it goes back, with the reason below.
  const done = tick.isPending ? tick.variables : task.done;
  const when = [showDate && task.date && dates.date(task.date), shortTime(task.time)]
    .filter(Boolean)
    .join(', ');

  return (
    <li className="flex items-start gap-1 py-1">
      <label className="flex min-h-10 min-w-0 flex-1 items-start gap-3 py-2">
        <input
          type="checkbox"
          checked={done}
          disabled={tick.isPending}
          onChange={(event) => tick.mutate(event.target.checked)}
          className="mt-0.5 size-5 shrink-0 accent-brand-700"
        />
        <span className="min-w-0 break-words">
          <span className={done ? 'text-slate-600 line-through' : 'font-medium'}>{task.title}</span>
          {when && <span className="block text-sm text-slate-600">{when}</span>}
          {task.notes && (
            <span className="block text-sm whitespace-pre-line text-slate-700">{task.notes}</span>
          )}
          {tick.isError && (
            <span role="alert" className="block text-sm text-red-700">
              {errorMessage(tick.error, t('state.errorText'))}
            </span>
          )}
        </span>
      </label>
      <Menu
        label={t('tasks.actions', { title: task.title })}
        items={[
          { label: t('action.edit'), run: () => setOpen('edit') },
          { label: t('action.delete'), danger: true, run: () => setOpen('delete') },
        ]}
      />
      {open === 'edit' && <EditTask task={task} onClose={() => setOpen(null)} />}
      {open === 'delete' && (
        <ConfirmDialog
          title={t('action.delete')}
          text={t('tasks.deleteText', { title: task.title })}
          confirmLabel={t('action.delete')}
          danger
          onConfirm={async () => {
            await api.delete(url);
            toast(t('form.deleted'));
            await refresh();
          }}
          onClose={() => setOpen(null)}
        />
      )}
    </li>
  );
}

function EditTask({ task, onClose }: { task: Task; onClose: () => void }) {
  const { t } = useTranslation();
  const toast = useToast();
  const refresh = useRefreshTasks();
  const form = taskForm(t, task);
  return (
    <Modal title={t('tasks.edit')} onClose={onClose}>
      <Form
        schema={form.schema}
        fields={form.fields}
        defaultValues={form.defaults}
        submitLabel={t('action.save')}
        onSubmit={async (values) => {
          await api.patch(`/tasks/${task.id}/`, form.toBody!(values));
          await refresh();
          toast(t('form.saved'));
          onClose();
        }}
        onCancel={onClose}
      />
    </Modal>
  );
}
