import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Badge } from '@/components/Badge';
import { ResourcePage } from '@/components/ResourcePage';
import { api, download } from '@/lib/api';
import { useDates, useMoney } from '@/lib/session';
import { methodOptions, reasonForm, type Payment } from './model';

export default function PaymentsPage() {
  const { t } = useTranslation();
  const dates = useDates();
  const money = useMoney();
  return (
    <ResourcePage<Payment>
      title={t('nav.payments')}
      text={t('fees.paymentsText')}
      trail={[t('nav.feesGroup')]}
      endpoint="/payments/"
      manage="fees.manage"
      filters={[{ name: 'method', label: t('fees.method'), options: methodOptions(t) }]}
      columns={[
        {
          key: 'no',
          label: t('fees.receiptNo'),
          sort: 'receipt_no',
          render: (r) => r.receipt_no,
        },
        { key: 'date', label: t('field.date'), sort: 'date', render: (r) => dates.date(r.date) },
        {
          key: 'student',
          label: t('field.student'),
          render: (r) => (
            <Link to={`/students/${r.student}`} className="text-brand-700 underline">
              {r.student_name}
            </Link>
          ),
        },
        { key: 'method', label: t('fees.method'), render: (r) => t(`method.${r.method}`) },
        {
          key: 'amount',
          numeric: true,
          label: t('fees.amount'),
          sort: 'amount',
          render: (r) => (r.kind === 'reversal' ? `−${money(r.amount)}` : money(r.amount)),
        },
        {
          key: 'state',
          label: t('field.status'),
          render: (r) => {
            if (r.reverses_no) return <Badge>{t('fees.reverses', { no: r.reverses_no })}</Badge>;
            if (r.reversed_by_no)
              return <Badge>{t('fees.reversedBy', { no: r.reversed_by_no })}</Badge>;
            return <Badge tone="green">{t('fees.completed')}</Badge>;
          },
        },
      ]}
      viewActions={[
        { label: t('fees.receipt'), run: (r) => download(`/payments/${r.id}/receipt/`) },
      ]}
      rowActions={[
        {
          label: t('fees.reverse'),
          confirm: t('fees.reverseText'),
          visible: (r) => r.kind === 'payment' && !r.reversed_by_no,
          form: reasonForm(t),
          run: (r, body) => api.post(`/payments/${r.id}/reverse/`, body),
          done: t('fees.reversedDone'),
        },
      ]}
    />
  );
}
