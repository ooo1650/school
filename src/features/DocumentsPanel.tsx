import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useId, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { inputClass } from '@/components/fields';
import { Modal } from '@/components/Modal';
import { Panel } from '@/components/Panel';
import { errorMessage, ErrorState, LoadingState } from '@/components/states';
import { api, ApiError, listAll } from '@/lib/api';
import { useCan, useDates } from '@/lib/session';

interface Doc {
  id: number;
  title: string;
  file: string;
  created_at: string;
}

interface Props {
  endpoint: string;
  /** Whose documents, such as { student: 5 }. */
  owner: Record<string, number>;
  manage: string;
}

function Upload({ endpoint, owner, onClose }: Omit<Props, 'manage'> & { onClose: () => void }) {
  const { t } = useTranslation();
  const id = useId();
  const client = useQueryClient();
  const mutation = useMutation({
    mutationFn: (body: FormData) => api.post(endpoint, body),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ['documents', endpoint] });
      onClose();
    },
  });
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const body = new FormData(event.currentTarget);
    for (const [name, value] of Object.entries(owner)) body.set(name, String(value));
    mutation.mutate(body);
  };
  const fields = mutation.error instanceof ApiError ? mutation.error.fields : null;
  return (
    <Modal title={t('documents.add')} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <label htmlFor={`${id}-title`} className="font-medium">
            {t('documents.title')}
          </label>
          <input id={`${id}-title`} name="title" required maxLength={100} className={inputClass} />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={`${id}-file`} className="font-medium">
            {t('documents.file')}
          </label>
          <input
            id={`${id}-file`}
            name="file"
            type="file"
            required
            accept=".pdf,.jpg,.jpeg,.png,.webp"
          />
          <span className="text-sm text-slate-600">{t('documents.help')}</span>
        </div>
        {mutation.isError && (
          <p role="alert" className="text-red-700">
            {fields
              ? Object.values(fields).flat().join(' ')
              : errorMessage(mutation.error, t('state.errorText'))}
          </p>
        )}
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={onClose}>
            {t('action.cancel')}
          </Button>
          <Button type="submit" busy={mutation.isPending}>
            {t('action.save')}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function DocumentsPanel({ endpoint, owner, manage }: Props) {
  const { t } = useTranslation();
  const dates = useDates();
  const client = useQueryClient();
  const canManage = useCan()({ permission: manage });
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<Doc | null>(null);
  const query = useQuery({
    queryKey: ['documents', endpoint, owner],
    queryFn: () => listAll<Doc>(endpoint, owner),
  });
  return (
    <Panel
      title={t('documents.heading')}
      actions={
        canManage && (
          <Button small variant="secondary" onClick={() => setAdding(true)}>
            {t('documents.add')}
          </Button>
        )
      }
    >
      {query.isPending && <LoadingState />}
      {query.isError && <ErrorState error={query.error} onRetry={() => void query.refetch()} />}
      {query.data?.length === 0 && <p className="p-5 text-slate-600">{t('documents.none')}</p>}
      {!!query.data?.length && (
        <ul className="divide-y divide-slate-200 px-5">
          {query.data.map((doc) => (
            <li key={doc.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <span>
                <a
                  href={doc.file}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded text-brand-700 underline"
                >
                  {doc.title}
                </a>{' '}
                <span className="text-sm text-slate-600">{dates.date(doc.created_at)}</span>
              </span>
              {canManage && (
                <Button small variant="ghost" onClick={() => setRemoving(doc)}>
                  {t('action.delete')}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      {adding && <Upload endpoint={endpoint} owner={owner} onClose={() => setAdding(false)} />}
      {removing && (
        <ConfirmDialog
          title={t('action.delete')}
          text={t('documents.deleteText', { title: removing.title })}
          confirmLabel={t('action.delete')}
          danger
          onConfirm={async () => {
            await api.delete(`${endpoint}${removing.id}/`);
            await client.invalidateQueries({ queryKey: ['documents', endpoint] });
          }}
          onClose={() => setRemoving(null)}
        />
      )}
    </Panel>
  );
}
