import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { ResourcePage } from '@/components/ResourcePage';
import { requiredDecimal, requiredText } from '@/lib/schema';
import { activeColumn, activeFilter, archiveActions } from '../archive';

export interface PayComponent {
  id: number;
  name: string;
  kind: 'allowance' | 'deduction' | 'employer';
  percent: string | null;
  is_active: boolean;
}

const schema = z.object({
  name: requiredText(100),
  kind: requiredText(),
  percent: z.union([
    z.literal('').transform(() => null),
    requiredDecimal().refine((v) => Number(v) > 0 && Number(v) <= 100, 'validation.percent'),
  ]),
});

export default function ComponentsPage() {
  const { t } = useTranslation();
  const form = {
    schema,
    defaults: { name: '', kind: '', percent: '' },
    fields: [
      { name: 'name', label: t('field.name') },
      {
        name: 'kind',
        label: t('pay.kind'),
        type: 'select' as const,
        options: ['allowance', 'deduction', 'employer'].map((value) => ({
          value,
          label: t(`pay.${value}`),
        })),
      },
      {
        name: 'percent',
        label: t('pay.percent'),
        type: 'number' as const,
        optional: true,
        help: t('pay.percentHelp'),
      },
    ],
  };
  return (
    <ResourcePage<PayComponent>
      title={t('nav.payComponents')}
      addLabel={t('add.payComponents')}
      text={t('pay.componentsText')}
      trail={[t('nav.payGroup')]}
      endpoint="/salary-components/"
      manage="payroll.manage"
      create={form}
      edit={form}
      filters={[activeFilter(t)]}
      columns={[
        { key: 'name', label: t('field.name'), sort: 'name', render: (r) => r.name },
        { key: 'kind', label: t('pay.kind'), render: (r) => t(`pay.${r.kind}`) },
        {
          key: 'percent',
          label: t('pay.percent'),
          render: (r) => (r.percent ? `${Number(r.percent)}%` : t('pay.fixed')),
        },
        activeColumn(t),
      ]}
      rowActions={archiveActions(t, '/salary-components/')}
    />
  );
}
