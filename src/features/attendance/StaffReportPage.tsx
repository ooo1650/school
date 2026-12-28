import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { AsyncButton } from '@/components/AsyncButton';
import { MonthPicker, useMonth } from '@/components/MonthPicker';
import { PageHeader } from '@/components/PageHeader';
import { ErrorState, ListSkeleton } from '@/components/states';
import { api, download } from '@/lib/api';
import type { ReportRow } from './model';
import { ReportTable } from './ReportTable';

export default function StaffReportPage() {
  const { t } = useTranslation();
  const month = useMonth();
  const params = { start: month.month.start, end: month.month.end };
  const query = useQuery({
    queryKey: ['staff-attendance-report', params],
    queryFn: () => api.get<ReportRow[]>('/attendance/staff/report/', params),
  });
  return (
    <>
      <PageHeader title={t('nav.staffAttendanceReport')} trail={[t('nav.attendanceGroup')]}>
        <AsyncButton
          variant="secondary"
          label={t('students.export')}
          run={() => download('/attendance/staff/report/export/', params)}
        />
      </PageHeader>
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 p-4 sm:pr-[65%]">
          <MonthPicker {...month} />
        </div>
        {query.isPending && <ListSkeleton />}
        {query.isError && <ErrorState error={query.error} onRetry={() => void query.refetch()} />}
        {query.data && <ReportTable rows={query.data} />}
      </section>
    </>
  );
}
