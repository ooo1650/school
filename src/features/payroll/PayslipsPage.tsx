import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { Badge } from '@/components/Badge';
import { ResourcePage } from '@/components/ResourcePage';
import { api, download } from '@/lib/api';
import { optionalText, requiredDate, requiredId, requiredText } from '@/lib/schema';
import { useCan, useDates, useMoney, useSession } from '@/lib/session';
import { amount, methodOptions } from '../fees/model';
import { todayIn } from '../shared';

interface Payslip {
  id: number;
  run_title: string;
  run_status: 'draft' | 'finalised';
  staff_name: string;
  basic: string;
  allowances: string;
  deductions: string;
  net: string;
  items: { id: number; name: string; kind: string; amount: string }[];
  paid_on: string | null;
}

const adjustSchema = z.object({
  name: requiredText(100),
  kind: requiredText(),
  amount: amount(),
});
const paySchema = z.object({
  paid_on: requiredDate(),
  method: requiredText(),
  reference: optionalText(100),
});
const removeSchema = z.object({ item: requiredId() });

export default function PayslipsPage() {
  const { t } = useTranslation();
  const dates = useDates();
  const money = useMoney();
  const today = todayIn(useSession().school?.timezone);
  const canManage = useCan()({ permission: 'payroll.manage' });
  return (
    <ResourcePage<Payslip>
      title={canManage ? t('nav.payslips') : t('pay.mine')}
      trail={[t('nav.payGroup')]}
      endpoint="/payslips/"
      manage="payroll.manage"
      searchable={canManage}
      filters={
        canManage
          ? [
              {
                name: 'run',
                label: t('nav.payRuns'),
                source: {
                  endpoint: '/payroll-runs/',
                  label: (row: { title: string }) => row.title,
                },
              },
              {
                name: 'staff',
                label: t('nav.staff'),
                source: {
                  endpoint: '/staff-pay/',
                  label: (row: { full_name: string }) => row.full_name,
                },
              },
              {
                name: 'paid',
                label: t('field.status'),
                options: [
                  { value: 'true', label: t('fees.isPaid') },
                  { value: 'false', label: t('fees.unpaid') },
                ],
              },
            ]
          : []
      }
      columns={[
        {
          key: 'staff',
          label: t('field.fullName'),
          sort: 'staff__full_name',
          render: (r) => r.staff_name,
        },
        {
          key: 'run',
          label: t('pay.period'),
          sort: 'run__start_date',
          render: (r) => r.run_title,
        },
        { key: 'basic', numeric: true, label: t('pay.basic'), render: (r) => money(r.basic) },
        {
          key: 'allowances',
          numeric: true,
          label: t('pay.allowances'),
          render: (r) => money(r.allowances),
        },
        {
          key: 'deductions',
          numeric: true,
          label: t('pay.deductions'),
          render: (r) => money(r.deductions),
        },
        {
          key: 'net',
          numeric: true,
          label: t('pay.net'),
          sort: 'net',
          render: (r) => <strong className="font-semibold">{money(r.net)}</strong>,
        },
        {
          key: 'status',
          label: t('field.status'),
          render: (r) => {
            if (r.paid_on)
              return <Badge tone="green">{t('pay.paidOn', { date: dates.date(r.paid_on) })}</Badge>;
            return (
              <Badge tone="brand">
                {t(r.run_status === 'draft' ? 'pay.draft' : 'fees.unpaid')}
              </Badge>
            );
          },
        },
      ]}
      viewActions={[{ label: t('action.pdf'), run: (r) => download(`/payslips/${r.id}/pdf/`) }]}
      rowActions={[
        {
          label: t('pay.adjust'),
          confirm: t('pay.adjustText'),
          visible: (r) => r.run_status === 'draft',
          form: {
            schema: adjustSchema,
            defaults: { name: '', kind: '', amount: '' },
            fields: [
              { name: 'name', label: t('field.name'), help: t('pay.adjustHelp') },
              {
                name: 'kind',
                label: t('pay.kind'),
                type: 'select',
                options: ['allowance', 'deduction'].map((value) => ({
                  value,
                  label: t(`pay.${value}`),
                })),
              },
              { name: 'amount', label: t('fees.amount'), type: 'number' },
            ],
          },
          run: (r, body) => api.post(`/payslips/${r.id}/adjust/`, body),
        },
        {
          label: t('pay.removeLine'),
          confirm: t('pay.removeLineText'),
          visible: (r) => r.run_status === 'draft' && r.items.length > 0,
          form: (r) => ({
            schema: removeSchema,
            defaults: { item: '' },
            fields: [
              {
                name: 'item',
                label: t('pay.line'),
                type: 'select',
                options: r.items.map((item) => ({
                  value: String(item.id),
                  label: `${item.name}: ${money(item.amount)}`,
                })),
              },
            ],
          }),
          run: (r, body) => api.post(`/payslips/${r.id}/remove-item/`, body),
        },
        {
          label: t('pay.markPaid'),
          confirm: t('pay.markPaidText'),
          visible: (r) => r.run_status === 'finalised' && !r.paid_on,
          form: {
            schema: paySchema,
            defaults: { paid_on: today, method: 'bank', reference: '' },
            fields: [
              { name: 'paid_on', label: t('field.date'), type: 'date' },
              {
                name: 'method',
                label: t('fees.method'),
                type: 'select',
                options: methodOptions(t, ['bank', 'cash', 'cheque']),
              },
              { name: 'reference', label: t('fees.reference'), optional: true },
            ],
          },
          run: (r, body) => api.post(`/payslips/${r.id}/pay/`, body),
        },
      ]}
    />
  );
}
