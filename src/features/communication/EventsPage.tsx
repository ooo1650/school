import { useTranslation } from 'react-i18next';
import { ResourcePage } from '@/components/ResourcePage';
import { api } from '@/lib/api';
import { useDates } from '@/lib/session';
import { eventForm } from './eventForm';

interface SchoolEvent {
  id: number;
  title: string;
  description: string;
  start_date: string;
  end_date: string;
}

export default function EventsPage() {
  const { t } = useTranslation();
  const dates = useDates();
  const form = eventForm(t);
  return (
    <ResourcePage<SchoolEvent>
      title={t('nav.events')}
      trail={[t('nav.communicationGroup')]}
      endpoint="/events/"
      manage="communication.manage"
      addLabel={t('notices.addEvent')}
      create={form}
      edit={form}
      columns={[
        {
          key: 'date',
          label: t('field.date'),
          sort: 'start_date',
          render: (r) =>
            r.start_date === r.end_date
              ? dates.date(r.start_date)
              : `${dates.date(r.start_date)} – ${dates.date(r.end_date)}`,
        },
        {
          key: 'title',
          label: t('field.name'),
          render: (r) => (
            <>
              <strong className="font-semibold">{r.title}</strong>
              <span className="block whitespace-pre-line text-slate-700">{r.description}</span>
            </>
          ),
        },
      ]}
      rowActions={[
        {
          label: t('action.delete'),
          confirm: t('confirm.delete'),
          danger: true,
          run: (r) => api.delete(`/events/${r.id}/`),
          done: t('form.deleted'),
        },
      ]}
    />
  );
}
