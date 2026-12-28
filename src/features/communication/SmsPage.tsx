import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/Badge';
import { ResourcePage } from '@/components/ResourcePage';
import { useDates } from '@/lib/session';

interface Sms {
  id: number;
  to: string;
  text: string;
  student_name: string | null;
  status: 'queued' | 'sent' | 'failed';
  error: string;
  created_at: string;
}

const TONES = { queued: 'grey', sent: 'green', failed: 'red' } as const;

export default function SmsPage() {
  const { t } = useTranslation();
  const dates = useDates();
  return (
    <ResourcePage<Sms>
      title={t('nav.sms')}
      text={t('sms.text')}
      trail={[t('nav.communicationGroup')]}
      endpoint="/sms/"
      filters={[
        {
          name: 'status',
          label: t('field.status'),
          options: Object.keys(TONES).map((value) => ({ value, label: t(`sms.${value}`) })),
        },
      ]}
      columns={[
        {
          key: 'when',
          label: t('audit.when'),
          sort: 'created_at',
          render: (r) => dates.dateTime(r.created_at),
        },
        {
          key: 'to',
          label: t('sms.to'),
          render: (r) => (
            <>
              {r.to}
              {r.student_name && (
                <span className="block text-sm text-slate-600">{r.student_name}</span>
              )}
            </>
          ),
        },
        {
          key: 'text',
          label: t('sms.message'),
          render: (r) => <span className="block max-w-prose">{r.text}</span>,
        },
        {
          key: 'status',
          label: t('field.status'),
          render: (r) => (
            <>
              <Badge tone={TONES[r.status]}>{t(`sms.${r.status}`)}</Badge>
              {r.error && <span className="block text-sm text-red-700">{r.error}</span>}
            </>
          ),
        },
      ]}
    />
  );
}
