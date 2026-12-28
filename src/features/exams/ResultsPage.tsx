import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Badge } from '@/components/Badge';
import { ResourcePage } from '@/components/ResourcePage';
import { download } from '@/lib/api';
import { useCan } from '@/lib/session';
import { sources } from '../shared';
import { examSource, type Result } from './model';

export default function ResultsPage() {
  const { t } = useTranslation();
  const canFilterClasses = useCan()({ permission: 'academics.view' });
  return (
    <ResourcePage<Result>
      title={t('nav.results')}
      trail={[t('nav.examsGroup')]}
      endpoint="/results/"
      filters={[
        { name: 'exam', label: t('exams.exam'), source: examSource },
        ...(canFilterClasses
          ? [{ name: 'section', label: t('field.section'), source: sources.sections }]
          : []),
        {
          name: 'passed',
          label: t('exams.outcome'),
          options: [
            { value: 'true', label: t('exams.passed') },
            { value: 'false', label: t('exams.failed') },
          ],
        },
      ]}
      columns={[
        {
          key: 'student',
          label: t('field.student'),
          render: (r) => (
            <Link to={`/students/${r.student}`} className="text-brand-700 underline">
              {r.student_name}
            </Link>
          ),
        },
        { key: 'section', label: t('field.section'), render: (r) => r.section_name },
        {
          key: 'exam',
          label: t('exams.exam'),
          sort: 'publication__exam__start_date',
          render: (r) => (
            <>
              {r.exam_name}{' '}
              {r.status === 'unlocked' && <Badge tone="brand">{t('exams.beingCorrected')}</Badge>}
            </>
          ),
        },
        {
          key: 'percent',
          label: t('exams.percent'),
          sort: 'percent',
          render: (r) => `${r.percent}%`,
        },
        { key: 'gpa', label: t('exams.gpa'), sort: 'gpa', render: (r) => r.gpa ?? '–' },
        {
          key: 'grade',
          label: t('exams.grade'),
          render: (r) => <Badge tone={r.passed ? 'green' : 'grey'}>{r.grade}</Badge>,
        },
      ]}
      viewActions={[
        { label: t('exams.reportCard'), run: (r) => download(`/results/${r.id}/report-card/`) },
      ]}
    />
  );
}
