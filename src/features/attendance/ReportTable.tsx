import { useTranslation } from 'react-i18next';
import { DataTable } from '@/components/DataTable';
import { EmptyState } from '@/components/states';
import type { ReportRow } from './model';

/** Below this share of school days, a person needs a closer look. */
const LOW = 75;

export function ReportTable({ rows }: { rows: ReportRow[] }) {
  const { t } = useTranslation();
  if (!rows.some((row) => row.marked)) return <EmptyState text={t('attendance.noReport')} />;
  const number = (key: 'present' | 'late' | 'absent' | 'leave' | 'marked') => ({
    key,
    label: t(`attendance.${key}`),
    render: (r: ReportRow) => <span className="tabular-nums">{r[key]}</span>,
  });
  return (
    <DataTable
      caption={t('nav.attendanceReport')}
      rows={rows}
      columns={[
        {
          key: 'name',
          label: t('field.fullName'),
          render: (r) => (r.roll_no === null ? r.name : `${r.roll_no}. ${r.name}`),
        },
        number('present'),
        number('late'),
        number('absent'),
        number('leave'),
        number('marked'),
        {
          key: 'percent',
          label: t('attendance.percent'),
          render: (r) =>
            r.percent === null ? (
              '–'
            ) : (
              <strong
                className={`font-semibold tabular-nums ${r.percent < LOW ? 'text-red-700' : ''}`}
              >
                {r.percent}%
              </strong>
            ),
        },
      ]}
    />
  );
}
