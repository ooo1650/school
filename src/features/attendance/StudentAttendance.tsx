import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/Badge';
import { Panel } from '@/components/Panel';
import { ErrorState, LoadingState } from '@/components/states';
import { api } from '@/lib/api';
import { useDates } from '@/lib/session';
import type { ReportRow, Status } from './model';

interface Summary extends Omit<ReportRow, 'id' | 'name' | 'roll_no'> {
  exceptions: { id: number; date: string; status: Status; note: string }[];
}

const TONE = { absent: 'red', late: 'amber', leave: 'grey', present: 'green' } as const;

/** One student's attendance this year, for their page. */
export function StudentAttendance({ studentId }: { studentId: number }) {
  const { t } = useTranslation();
  const dates = useDates();
  const query = useQuery({
    queryKey: ['student-attendance', studentId],
    queryFn: () => api.get<Summary>(`/attendance/students/${studentId}/`),
  });
  const data = query.data;
  return (
    <Panel title={t('attendance.thisYear')}>
      {query.isPending && <LoadingState />}
      {query.isError && <ErrorState error={query.error} onRetry={() => void query.refetch()} />}
      {data && data.percent === null && (
        <p className="p-5 text-slate-600">{t('attendance.noneYet')}</p>
      )}
      {data && data.percent !== null && (
        <div className="grid gap-6 p-5 md:grid-cols-[auto_1fr]">
          <div>
            <p className="text-4xl font-semibold tabular-nums">{data.percent}%</p>
            <p className="text-slate-600">
              {t('attendance.daysCame', { came: data.present + data.late, count: data.marked })}
            </p>
          </div>
          {data.exceptions.length > 0 && (
            <ul className="grid gap-x-6 sm:grid-cols-2">
              {data.exceptions.slice(0, 8).map((row) => (
                <li key={row.id} className="flex items-center justify-between gap-3 py-1">
                  {dates.date(row.date)}
                  <Badge tone={TONE[row.status]}>{t(`attendance.${row.status}`)}</Badge>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Panel>
  );
}
