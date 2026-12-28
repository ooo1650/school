import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { ResourcePage } from '@/components/ResourcePage';
import { api } from '@/lib/api';
import { optionalText, requiredDecimal, requiredId, requiredText } from '@/lib/schema';
import { sources } from '../shared';

interface Scholarship {
  id: number;
  student_name: string;
  academic_year_name: string;
  fee_type_name: string;
  kind: string;
  percent: string;
  note: string;
}

const KINDS = ['quota', 'merit', 'need', 'sibling', 'staff_child', 'other'];
const shape = {
  academic_year: requiredId(),
  fee_type: requiredId(),
  kind: requiredText(),
  percent: requiredDecimal().refine((v) => Number(v) > 0 && Number(v) <= 100, 'validation.percent'),
  note: optionalText(200),
};

export default function ScholarshipsPage() {
  const { t } = useTranslation();
  const kinds = KINDS.map((value) => ({ value, label: t(`scholarships.${value}`) }));
  const defaults = { academic_year: '', fee_type: '', kind: '', percent: '', note: '' };
  const fields = [
    {
      name: 'academic_year',
      label: t('field.year'),
      type: 'select' as const,
      source: sources.years,
    },
    { name: 'fee_type', label: t('fees.type'), type: 'select' as const, source: sources.feeTypes },
    { name: 'kind', label: t('scholarships.kind'), type: 'select' as const, options: kinds },
    { name: 'percent', label: t('scholarships.percent'), type: 'number' as const },
    { name: 'note', label: t('fees.note'), optional: true },
  ];
  return (
    <ResourcePage<Scholarship>
      title={t('nav.scholarships')}
      text={t('scholarships.text')}
      trail={[t('nav.feesGroup')]}
      endpoint="/scholarships/"
      manage="fees.manage"
      addLabel={t('scholarships.add')}
      create={{
        schema: z.object({ student: requiredId(), ...shape }),
        defaults: { student: '', ...defaults },
        fields: [
          {
            name: 'student',
            label: t('field.student'),
            type: 'search',
            source: sources.students,
          },
          ...fields,
        ],
      }}
      edit={{ schema: z.object(shape), defaults, fields }}
      filters={[
        { name: 'academic_year', label: t('field.year'), source: sources.years },
        { name: 'kind', label: t('scholarships.kind'), options: kinds },
      ]}
      columns={[
        {
          key: 'student',
          label: t('field.student'),
          sort: 'student__full_name',
          render: (r) => <strong className="font-medium">{r.student_name}</strong>,
        },
        { key: 'kind', label: t('scholarships.kind'), render: (r) => t(`scholarships.${r.kind}`) },
        {
          key: 'percent',
          label: t('fees.discount'),
          sort: 'percent',
          render: (r) =>
            t('scholarships.off', { percent: Number(r.percent), fee: r.fee_type_name }),
        },
        { key: 'year', label: t('field.year'), render: (r) => r.academic_year_name },
      ]}
      rowActions={[
        {
          label: t('action.delete'),
          confirm: t('fees.deleteText'),
          danger: true,
          run: (r) => api.delete(`/scholarships/${r.id}/`),
          done: t('form.deleted'),
        },
      ]}
    />
  );
}
