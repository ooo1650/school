import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { ResourcePage, type FormConfig } from '@/components/ResourcePage';
import { api } from '@/lib/api';
import { requiredDecimal, requiredText } from '@/lib/schema';

interface Band {
  id: number;
  min_percent: string;
  grade: string;
  point: string;
}

const schema = z.object({
  grade: requiredText(5),
  min_percent: requiredDecimal(),
  point: requiredDecimal(),
});

export default function GradesPage() {
  const { t } = useTranslation();
  const form: FormConfig = {
    schema,
    defaults: { grade: '', min_percent: '', point: '' },
    fields: [
      { name: 'grade', label: t('exams.grade') },
      { name: 'min_percent', label: t('exams.from'), type: 'number' },
      { name: 'point', label: t('exams.point'), type: 'number' },
    ],
  };
  return (
    <ResourcePage<Band>
      title={t('nav.grades')}
      addLabel={t('add.grades')}
      text={t('exams.gradesText')}
      trail={[t('nav.examsGroup')]}
      endpoint="/grade-bands/"
      manage="exams.manage"
      searchable={false}
      create={form}
      edit={form}
      columns={[
        { key: 'grade', label: t('exams.grade'), render: (r) => r.grade },
        {
          key: 'from',
          label: t('exams.from'),
          sort: 'min_percent',
          render: (r) => `${r.min_percent}%`,
        },
        { key: 'point', label: t('exams.point'), render: (r) => r.point },
      ]}
      rowActions={[
        {
          label: t('action.delete'),
          confirm: t('confirm.delete'),
          danger: true,
          run: (r) => api.delete(`/grade-bands/${r.id}/`),
          done: t('form.deleted'),
        },
      ]}
    />
  );
}
