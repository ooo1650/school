import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { z } from 'zod';
import { ResourcePage, type FormConfig } from '@/components/ResourcePage';
import { ErrorState, LoadingState } from '@/components/states';
import { api, listAll } from '@/lib/api';
import { isPositive } from '@/lib/money';
import { requiredDate } from '@/lib/schema';
import { useMoney, useSession } from '@/lib/session';
import { amount } from '../fees/model';
import { todayIn } from '../shared';

interface StaffPay {
  id: number;
  staff_no: string;
  full_name: string;
  designation_name: string | null;
  status: string;
  current_basic: string | null;
  current_items: { component: number; name: string; kind: string; amount: string }[];
  paid: string;
  unpaid: string;
}

interface Component {
  id: number;
  name: string;
  kind: string;
  /** A share of basic pay. The server works out the amount. */
  percent?: string | null;
}

const optionalAmount = () => z.union([z.literal(''), z.literal('0'), amount()]);

export default function StaffPayPage() {
  const { t } = useTranslation();
  const money = useMoney();
  const today = todayIn(useSession().school?.timezone);
  const components = useQuery({
    queryKey: ['options', 'salary-components'],
    queryFn: () => listAll<Component>('/salary-components/', { is_active: true }),
  });
  if (components.isPending) return <LoadingState />;
  if (components.isError)
    return <ErrorState error={components.error} onRetry={() => void components.refetch()} />;

  const salaryForm = (row: StaffPay): FormConfig => {
    const now = new Map(row.current_items.map((item) => [item.component, item]));
    // An archived line the person still receives stays in the form.
    const active = new Set(components.data.map((line) => line.id));
    const lines: Component[] = [
      ...components.data,
      ...row.current_items
        .filter((item) => !active.has(item.component))
        .map((item) => ({ id: item.component, name: item.name, kind: item.kind })),
    ];
    return {
      schema: z.object({
        effective_from: requiredDate(),
        basic: amount(),
        ...Object.fromEntries(
          lines.map((line) => [`line_${line.id}`, line.percent ? z.boolean() : optionalAmount()]),
        ),
      }),
      defaults: {
        effective_from: today,
        basic: row.current_basic ?? '',
        ...Object.fromEntries(
          lines.map((line) => [
            `line_${line.id}`,
            line.percent ? now.has(line.id) : (now.get(line.id)?.amount ?? ''),
          ]),
        ),
      },
      fields: [
        {
          name: 'effective_from',
          label: t('pay.from'),
          type: 'date',
          help: t('pay.fromHelp'),
        },
        { name: 'basic', label: t('pay.basic'), type: 'number' },
        ...lines.map((line) => ({
          name: `line_${line.id}`,
          label: `${line.name} (${t(`pay.${line.kind}`)})`,
          optional: true,
          ...(line.percent
            ? {
                type: 'checkbox' as const,
                help: t('pay.ofBasic', { percent: Number(line.percent) }),
              }
            : { type: 'number' as const }),
        })),
      ],
      toBody: (values) => ({
        staff: row.id,
        effective_from: values.effective_from as string,
        basic: values.basic as string,
        items: lines.flatMap((line) => {
          const value: unknown = values[`line_${line.id}`];
          if (line.percent) return value ? [{ component: line.id }] : [];
          return isPositive(String(value ?? ''))
            ? [{ component: line.id, amount: String(value) }]
            : [];
        }),
      }),
    };
  };

  return (
    <ResourcePage<StaffPay>
      title={t('nav.staffPay')}
      text={t('pay.staffText')}
      trail={[t('nav.payGroup')]}
      endpoint="/staff-pay/"
      manage="payroll.manage"
      filters={[
        {
          name: 'status',
          label: t('field.status'),
          options: ['active', 'left'].map((value) => ({
            value,
            label: t(`studentStatus.${value}`),
          })),
        },
      ]}
      columns={[
        {
          key: 'name',
          label: t('field.fullName'),
          sort: 'full_name',
          render: (r) => (
            <Link to={`/pay/payslips?staff=${r.id}`} className="text-brand-700 underline">
              {r.full_name}
            </Link>
          ),
        },
        { key: 'job', label: t('staff.designation'), render: (r) => r.designation_name ?? '–' },
        {
          key: 'basic',
          numeric: true,
          label: t('pay.basic'),
          render: (r) => (r.current_basic ? money(r.current_basic) : t('pay.notSet')),
        },
        { key: 'paid', numeric: true, label: t('pay.paidTotal'), render: (r) => money(r.paid) },
        {
          key: 'unpaid',
          label: t('pay.unpaidTotal'),
          sort: 'unpaid',
          render: (r) => (
            <span className={isPositive(r.unpaid) ? 'font-medium text-red-700' : ''}>
              {money(r.unpaid)}
            </span>
          ),
        },
      ]}
      rowActions={[
        {
          label: t('pay.setSalary'),
          confirm: t('pay.setSalaryText'),
          visible: (r) => r.status === 'active',
          form: salaryForm,
          run: (_, body) => api.post('/salaries/', body),
        },
      ]}
    />
  );
}
