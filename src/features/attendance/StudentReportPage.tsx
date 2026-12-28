import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AsyncButton } from '@/components/AsyncButton';
import { MonthPicker, useMonth } from '@/components/MonthPicker';
import { PageHeader } from '@/components/PageHeader';
import { Picker } from '@/components/Picker';
import { ErrorState, ListSkeleton } from '@/components/states';
import { api, download } from '@/lib/api';
import type { ReportRow } from './model';
import { ReportTable } from './ReportTable';
import { useMySections } from './sections';

export default function StudentReportPage() {
  const { t } = useTranslation();
  const month = useMonth();
  const sections = useMySections();
  const [chosen, setChosen] = useState('');
  const section = chosen || sections.options[0]?.value || '';
  const params = { section, start: month.month.start, end: month.month.end };
  const query = useQuery({
    queryKey: ['attendance-report', params],
    enabled: !!section,
    queryFn: () => api.get<ReportRow[]>('/attendance/students/report/', params),
  });
  return (
    <>
      <PageHeader
        title={t('nav.attendanceReport')}
        text={t('attendance.reportText')}
        trail={[t('nav.attendanceGroup')]}
      >
        {section && (
          <AsyncButton
            variant="secondary"
            label={t('students.export')}
            run={() => download('/attendance/students/report/export/', params)}
          />
        )}
      </PageHeader>
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="grid gap-3 border-b border-slate-200 p-4 sm:grid-cols-2 lg:pr-[40%]">
          <Picker
            label={t('field.section')}
            value={section}
            options={sections.options}
            onChange={setChosen}
          />
          <MonthPicker {...month} />
        </div>
        {(sections.isPending || query.isLoading) && <ListSkeleton />}
        {query.isError && <ErrorState error={query.error} onRetry={() => void query.refetch()} />}
        {query.data && <ReportTable rows={query.data} />}
      </section>
    </>
  );
}
