import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { AsyncButton } from '@/components/AsyncButton';
import { Button } from '@/components/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ResourcePage } from '@/components/ResourcePage';
import { useToast } from '@/components/Toast';
import { api, download } from '@/lib/api';
import { isPositive } from '@/lib/money';
import { useCan, useMoney, useSession } from '@/lib/session';
import { sources, todayIn } from '../shared';
import { extraFeeForm, paymentForm, type Balance } from './model';

export default function BalancesPage() {
  const { t } = useTranslation();
  const money = useMoney();
  const today = todayIn(useSession().school?.timezone);
  const canManage = useCan()({ permission: 'fees.manage' });
  const [params] = useSearchParams();
  const [reminding, setReminding] = useState(false);
  const toast = useToast();
  const yesNo = [
    { value: 'true', label: t('state.yes') },
    { value: 'false', label: t('state.no') },
  ];
  return (
    <ResourcePage<Balance>
      title={t('nav.balances')}
      text={canManage ? t('fees.balancesText') : undefined}
      trail={[t('nav.feesGroup')]}
      endpoint="/fee-balances/"
      manage="fees.manage"
      headerActions={
        canManage && (
          <>
            <Button variant="secondary" onClick={() => setReminding(true)}>
              {t('fees.remind')}
            </Button>
            <AsyncButton
              variant="secondary"
              label={t('students.export')}
              run={() => download('/fee-balances/export/', Object.fromEntries(params))}
            />
            {reminding && (
              <ConfirmDialog
                title={t('fees.remind')}
                text={t(params.size ? 'fees.remindFiltered' : 'fees.remindAll')}
                confirmLabel={t('fees.remindSend')}
                onConfirm={async () => {
                  const filters = new URLSearchParams(params);
                  filters.delete('page');
                  const result = await api.post<{ queued: number; no_mobile: number }>(
                    `/fee-balances/remind/?${filters}`,
                  );
                  toast(t('fees.reminded', result));
                }}
                onClose={() => setReminding(false)}
              />
            )}
          </>
        )
      }
      filters={
        canManage
          ? [
              { name: 'school_class', label: t('field.class'), source: sources.classes },
              { name: 'owing', label: t('fees.owing'), options: yesNo },
              { name: 'overdue', label: t('fees.isOverdue'), options: yesNo },
            ]
          : []
      }
      columns={[
        {
          key: 'name',
          label: t('field.fullName'),
          sort: 'full_name',
          render: (r) => (
            <Link to={`/students/${r.id}`} className="font-medium text-brand-700 underline">
              {r.full_name}
            </Link>
          ),
        },
        {
          key: 'class',
          label: t('field.class'),
          render: (r) => `${r.class_name ?? '–'} ${r.section_name ?? ''}`,
        },
        {
          key: 'billed',
          numeric: true,
          label: t('fees.billed'),
          sort: 'billed',
          render: (r) => money(r.billed),
        },
        {
          key: 'paid',
          numeric: true,
          label: t('fees.paid'),
          sort: 'paid',
          render: (r) => money(r.paid),
        },
        {
          key: 'balance',
          numeric: true,
          label: t('fees.balance'),
          sort: 'balance',
          render: (r) => <strong className="font-semibold">{money(r.balance)}</strong>,
        },
        {
          key: 'overdue',
          label: t('fees.overdue'),
          sort: 'overdue',
          render: (r) => (
            <span className={isPositive(r.overdue) ? 'font-medium text-red-700' : ''}>
              {money(r.overdue)}
            </span>
          ),
        },
      ]}
      rowActions={[
        {
          label: t('fees.recordPayment'),
          confirm: t('fees.recordText'),
          visible: (r) => isPositive(r.balance),
          form: (r) => paymentForm(t, today, r.balance),
          run: (r, body) => api.post('/payments/', { ...(body as object), student: r.id }),
          done: t('fees.recorded'),
        },
        {
          label: t('fees.addExtra'),
          confirm: t('fees.addExtraText'),
          form: extraFeeForm(t),
          run: (r, body) => api.post('/student-fees/', { ...(body as object), student: r.id }),
        },
      ]}
    />
  );
}
