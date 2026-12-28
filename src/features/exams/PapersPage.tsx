import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { ResourcePage, type FormConfig } from '@/components/ResourcePage';
import { api } from '@/lib/api';
import { requiredDecimal, requiredId } from '@/lib/schema';
import { useDates } from '@/lib/session';
import { sources } from '../shared';
import { examSource, trimMarks } from './model';

interface Paper {
  id: number;
  exam_name: string;
  class_name: string;
  subject_name: string;
  date: string | null;
  theory_full: string;
  theory_pass: string;
  practical_full: string;
  practical_pass: string;
}

const schema = z
  .object({
    exam: requiredId(),
    class_subject: requiredId(),
    date: z.string().transform((value) => value || null),
    theory_full: requiredDecimal(),
    theory_pass: requiredDecimal(),
    practical_full: requiredDecimal(),
    practical_pass: requiredDecimal(),
  })
  .refine((v) => Number(v.theory_pass) <= Number(v.theory_full), {
    path: ['theory_pass'],
    message: 'validation.passMarks',
  })
  .refine((v) => Number(v.practical_pass) <= Number(v.practical_full), {
    path: ['practical_pass'],
    message: 'validation.passMarks',
  });

export default function PapersPage() {
  const { t } = useTranslation();
  const dates = useDates();
  const form: FormConfig = {
    schema,
    defaults: {
      exam: '',
      class_subject: '',
      date: '',
      theory_full: '100',
      theory_pass: '35',
      practical_full: '0',
      practical_pass: '0',
    },
    fields: [
      { name: 'exam', label: t('exams.exam'), type: 'select', source: examSource },
      {
        name: 'class_subject',
        label: t('exams.classSubject'),
        type: 'select',
        source: {
          endpoint: '/class-subjects/',
          label: (row: { class_name: string; subject_name: string }) =>
            `${row.class_name}: ${row.subject_name}`,
        },
      },
      { name: 'date', label: t('field.date'), type: 'date', optional: true },
      { name: 'theory_full', label: t('exams.theoryFull'), type: 'number' },
      { name: 'theory_pass', label: t('exams.theoryPass'), type: 'number' },
      {
        name: 'practical_full',
        label: t('exams.practicalFull'),
        type: 'number',
        help: t('exams.practicalHelp'),
      },
      { name: 'practical_pass', label: t('exams.practicalPass'), type: 'number' },
    ],
  };
  return (
    <ResourcePage<Paper>
      title={t('nav.papers')}
      addLabel={t('add.papers')}
      text={t('exams.papersText')}
      trail={[t('nav.examsGroup')]}
      endpoint="/exam-subjects/"
      manage="exams.manage"
      create={form}
      edit={form}
      filters={[
        { name: 'exam', label: t('exams.exam'), source: examSource },
        {
          name: 'class_subject__school_class',
          label: t('field.class'),
          source: sources.classes,
        },
      ]}
      columns={[
        { key: 'exam', label: t('exams.exam'), render: (r) => r.exam_name },
        {
          key: 'class',
          label: t('field.class'),
          sort: 'class_subject__school_class__order',
          render: (r) => r.class_name,
        },
        { key: 'subject', label: t('field.subject'), render: (r) => r.subject_name },
        { key: 'date', label: t('field.date'), sort: 'date', render: (r) => dates.date(r.date) },
        {
          key: 'theory',
          label: t('exams.theory'),
          render: (r) =>
            t('exams.fullPass', { full: trimMarks(r.theory_full), pass: trimMarks(r.theory_pass) }),
        },
        {
          key: 'practical',
          label: t('exams.practical'),
          render: (r) =>
            Number(r.practical_full)
              ? t('exams.fullPass', {
                  full: trimMarks(r.practical_full),
                  pass: trimMarks(r.practical_pass),
                })
              : '–',
        },
      ]}
      rowActions={[
        {
          label: t('action.delete'),
          confirm: t('confirm.delete'),
          danger: true,
          run: (r) => api.delete(`/exam-subjects/${r.id}/`),
          done: t('form.deleted'),
        },
      ]}
    />
  );
}
