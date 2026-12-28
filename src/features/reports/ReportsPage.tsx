import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { AsyncButton } from '@/components/AsyncButton';
import { MonthPicker, useMonth } from '@/components/MonthPicker';
import { PageHeader } from '@/components/PageHeader';
import { Picker } from '@/components/Picker';
import { EmptyState, ErrorState, ListSkeleton } from '@/components/states';
import { api, download } from '@/lib/api';
import { useDates } from '@/lib/session';
import { sources } from '../shared';

interface ReportInfo {
  code: string;
  title: string;
  filters: ('period' | 'class')[];
}
interface Report extends ReportInfo {
  columns: string[];
  rows: (string | number | null)[][];
}

export default function ReportsPage() {
  const { t } = useTranslation();
  const dates = useDates();
  const month = useMonth();
  const [params, setParams] = useSearchParams();
  const list = useQuery({
    queryKey: ['reports'],
    queryFn: () => api.get<ReportInfo[]>('/reports/'),
  });
  const report = list.data?.find((r) => r.code === params.get('report')) ?? list.data?.[0];
  const schoolClass = params.get('school_class') ?? '';
  const choose = (patch: Record<string, string>) =>
    setParams(
      { report: report?.code ?? '', school_class: schoolClass, ...patch },
      { replace: true },
    );
  const filters = {
    ...(report?.filters.includes('period') && { start: month.month.start, end: month.month.end }),
    ...(report?.filters.includes('class') && { school_class: schoolClass }),
  };
  const path = `/reports/${report?.code}/`;
  const query = useQuery({
    queryKey: ['reports', report?.code, filters],
    enabled: !!report,
    queryFn: () => api.get<Report>(path, filters),
  });
  if (list.isError) return <ErrorState error={list.error} onRetry={() => void list.refetch()} />;
  // Dates follow the school's calendar, except in a column that names its own.
  const show = (value: string | number | null, column = '') =>
    typeof value === 'string' && !column.includes('(AD)') && /^\d{4}-\d{2}-\d{2}$/.test(value)
      ? dates.date(value)
      : (value ?? '');

  return (
    <>
      <PageHeader title={t('nav.reports')} text={t('reports.text')} trail={[t('nav.adminGroup')]}>
        {report && (
          <div className="flex flex-wrap gap-2">
            {(['csv', 'pdf'] as const).map((output) => (
              <AsyncButton
                key={output}
                variant="secondary"
                label={t(`reports.${output}`)}
                run={() => download(path, { ...filters, output })}
              />
            ))}
          </div>
        )}
      </PageHeader>
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="grid gap-3 border-b border-slate-200 p-4 sm:grid-cols-3">
          <Picker
            label={t('reports.report')}
            value={report?.code ?? ''}
            options={list.data?.map((r) => ({ value: r.code, label: r.title }))}
            onChange={(value) => choose({ report: value })}
          />
          {report?.filters.includes('period') && <MonthPicker {...month} />}
          {report?.filters.includes('class') && (
            <Picker
              label={t('field.class')}
              emptyLabel={t('reports.allClasses')}
              value={schoolClass}
              source={sources.classes}
              onChange={(value) => choose({ school_class: value })}
            />
          )}
        </div>
        {report?.code === 'iemis' && (
          <p className="border-b border-slate-200 bg-amber-50 px-4 py-3 text-amber-950">
            {t('reports.iemisNote')}
          </p>
        )}
        {(list.isPending || query.isLoading) && <ListSkeleton />}
        {query.isError && <ErrorState error={query.error} onRetry={() => void query.refetch()} />}
        {query.data?.rows.length === 0 && <EmptyState text={t('reports.empty')} />}
        {!!query.data?.rows.length && (
          <div className="max-h-[70dvh] overflow-auto">
            <table className="w-full text-left">
              <caption className="sr-only">{query.data.title}</caption>
              <thead>
                <tr>
                  {query.data.columns.map((column) => (
                    <th
                      key={column}
                      className="sticky top-0 border-b border-slate-200 bg-white px-4 py-3 text-sm font-semibold whitespace-nowrap"
                    >
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {query.data.rows.map((row, index) => (
                  <tr key={index} className={row[0] === 'Total' ? 'font-semibold' : ''}>
                    {row.map((value, cell) => (
                      <td key={cell} className="px-4 py-2 whitespace-nowrap tabular-nums">
                        {show(value, query.data.columns[cell])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
