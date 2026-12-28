import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { Badge } from '@/components/Badge';
import { ResourcePage } from '@/components/ResourcePage';
import { api } from '@/lib/api';
import { optionalId, requiredText } from '@/lib/schema';
import { useDates } from '@/lib/session';
import { sources } from '../shared';

export interface Notice {
  id: number;
  title: string;
  body: string;
  audience: string;
  section_name: string | null;
  expires_on: string | null;
  author: string | null;
  created_at: string;
}

const AUDIENCES = ['everyone', 'families', 'staff', 'section'];

const schema = z
  .object({
    title: requiredText(150),
    body: requiredText(5000),
    audience: requiredText(),
    section: optionalId(),
    expires_on: z.string().transform((value) => value || null),
    send_sms: z.boolean(),
    send_email: z.boolean(),
  })
  .refine((v) => v.audience !== 'section' || v.section, {
    path: ['section'],
    message: 'validation.required',
  });

export default function NoticesPage() {
  const { t } = useTranslation();
  const dates = useDates();
  const audiences = AUDIENCES.map((value) => ({ value, label: t(`notices.${value}`) }));
  return (
    <ResourcePage<Notice>
      title={t('nav.notices')}
      trail={[t('nav.communicationGroup')]}
      endpoint="/notices/"
      manage="communication.manage"
      addLabel={t('notices.add')}
      create={{
        schema,
        defaults: {
          title: '',
          body: '',
          audience: 'everyone',
          section: '',
          expires_on: '',
          send_sms: false,
          send_email: false,
        },
        fields: [
          { name: 'title', label: t('notices.title') },
          { name: 'body', label: t('notices.body'), type: 'textarea' },
          { name: 'audience', label: t('notices.audience'), type: 'select', options: audiences },
          {
            name: 'section',
            label: t('field.section'),
            type: 'select',
            source: sources.sections,
            help: t('notices.sectionHelp'),
            optional: true,
          },
          {
            name: 'expires_on',
            label: t('notices.expires'),
            type: 'date',
            optional: true,
          },
          {
            name: 'send_sms',
            label: t('notices.sendSms'),
            type: 'checkbox',
            help: t('notices.smsHelp'),
          },
          { name: 'send_email', label: t('notices.sendEmail'), type: 'checkbox' },
        ],
        toBody: (values) => ({
          ...values,
          section: values.audience === 'section' ? values.section : null,
        }),
      }}
      columns={[
        {
          key: 'title',
          label: t('nav.notices'),
          render: (r) => (
            <span className="block max-w-prose">
              <strong className="font-semibold">{r.title}</strong>
              <span className="block text-base font-normal whitespace-pre-line text-slate-700">
                {r.body}
              </span>
            </span>
          ),
        },
        {
          key: 'audience',
          label: t('notices.audience'),
          render: (r) => <Badge tone="brand">{r.section_name ?? t(`notices.${r.audience}`)}</Badge>,
        },
        {
          key: 'date',
          label: t('field.date'),
          sort: 'created_at',
          render: (r) => dates.date(r.created_at),
        },
      ]}
      rowActions={[
        {
          label: t('action.delete'),
          confirm: t('notices.deleteText'),
          danger: true,
          run: (r) => api.delete(`/notices/${r.id}/`),
          done: t('form.deleted'),
        },
      ]}
    />
  );
}
