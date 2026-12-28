import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { ResourcePage, type FormConfig } from '@/components/ResourcePage';
import { api } from '@/lib/api';
import { requiredId, requiredText } from '@/lib/schema';
import { useMoney } from '@/lib/session';
import { sources } from '../shared';
import { amount, frequencyOptions } from './model';

interface Structure {
  id: number;
  academic_year_name: string;
  class_name: string;
  fee_type_name: string;
  amount: string;
  frequency: string;
}

const schema = z.object({
  academic_year: requiredId(),
  school_class: requiredId(),
  fee_type: requiredId(),
  amount: amount(),
  frequency: requiredText(),
});

export default function StructuresPage() {
  const { t } = useTranslation();
  const money = useMoney();
  const form: FormConfig = {
    schema,
    defaults: {
      academic_year: '',
      school_class: '',
      fee_type: '',
      amount: '',
      frequency: 'monthly',
    },
    fields: [
      { name: 'academic_year', label: t('field.year'), type: 'select', source: sources.years },
      { name: 'school_class', label: t('field.class'), type: 'select', source: sources.classes },
      { name: 'fee_type', label: t('fees.type'), type: 'select', source: sources.feeTypes },
      { name: 'amount', label: t('fees.amount'), type: 'number' },
      {
        name: 'frequency',
        label: t('fees.frequency'),
        type: 'select',
        options: frequencyOptions(t),
      },
    ],
  };
  return (
    <ResourcePage<Structure>
      title={t('nav.structures')}
      addLabel={t('add.structures')}
      text={t('fees.structuresText')}
      trail={[t('nav.feesGroup')]}
      endpoint="/fee-structures/"
      manage="fees.manage"
      create={form}
      edit={form}
      filters={[
        { name: 'academic_year', label: t('field.year'), source: sources.years },
        { name: 'school_class', label: t('field.class'), source: sources.classes },
      ]}
      columns={[
        {
          key: 'class',
          label: t('field.class'),
          sort: 'school_class__order',
          render: (r) => r.class_name,
        },
        {
          key: 'type',
          label: t('fees.type'),
          sort: 'fee_type__name',
          render: (r) => r.fee_type_name,
        },
        {
          key: 'amount',
          numeric: true,
          label: t('fees.amount'),
          sort: 'amount',
          render: (r) => money(r.amount),
        },
        {
          key: 'frequency',
          label: t('fees.frequency'),
          render: (r) => t(`frequency.${r.frequency}`),
        },
        { key: 'year', label: t('field.year'), render: (r) => r.academic_year_name },
      ]}
      rowActions={[
        {
          label: t('action.delete'),
          confirm: t('fees.deleteText'),
          danger: true,
          run: (r) => api.delete(`/fee-structures/${r.id}/`),
          done: t('form.deleted'),
        },
      ]}
    />
  );
}
