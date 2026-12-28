import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { AsyncButton } from '@/components/AsyncButton';
import { DataTable } from '@/components/DataTable';
import { FormButton } from '@/components/FormButton';
import { Panel } from '@/components/Panel';
import { ErrorState, LoadingState } from '@/components/states';
import { api, download, listAll } from '@/lib/api';
import { isPositive } from '@/lib/money';
import { useCan, useDates, useMoney, useSession } from '@/lib/session';
import { todayIn } from '../shared';
import { extraFeeForm, paymentForm, type Balance, type Invoice, type Payment } from './model';

/** One student's fee account: totals, invoices and payments. */
export function StudentFees({ studentId }: { studentId: number }) {
  const { t } = useTranslation();
  const money = useMoney();
  const dates = useDates();
  const today = todayIn(useSession().school?.timezone);
  const canManage = useCan()({ permission: 'fees.manage' });
  const query = useQuery({
    queryKey: ['student-fees', studentId],
    queryFn: async () => {
      const [balance, invoices, payments] = await Promise.all([
        api.get<Balance>(`/fee-balances/${studentId}/`),
        listAll<Invoice>('/invoices/', { student: studentId }),
        listAll<Payment>('/payments/', { student: studentId }),
      ]);
      return { balance, invoices, payments };
    },
  });

  let body = <LoadingState />;
  if (query.isError) {
    body = <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  } else if (query.data) {
    const { balance, invoices, payments } = query.data;
    body = (
      <>
        <dl className="grid grid-cols-2 gap-4 border-b border-slate-200 p-5 lg:grid-cols-4">
          {(['billed', 'paid', 'balance', 'overdue'] as const).map((key) => (
            <div key={key}>
              <dt className="text-sm text-slate-600">{t(`fees.${key}`)}</dt>
              <dd
                className={`text-lg font-semibold tabular-nums ${key === 'overdue' && isPositive(balance.overdue) ? 'text-red-700' : ''}`}
              >
                {money(balance[key])}
              </dd>
            </div>
          ))}
        </dl>
        {invoices.length === 0 ? (
          <p className="p-5 text-slate-600">{t('fees.noInvoices')}</p>
        ) : (
          <DataTable
            caption={t('nav.invoices')}
            rows={invoices}
            columns={[
              { key: 'title', label: t('nav.invoices'), render: (r) => r.title },
              { key: 'due', label: t('fees.dueDate'), render: (r) => dates.date(r.due_date) },
              {
                key: 'total',
                numeric: true,
                label: t('fees.total'),
                render: (r) => money(r.total),
              },
              {
                key: 'balance',
                numeric: true,
                label: t('fees.balance'),
                render: (r) => (r.status === 'cancelled' ? t('fees.cancelled') : money(r.balance)),
              },
            ]}
            actions={(r) => (
              <AsyncButton label={t('action.pdf')} run={() => download(`/invoices/${r.id}/pdf/`)} />
            )}
          />
        )}
        {payments.length > 0 && (
          <div className="border-t border-slate-200">
            <DataTable
              caption={t('nav.payments')}
              rows={payments}
              columns={[
                { key: 'no', label: t('fees.receiptNo'), render: (r) => r.receipt_no },
                { key: 'date', label: t('field.date'), render: (r) => dates.date(r.date) },
                { key: 'method', label: t('fees.method'), render: (r) => t(`method.${r.method}`) },
                {
                  key: 'amount',
                  numeric: true,
                  label: t('fees.amount'),
                  render: (r) => (r.kind === 'reversal' ? `−${money(r.amount)}` : money(r.amount)),
                },
              ]}
              actions={(r) => (
                <AsyncButton
                  label={t('fees.receipt')}
                  run={() => download(`/payments/${r.id}/receipt/`)}
                />
              )}
            />
          </div>
        )}
      </>
    );
  }

  return (
    <Panel
      title={t('nav.feesGroup')}
      actions={
        canManage &&
        query.data && (
          <>
            <FormButton
              label={t('fees.addExtra')}
              text={t('fees.addExtraText')}
              form={extraFeeForm(t)}
              onSubmit={(values) =>
                api.post('/student-fees/', { ...(values as object), student: studentId })
              }
            />
            {isPositive(query.data.balance.balance) && (
              <FormButton
                variant="primary"
                label={t('fees.recordPayment')}
                text={t('fees.recordText')}
                form={paymentForm(t, today, query.data.balance.balance)}
                onSubmit={(values) =>
                  api.post('/payments/', { ...(values as object), student: studentId })
                }
                done={t('fees.recorded')}
              />
            )}
          </>
        )
      }
    >
      {body}
    </Panel>
  );
}
