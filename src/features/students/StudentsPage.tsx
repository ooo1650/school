import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { AsyncButton } from '@/components/AsyncButton';
import { Badge } from '@/components/Badge';
import { FormButton } from '@/components/FormButton';
import { ResourcePage } from '@/components/ResourcePage';
import { api, download } from '@/lib/api';
import { useCan, useSession } from '@/lib/session';
import { sources, todayIn } from '../shared';
import { ImportButton } from './ImportButton';
import { admissionForm, placeOf, type StudentRow } from './model';

function StudentActions() {
  const { t } = useTranslation();
  const today = todayIn(useSession().school?.timezone);
  const [params] = useSearchParams();
  return (
    <>
      <ImportButton />
      <AsyncButton
        variant="secondary"
        label={t('students.export')}
        run={() => download('/students/export/', Object.fromEntries(params))}
      />
      <FormButton
        floating
        size="normal"
        variant="primary"
        label={t('students.admit')}
        form={admissionForm(t, today)}
        onSubmit={(body) => api.post('/students/', body)}
        done={t('students.admitted')}
      />
    </>
  );
}

export default function StudentsPage() {
  const { t } = useTranslation();
  const canManage = useCan()({ permission: 'students.manage' });
  const canFilterClasses = useCan()({ permission: 'academics.view' });
  const statuses = ['active', 'transferred', 'graduated', 'left'];
  return (
    <ResourcePage<StudentRow>
      title={t('nav.students')}
      endpoint="/students/"
      headerActions={canManage && <StudentActions />}
      filters={[
        ...(canFilterClasses
          ? [
              { name: 'school_class', label: t('field.class'), source: sources.classes },
              { name: 'section', label: t('field.section'), source: sources.sections },
            ]
          : []),
        {
          name: 'status',
          label: t('field.status'),
          options: statuses.map((value) => ({ value, label: t(`studentStatus.${value}`) })),
        },
      ]}
      columns={[
        {
          key: 'name',
          label: t('field.fullName'),
          sort: 'full_name',
          render: (r) => (
            <Link to={`/students/${r.id}`} className="font-medium text-brand-700 underline">
              {r.full_name}
            </Link>
          ),
        },
        {
          key: 'admission',
          label: t('students.admissionNo'),
          sort: 'admission_no',
          render: (r) => r.admission_no,
        },
        { key: 'class', label: t('field.class'), render: placeOf },
        { key: 'roll', label: t('students.rollNo'), render: (r) => r.roll_no ?? '–' },
        {
          key: 'status',
          label: t('field.status'),
          render: (r) => (
            <Badge tone={r.status === 'active' ? 'green' : 'grey'}>
              {t(`studentStatus.${r.status}`)}
            </Badge>
          ),
        },
      ]}
    />
  );
}
