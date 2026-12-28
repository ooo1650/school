import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { Badge } from '@/components/Badge';
import { ResourcePage, type FormConfig } from '@/components/ResourcePage';
import { api, download } from '@/lib/api';
import { requiredDate, requiredId, requiredText } from '@/lib/schema';
import { useCan, useDates } from '@/lib/session';
import { sources } from '../shared';

interface Exam {
  id: number;
  name: string;
  academic_year_name: string;
  start_date: string;
  end_date: string;
  publications: {
    id: number;
    school_class: number;
    class_name: string;
    status: 'published' | 'unlocked';
  }[];
}

const schema = z
  .object({
    academic_year: requiredId(),
    name: requiredText(100),
    start_date: requiredDate(),
    end_date: requiredDate(),
  })
  .refine((v) => v.end_date >= v.start_date, {
    path: ['end_date'],
    message: 'validation.dateOrder',
  });
const publishSchema = z.object({ school_class: requiredId() });
const unlockSchema = z.object({ school_class: requiredId(), reason: requiredText(300) });

export default function ExamsPage() {
  const { t } = useTranslation();
  const dates = useDates();
  const canUnlock = useCan()({ permission: 'exams.unlock' });
  const form: FormConfig = {
    schema,
    defaults: { academic_year: '', name: '', start_date: '', end_date: '' },
    fields: [
      { name: 'academic_year', label: t('field.year'), type: 'select', source: sources.years },
      { name: 'name', label: t('field.name') },
      { name: 'start_date', label: t('field.startDate'), type: 'date' },
      { name: 'end_date', label: t('field.endDate'), type: 'date' },
    ],
  };
  const published = (exam: Exam) => exam.publications.filter((p) => p.status === 'published');
  return (
    <ResourcePage<Exam>
      title={t('nav.exams')}
      addLabel={t('add.exams')}
      text={t('exams.text')}
      trail={[t('nav.examsGroup')]}
      endpoint="/exams/"
      manage="exams.manage"
      create={form}
      edit={form}
      filters={[{ name: 'academic_year', label: t('field.year'), source: sources.years }]}
      columns={[
        { key: 'name', label: t('field.name'), sort: 'name', render: (r) => r.name },
        { key: 'year', label: t('field.year'), render: (r) => r.academic_year_name },
        {
          key: 'dates',
          label: t('field.date'),
          sort: 'start_date',
          render: (r) => `${dates.date(r.start_date)} – ${dates.date(r.end_date)}`,
        },
        {
          key: 'published',
          label: t('exams.results'),
          render: (r) =>
            r.publications.length === 0 ? (
              t('exams.notPublished')
            ) : (
              <span className="flex flex-wrap gap-1">
                {r.publications.map((p) => (
                  <Badge key={p.id} tone={p.status === 'published' ? 'green' : 'brand'}>
                    {p.status === 'published'
                      ? p.class_name
                      : t('exams.unlockedClass', { name: p.class_name })}
                  </Badge>
                ))}
              </span>
            ),
        },
      ]}
      rowActions={[
        {
          label: t('exams.publish'),
          confirm: t('exams.publishText'),
          form: {
            schema: publishSchema,
            defaults: { school_class: '' },
            fields: [
              {
                name: 'school_class',
                label: t('field.class'),
                type: 'select',
                source: sources.classes,
              },
            ],
          },
          run: (r, body) => api.post(`/exams/${r.id}/publish/`, body),
          done: t('exams.published'),
        },
        {
          label: t('exams.admitCards'),
          confirm: t('exams.admitCardsText'),
          form: {
            schema: z.object({ section: requiredId() }),
            defaults: { section: '' },
            fields: [
              {
                name: 'section',
                label: t('field.section'),
                type: 'select',
                source: sources.sections,
              },
            ],
          },
          run: (r, body) => download(`/exams/${r.id}/admit-cards/`, body as { section: number }),
          done: t('certificates.ready'),
        },
        {
          label: t('exams.ledger'),
          confirm: t('exams.ledgerText'),
          visible: (r) => published(r).length > 0,
          form: (r) => ({
            schema: publishSchema,
            defaults: { school_class: '' },
            fields: [
              {
                name: 'school_class',
                label: t('field.class'),
                type: 'select',
                options: published(r).map((p) => ({
                  value: String(p.school_class),
                  label: p.class_name,
                })),
              },
            ],
          }),
          run: (r, body) => download(`/exams/${r.id}/ledger/`, body as { school_class: number }),
          done: t('certificates.ready'),
        },
        {
          label: t('exams.unlock'),
          confirm: t('exams.unlockText'),
          visible: (r) => canUnlock && published(r).length > 0,
          form: (r) => ({
            schema: unlockSchema,
            defaults: { school_class: '', reason: '' },
            fields: [
              {
                name: 'school_class',
                label: t('field.class'),
                type: 'select',
                options: published(r).map((p) => ({
                  value: String(p.school_class),
                  label: p.class_name,
                })),
              },
              { name: 'reason', label: t('field.reason') },
            ],
          }),
          run: (r, body) => api.post(`/exams/${r.id}/unlock/`, body),
        },
        {
          label: t('action.delete'),
          confirm: t('confirm.delete'),
          danger: true,
          visible: (r) => r.publications.length === 0,
          run: (r) => api.delete(`/exams/${r.id}/`),
          done: t('form.deleted'),
        },
      ]}
    />
  );
}
