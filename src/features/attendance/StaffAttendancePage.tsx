import { useQuery } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DateInput } from '@/components/DateInput';
import { PageHeader } from '@/components/PageHeader';
import { ErrorState, ListSkeleton } from '@/components/states';
import { api } from '@/lib/api';
import { useSession } from '@/lib/session';
import { todayIn } from '../shared';
import { AttendanceSheet } from './AttendanceSheet';
import type { Sheet } from './model';

export default function StaffAttendancePage() {
  const { t } = useTranslation();
  const id = useId();
  const [date, setDate] = useState(todayIn(useSession().school?.timezone));
  const query = useQuery({
    queryKey: ['staff-attendance', date],
    enabled: !!date,
    queryFn: () => api.get<Sheet>('/attendance/staff/', { date }),
    gcTime: 0,
  });
  return (
    <>
      <PageHeader title={t('nav.staffAttendance')} trail={[t('nav.attendanceGroup')]} />
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-1 border-b border-slate-200 p-4 sm:pr-[60%]">
          <label htmlFor={id} className="text-sm font-medium">
            {t('field.date')}
          </label>
          <DateInput id={id} label={t('field.date')} value={date} onChange={setDate} />
        </div>
        {query.isLoading && <ListSkeleton />}
        {query.isError && <ErrorState error={query.error} onRetry={() => void query.refetch()} />}
        {query.data && (
          <AttendanceSheet
            key={date}
            sheet={query.data}
            save={(rows) => api.post<Sheet>('/attendance/staff/', { date, rows })}
          />
        )}
      </section>
    </>
  );
}
