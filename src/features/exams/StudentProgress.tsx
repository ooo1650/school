import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { AsyncButton } from '@/components/AsyncButton';
import { Panel } from '@/components/Panel';
import { ErrorState, LoadingState } from '@/components/states';
import { download, listAll } from '@/lib/api';
import type { Result } from './model';

/** Each subject's percentage from exam to exam, oldest first. */
export function StudentProgress({ studentId }: { studentId: number }) {
  const { t } = useTranslation();
  const query = useQuery({
    queryKey: ['progress', studentId],
    queryFn: () =>
      listAll<Result>('/results/', {
        student: studentId,
        ordering: 'publication__exam__start_date',
      }),
  });

  let body = <LoadingState />;
  if (query.isError) {
    body = <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  } else if (query.data?.length === 0) {
    body = <p className="p-5 text-slate-600">{t('exams.noResults')}</p>;
  } else if (query.data) {
    const results = query.data;
    const subjects = [...new Set(results.flatMap((r) => r.lines.map((line) => line.subject)))];
    const cell = 'px-4 py-2 text-right tabular-nums whitespace-nowrap';
    body = (
      <div
        className="overflow-x-auto"
        tabIndex={0}
        role="region"
        aria-label={t('exams.progressTitle')}
      >
        <table className="w-full text-left">
          <caption className="sr-only">{t('exams.progressTitle')}</caption>
          <thead className="border-b border-slate-200 text-sm">
            <tr>
              <th scope="col" className="px-4 py-2">
                {t('field.subject')}
              </th>
              {results.map((r) => (
                <th key={r.id} scope="col" className="px-4 py-2 text-right">
                  {r.exam_name}
                  <span className="block font-normal text-slate-600">{r.academic_year_name}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {subjects.map((subject) => (
              <tr key={subject}>
                <th scope="row" className="px-4 py-2 font-normal">
                  {subject}
                </th>
                {results.map((r) => {
                  const line = r.lines.find((item) => item.subject === subject);
                  return (
                    <td key={r.id} className={cell}>
                      {!line
                        ? '–'
                        : line.is_absent
                          ? t('exams.absent')
                          : `${line.percent}% ${line.grade}`}
                    </td>
                  );
                })}
              </tr>
            ))}
            <tr className="font-semibold">
              <th scope="row" className="px-4 py-2">
                {t('exams.overall')}
              </th>
              {results.map((r) => (
                <td key={r.id} className={cell}>
                  {r.percent}% {r.grade}
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row" className="px-4 py-2 font-normal">
                {t('exams.gpa')}
              </th>
              {results.map((r) => (
                <td key={r.id} className={cell}>
                  {r.gpa ?? '–'}
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row" className="px-4 py-2 font-normal">
                {t('exams.reportCard')}
              </th>
              {results.map((r) => (
                <td key={r.id} className={cell}>
                  <AsyncButton
                    label={t('action.pdf')}
                    run={() => download(`/results/${r.id}/report-card/`)}
                  />
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    );
  }
  return <Panel title={t('exams.progressTitle')}>{body}</Panel>;
}
