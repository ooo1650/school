import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { AsyncButton } from '@/components/AsyncButton';
import { ResourcePage } from '@/components/ResourcePage';
import { api } from '@/lib/api';
import { useDates } from '@/lib/session';

interface Notification {
  id: number;
  title: string;
  body: string;
  link: string;
  read_at: string | null;
  created_at: string;
}

export default function NotificationsPage() {
  const { t } = useTranslation();
  const dates = useDates();
  const client = useQueryClient();
  return (
    <ResourcePage<Notification>
      title={t('notifications.title')}
      endpoint="/notifications/"
      searchable={false}
      headerActions={
        <AsyncButton
          variant="secondary"
          label={t('notifications.readAll')}
          run={async () => {
            await api.post('/notifications/read-all/');
            await Promise.all([
              client.invalidateQueries({ queryKey: ['notifications'] }),
              client.invalidateQueries({ queryKey: ['resource', '/notifications/'] }),
            ]);
          }}
        />
      }
      columns={[
        {
          key: 'title',
          label: t('notifications.title'),
          render: (r) => (
            <span className="flex items-start gap-3">
              <span
                className={`mt-2 size-2 shrink-0 rounded-full ${r.read_at ? 'bg-transparent' : 'bg-red-700'}`}
              />
              <span className="text-left">
                {!r.read_at && <span className="sr-only">{t('notifications.unread')} </span>}
                {r.link ? (
                  <Link to={r.link} className="font-medium text-brand-700 underline">
                    {r.title}
                  </Link>
                ) : (
                  <strong className="font-medium">{r.title}</strong>
                )}
                {r.body && <span className="line-clamp-2 text-slate-700">{r.body}</span>}
              </span>
            </span>
          ),
        },
        {
          key: 'when',
          label: t('audit.when'),
          render: (r) => dates.dateTime(r.created_at),
        },
      ]}
    />
  );
}
