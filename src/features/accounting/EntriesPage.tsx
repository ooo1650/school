import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { Badge } from '@/components/Badge';
import { ResourcePage } from '@/components/ResourcePage';
import { api } from '@/lib/api';
import { optionalText, requiredDate, requiredId, requiredText } from '@/lib/schema';
import { useDates, useMoney, useSession } from '@/lib/session';
import { amount, methodOptions, reasonForm } from '../fees/model';
import { todayIn } from '../shared';

interface Entry {
  id: number;
  voucher_no: string;
  category_name: string;
  kind: 'income' | 'expense';
  date: string;
  amount: string;
  party: string;
  description: string;
  method: string;
  bill_no: string;
  reverses_no: string | null;
  reversed_by_no: string | null;
}

const schema = z.object({
  category: requiredId(),
  amount: amount(),
  date: requiredDate(),
  party: requiredText(150),
  method: requiredText(),
  bill_no: optionalText(60),
  description: optionalText(300),
});

export default function EntriesPage() {
  const { t } = useTranslation();
  const dates = useDates();
  const money = useMoney();
  const today = todayIn(useSession().school?.timezone);
  return (
    <ResourcePage<Entry>
      title={t('nav.entries')}
      text={t('accounts.entriesText')}
      trail={[t('nav.accountsGroup')]}
      endpoint="/account-entries/"
      manage="accounting.manage"
      addLabel={t('accounts.add')}
      create={{
        schema,
        defaults: {
          category: '',
          amount: '',
          date: today,
          party: '',
          method: 'cash',
          bill_no: '',
          description: '',
        },
        fields: [
          {
            name: 'category',
            label: t('accounts.category'),
            type: 'select',
            source: {
              endpoint: '/account-categories/',
              params: { is_active: true },
              label: (row: { name: string; kind: string }) =>
                `${t(`accounts.${row.kind}`)}: ${row.name}`,
            },
          },
          { name: 'amount', label: t('fees.amount'), type: 'number' },
          { name: 'date', label: t('field.date'), type: 'date' },
          { name: 'party', label: t('accounts.party') },
          { name: 'method', label: t('fees.method'), type: 'select', options: methodOptions(t) },
          { name: 'bill_no', label: t('accounts.billNo'), optional: true },
          { name: 'description', label: t('fees.note'), optional: true },
        ],
      }}
      filters={[
        {
          name: 'category__kind',
          label: t('accounts.kind'),
          options: ['income', 'expense'].map((value) => ({ value, label: t(`accounts.${value}`) })),
        },
        { name: 'method', label: t('fees.method'), options: methodOptions(t) },
      ]}
      columns={[
        { key: 'no', label: t('accounts.voucher'), render: (r) => r.voucher_no },
        { key: 'date', label: t('field.date'), sort: 'date', render: (r) => dates.date(r.date) },
        {
          key: 'party',
          label: t('accounts.party'),
          render: (r) => (
            <>
              {r.party}
              <span className="block text-sm text-slate-600">
                {[r.category_name, r.bill_no, r.description].filter(Boolean).join(' · ')}
              </span>
            </>
          ),
        },
        {
          key: 'amount',
          numeric: true,
          label: t('fees.amount'),
          sort: 'amount',
          render: (r) => <strong className="font-semibold">{money(r.amount)}</strong>,
        },
        {
          key: 'kind',
          label: t('accounts.kind'),
          render: (r) => (
            <>
              <Badge tone={r.kind === 'income' ? 'green' : 'amber'}>
                {t(`accounts.${r.kind}`)}
              </Badge>
              {(r.reverses_no || r.reversed_by_no) && (
                <span className="block text-sm text-slate-600">
                  {r.reverses_no
                    ? t('fees.reverses', { no: r.reverses_no })
                    : t('fees.reversedBy', { no: r.reversed_by_no })}
                </span>
              )}
            </>
          ),
        },
      ]}
      rowActions={[
        {
          label: t('fees.reverse'),
          confirm: t('accounts.reverseText'),
          danger: true,
          visible: (r) => !r.reverses_no && !r.reversed_by_no,
          form: reasonForm(t),
          run: (r, body) => api.post(`/account-entries/${r.id}/reverse/`, body),
          done: t('accounts.reversed'),
        },
      ]}
    />
  );
}
