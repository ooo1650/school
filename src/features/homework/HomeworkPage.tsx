import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { Badge } from '@/components/Badge';
import { ResourcePage, type FormConfig } from '@/components/ResourcePage';
import { api } from '@/lib/api';
import { optionalText, requiredDate, requiredId, requiredText } from '@/lib/schema';
import { useCan, useDates, useSession } from '@/lib/session';
import { useMySections } from '../attendance/sections';
import { sources, todayIn } from '../shared';

interface Homework {
  id: number;
  section_name: string;
  subject_name: string;
  title: string;
  details: string;
  due_date: string;
  attachment: string | null;
  author: string | null;
}

const schema = z.object({
  section: requiredId(),
  subject: requiredId(),
  title: requiredText(150),
  details: optionalText(5000),
  due_date: requiredDate(),
  attachment: z.instanceof(File).nullable(),
});

type Sections = { value: string; label: string }[];

function HomeworkList({ sections }: { sections?: Sections }) {
  const { t } = useTranslation();
  const dates = useDates();
  const today = todayIn(useSession().school?.timezone);
  const form: FormConfig | undefined = sections && {
    schema,
    defaults: {
      section: sections.length === 1 ? sections[0]!.value : '',
      subject: '',
      title: '',
      details: '',
      due_date: '',
      attachment: null,
    },
    fields: [
      { name: 'section', label: t('field.section'), type: 'select', options: sections },
      { name: 'subject', label: t('field.subject'), type: 'select', source: sources.subjects },
      { name: 'title', label: t('homework.title') },
      { name: 'details', label: t('field.details'), type: 'textarea', optional: true },
      { name: 'due_date', label: t('homework.due'), type: 'date' },
      {
        name: 'attachment',
        label: t('homework.file'),
        type: 'file',
        optional: true,
        help: t('documents.help'),
      },
    ],
    toBody: ({ attachment, ...values }) => {
      if (!attachment) return values;
      const body = new FormData();
      for (const [name, value] of Object.entries(values)) body.set(name, String(value));
      body.set('attachment', attachment as File);
      return body;
    },
  };
  return (
    <ResourcePage<Homework>
      title={t('nav.homework')}
      trail={[t('nav.teachingGroup')]}
      endpoint="/homework/"
      manage="homework.manage"
      addLabel={t('homework.add')}
      create={form}
      filters={sections ? [{ name: 'section', label: t('field.section'), options: sections }] : []}
      columns={[
        {
          key: 'title',
          label: t('nav.homework'),
          render: (r) => (
            <span className="block max-w-prose">
              <strong className="font-semibold">{r.title}</strong>
              <span className="block text-base font-normal whitespace-pre-line text-slate-700">
                {r.details}
              </span>
              {r.attachment && (
                <a
                  href={r.attachment}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded text-brand-700 underline"
                >
                  {t('homework.openFile')}
                </a>
              )}
            </span>
          ),
        },
        { key: 'subject', label: t('field.subject'), render: (r) => r.subject_name },
        { key: 'section', label: t('field.section'), render: (r) => r.section_name },
        {
          key: 'due',
          label: t('homework.due'),
          sort: 'due_date',
          render: (r) => (
            <Badge tone={r.due_date < today ? 'grey' : 'brand'}>{dates.date(r.due_date)}</Badge>
          ),
        },
      ]}
      rowActions={[
        {
          label: t('action.delete'),
          confirm: t('confirm.delete'),
          danger: true,
          run: (r) => api.delete(`/homework/${r.id}/`),
          done: t('form.deleted'),
        },
      ]}
    />
  );
}

function Managed() {
  return <HomeworkList sections={useMySections().options} />;
}

/** Teachers set homework for their sections. Families only read it. */
export default function HomeworkPage() {
  const canManage = useCan()({ permission: 'homework.manage' });
  return canManage ? <Managed /> : <HomeworkList />;
}
