import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { z } from 'zod';
import { Badge } from '@/components/Badge';
import { ResourcePage } from '@/components/ResourcePage';
import { api } from '@/lib/api';
import { requiredDate, requiredText } from '@/lib/schema';
import { useDates, useMoney } from '@/lib/session';

interface Run {
  id: number;
  title: string;
  start_date: string;
  end_date: string;
  status: 'draft' | 'finalised';
  payslip_count: number;
  paid_count: number;
  total: string | null;
}

const schema = z
  .object({ title: requiredText(50), start_date: requiredDate(), end_date: requiredDate() })
  .refine((v) => v.end_date >= v.start_date, {
    path: ['end_date'],
    message: 'validation.dateOrder',
  });

export default function RunsPage() {
  const { t } = useTranslation();
  const dates = useDates();
  const money = useMoney();
  return (
    <ResourcePage<Run>
      title={t('nav.payRuns')}
      addLabel={t('add.payRuns')}
      text={t('pay.runsText')}
      trail={[t('nav.payGroup')]}
      endpoint="/payroll-runs/"
      manage="payroll.manage"
      create={{
        schema,
        defaults: { title: '', start_date: '', end_date: '' },
        fields: [
          { name: 'title', label: t('field.name'), help: t('pay.runHelp') },
          { name: 'start_date', label: t('field.startDate'), type: 'date' },
          { name: 'end_date', label: t('field.endDate'), type: 'date' },
        ],
      }}
      columns={[
        {
          key: 'title',
          label: t('field.name'),
          sort: 'title',
          render: (r) => (
            <Link to={`/pay/payslips?run=${r.id}`} className="text-brand-700 underline">
              {r.title}
            </Link>
          ),
        },
        {
          key: 'period',
          label: t('pay.period'),
          sort: 'start_date',
          render: (r) => `${dates.date(r.start_date)} – ${dates.date(r.end_date)}`,
        },
        {
          key: 'total',
          numeric: true,
          label: t('fees.total'),
          render: (r) => money(r.total ?? '0'),
        },
        {
          key: 'paid',
          label: t('pay.paidCount'),
          render: (r) => t('pay.of', { paid: r.paid_count, count: r.payslip_count }),
        },
        {
          key: 'status',
          label: t('field.status'),
          render: (r) => (
            <Badge tone={r.status === 'finalised' ? 'green' : 'brand'}>
              {t(`pay.${r.status}`)}
            </Badge>
          ),
        },
      ]}
      rowActions={[
        {
          label: t('pay.addMissing'),
          confirm: t('pay.addMissingText'),
          visible: (r) => r.status === 'draft',
          run: (r) => api.post(`/payroll-runs/${r.id}/add-missing/`),
        },
        {
          label: t('pay.finalise'),
          confirm: t('pay.finaliseText'),
          visible: (r) => r.status === 'draft' && r.payslip_count > 0,
          run: (r) => api.post(`/payroll-runs/${r.id}/finalise/`),
        },
      ]}
    />
  );
}
