import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { AsyncButton } from '@/components/AsyncButton';
import { MonthPicker, useMonth } from '@/components/MonthPicker';
import { PageHeader } from '@/components/PageHeader';
import { ErrorState, LoadingState } from '@/components/states';
import { api, download } from '@/lib/api';
import { useMoney } from '@/lib/session';

interface Line {
  name: string;
  amount: string;
}
interface Summary {
  income: Line[];
  expense: Line[];
  total_income: string;
  total_expense: string;
  balance: string;
}

function Side({
  title,
  lines,
  total,
  bar,
}: {
  title: string;
  lines: Line[];
  total: string;
  bar: string;
}) {
  const { t } = useTranslation();
  const money = useMoney();
  const most = Math.max(...lines.map((line) => Number(line.amount)), 1);
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5">
      <h2 className="flex flex-wrap items-baseline justify-between gap-2 text-lg font-semibold">
        {title} <span className="tabular-nums">{money(total)}</span>
      </h2>
      {!lines.length && <p className="mt-3 text-slate-600">{t('accounts.nothing')}</p>}
      <ul className="mt-3 flex flex-col gap-3">
        {lines.map((line) => (
          <li key={line.name}>
            <span className="flex justify-between gap-4">
              {line.name}
              <span className="tabular-nums">{money(line.amount)}</span>
            </span>
            <span className="mt-1 block h-1.5 rounded-full bg-slate-100">
              <span
                className={`block h-full rounded-full ${bar}`}
                style={{ width: `${Math.max((Number(line.amount) / most) * 100, 0)}%` }}
              />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function SummaryPage() {
  const { t } = useTranslation();
  const money = useMoney();
  const month = useMonth();
  const params = { start: month.month.start, end: month.month.end };
  const query = useQuery({
    queryKey: ['resource', 'accounts-summary', params],
    queryFn: () => api.get<Summary>('/accounts/summary/', params),
  });
  return (
    <>
      <PageHeader
        title={t('accounts.summary')}
        text={t('accounts.summaryText')}
        trail={[t('nav.accountsGroup')]}
      >
        <div className="flex flex-wrap gap-2">
          <AsyncButton
            variant="secondary"
            label={t('accounts.dayBook')}
            run={() => download('/accounts/day-book/', params)}
          />
          <AsyncButton
            variant="secondary"
            label={t('action.pdf')}
            run={() => download('/accounts/summary/pdf/', params)}
          />
        </div>
      </PageHeader>
      <div className="mb-6 max-w-xs">
        <MonthPicker {...month} />
      </div>
      {query.isPending && <LoadingState />}
      {query.isError && <ErrorState error={query.error} onRetry={() => void query.refetch()} />}
      {query.data && (
        <>
          <p className="mb-6 text-slate-600">
            {t('accounts.balance')}
            <strong
              className={`block text-3xl font-semibold tabular-nums ${query.data.balance.startsWith('-') ? 'text-red-700' : 'text-slate-900'}`}
            >
              {money(query.data.balance)}
            </strong>
          </p>
          <div className="grid items-start gap-6 lg:grid-cols-2">
            <Side
              title={t('accounts.income')}
              lines={query.data.income}
              total={query.data.total_income}
              bar="bg-brand-600"
            />
            <Side
              title={t('accounts.expense')}
              lines={query.data.expense}
              total={query.data.total_expense}
              bar="bg-amber-500"
            />
          </div>
        </>
      )}
    </>
  );
}
