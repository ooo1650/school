import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { z } from 'zod';
import { Badge } from '@/components/Badge';
import { FormButton } from '@/components/FormButton';
import { ResourcePage, type FormConfig } from '@/components/ResourcePage';
import { api, download } from '@/lib/api';
import { isPositive } from '@/lib/money';
import { requiredDate, requiredId, requiredText } from '@/lib/schema';
import { useCan, useDates, useMoney, useSession } from '@/lib/session';
import { sources, todayIn } from '../shared';
import { amount, frequencyOptions, reasonForm, type Invoice } from './model';

const billSchema = z
  .object({
    academic_year: requiredId(),
    school_class: requiredId(),
    title: requiredText(100),
    issue_date: requiredDate(),
    due_date: requiredDate(),
    frequencies: z.array(z.string()).min(1, 'validation.chooseOne'),
  })
  .refine((v) => v.due_date >= v.issue_date, {
    path: ['due_date'],
    message: 'validation.dateOrder',
  });
const discountSchema = z.object({ amount: amount(), reason: requiredText() });

function InvoiceStatus({ invoice }: { invoice: Invoice }) {
  const { t } = useTranslation();
  if (invoice.status === 'cancelled') return <Badge>{t('fees.cancelled')}</Badge>;
  if (!isPositive(invoice.balance)) return <Badge tone="green">{t('fees.isPaid')}</Badge>;
  return <Badge tone="brand">{t(isPositive(invoice.paid) ? 'fees.partly' : 'fees.unpaid')}</Badge>;
}

export default function InvoicesPage() {
  const { t } = useTranslation();
  const dates = useDates();
  const money = useMoney();
  const today = todayIn(useSession().school?.timezone);
  const canManage = useCan()({ permission: 'fees.manage' });
  const billForm: FormConfig = {
    schema: billSchema,
    defaults: {
      academic_year: '',
      school_class: '',
      title: '',
      issue_date: today,
      due_date: '',
      frequencies: ['monthly'],
    },
    fields: [
      { name: 'academic_year', label: t('field.year'), type: 'select', source: sources.years },
      { name: 'school_class', label: t('field.class'), type: 'select', source: sources.classes },
      { name: 'title', label: t('fees.invoiceTitle'), help: t('fees.invoiceTitleHelp') },
      { name: 'issue_date', label: t('fees.issueDate'), type: 'date' },
      { name: 'due_date', label: t('fees.dueDate'), type: 'date' },
      {
        name: 'frequencies',
        label: t('fees.include'),
        type: 'checklist',
        options: frequencyOptions(t),
        help: t('fees.includeHelp'),
      },
    ],
  };
  return (
    <ResourcePage<Invoice>
      title={t('nav.invoices')}
      trail={[t('nav.feesGroup')]}
      endpoint="/invoices/"
      manage="fees.manage"
      mainAction={
        canManage && (
          <FormButton
            floating
            size="normal"
            variant="primary"
            label={t('fees.billClass')}
            text={t('fees.billText')}
            form={billForm}
            onSubmit={(body) => api.post('/invoices/', body)}
            done={(result) =>
              t('fees.billedResult', { ...(result as { created: number; skipped: number }) })
            }
          />
        )
      }
      filters={[
        {
          name: 'unpaid',
          label: t('field.status'),
          options: [
            { value: 'true', label: t('fees.unpaid') },
            { value: 'false', label: t('fees.settled') },
          ],
        },
      ]}
      columns={[
        { key: 'no', label: t('fees.invoiceNo'), render: (r) => r.invoice_no },
        {
          key: 'student',
          label: t('field.student'),
          render: (r) => (
            <Link to={`/students/${r.student}`} className="text-brand-700 underline">
              {r.student_name}
            </Link>
          ),
        },
        { key: 'title', label: t('fees.invoiceTitle'), render: (r) => r.title },
        {
          key: 'due',
          label: t('fees.dueDate'),
          sort: 'due_date',
          render: (r) => dates.date(r.due_date),
        },
        { key: 'total', numeric: true, label: t('fees.total'), render: (r) => money(r.total) },
        {
          key: 'balance',
          numeric: true,
          label: t('fees.balance'),
          sort: 'balance',
          // Nothing is owed on a cancelled invoice.
          render: (r) => (r.status === 'cancelled' ? '–' : money(r.balance)),
        },
        {
          key: 'status',
          label: t('field.status'),
          render: (r) => <InvoiceStatus invoice={r} />,
        },
      ]}
      viewActions={[{ label: t('action.pdf'), run: (r) => download(`/invoices/${r.id}/pdf/`) }]}
      rowActions={[
        {
          label: t('fees.discount'),
          confirm: t('fees.discountText'),
          visible: (r) => r.status === 'issued' && isPositive(r.balance),
          form: {
            schema: discountSchema,
            defaults: { amount: '', reason: '' },
            fields: [
              { name: 'amount', label: t('fees.amount'), type: 'number' },
              { name: 'reason', label: t('field.reason') },
            ],
          },
          run: (r, body) => api.post(`/invoices/${r.id}/discount/`, body),
        },
        {
          label: t('fees.cancelInvoice'),
          confirm: t('fees.cancelText'),
          visible: (r) => r.status === 'issued' && !isPositive(r.paid),
          form: reasonForm(t),
          run: (r, body) => api.post(`/invoices/${r.id}/cancel/`, body),
        },
      ]}
    />
  );
}
