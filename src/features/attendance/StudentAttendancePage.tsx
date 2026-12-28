import { useQuery } from '@tanstack/react-query';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { DateInput } from '@/components/DateInput';
import { PageHeader } from '@/components/PageHeader';
import { Picker } from '@/components/Picker';
import { EmptyState, ErrorState, ListSkeleton } from '@/components/states';
import { api } from '@/lib/api';
import { useSession } from '@/lib/session';
import { todayIn } from '../shared';
import { AttendanceSheet } from './AttendanceSheet';
import type { Sheet } from './model';
import { useMySections } from './sections';

export default function StudentAttendancePage() {
  const { t } = useTranslation();
  const id = useId();
  const [params, setParams] = useSearchParams();
  const sections = useMySections();
  const today = todayIn(useSession().school?.timezone);
  const date = params.get('date') ?? today;
  // Most teachers have one class, so open it straight away.
  const section = params.get('section') ?? sections.options[0]?.value ?? '';
  const change = (name: string, value: string) =>
    setParams({ section, date, [name]: value }, { replace: true });
  const query = useQuery({
    queryKey: ['attendance', section, date],
    enabled: !!section && !!date,
    queryFn: () => api.get<Sheet>('/attendance/students/', { section, date }),
    gcTime: 0,
  });
  return (
    <>
      <PageHeader title={t('nav.attendance')} trail={[t('nav.attendanceGroup')]} />
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="grid gap-3 border-b border-slate-200 p-4 sm:grid-cols-2 lg:pr-[25%]">
          <Picker
            label={t('field.section')}
            value={section}
            options={sections.options}
            onChange={(value) => change('section', value)}
          />
          <div className="flex flex-col gap-1">
            <label htmlFor={id} className="text-sm font-medium">
              {t('field.date')}
            </label>
            <DateInput
              id={id}
              label={t('field.date')}
              value={date}
              onChange={(value) => change('date', value)}
            />
          </div>
        </div>
        {sections.isError && (
          <ErrorState error={sections.error} onRetry={() => void sections.refetch()} />
        )}
        {sections.isSuccess && !sections.options.length && (
          <EmptyState text={t('attendance.noSections')} />
        )}
        {(sections.isPending || query.isLoading) && <ListSkeleton />}
        {query.isError && <ErrorState error={query.error} onRetry={() => void query.refetch()} />}
        {query.data && (
          <AttendanceSheet
            key={`${section}-${date}`}
            sheet={query.data}
            save={(rows) =>
              api.post<Sheet>('/attendance/students/', { section: Number(section), date, rows })
            }
          />
        )}
      </section>
    </>
  );
}
