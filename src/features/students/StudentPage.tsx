import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useParams, useSearchParams } from 'react-router';
import { z } from 'zod';
import { Badge } from '@/components/Badge';
import { DataTable } from '@/components/DataTable';
import { FormButton } from '@/components/FormButton';
import { ImageUpload } from '@/components/ImageUpload';
import { PageHeader } from '@/components/PageHeader';
import { Facts, Panel } from '@/components/Panel';
import { ErrorState, LoadingState, NotFoundState } from '@/components/states';
import { api, ApiError } from '@/lib/api';
import {
  optionalEmail,
  optionalInt,
  optionalText,
  requiredDate,
  requiredEmail,
  requiredId,
  requiredText,
} from '@/lib/schema';
import { useCan, useDates, useSession } from '@/lib/session';
import { StudentAttendance } from '../attendance/StudentAttendance';
import { StudentFees } from '../fees/StudentFees';
import { StudentProgress } from '../exams/StudentProgress';
import { sources, todayIn } from '../shared';
import { DocumentsPanel } from '../DocumentsPanel';
import {
  isFull,
  placeOf,
  profileForm,
  relationOptions,
  type Student,
  type StudentRow,
} from './model';

const emailSchema = z.object({ email: requiredEmail() });
const sectionSchema = z.object({
  section: requiredId(),
  roll_no: optionalInt(),
  reason: optionalText(300),
});
const transferSchema = z.object({
  date: requiredDate(),
  destination: optionalText(),
  reason: optionalText(300),
});
const guardianSchema = z.object({
  full_name: requiredText(150),
  phone: requiredText(30),
  email: optionalEmail(),
  occupation: optionalText(100),
  relation: requiredText(),
  is_primary: z.boolean(),
});

function Details({ student }: { student: Student }) {
  const { t } = useTranslation();
  const dates = useDates();
  const canManage = useCan()({ permission: 'students.manage' });
  const today = todayIn(useSession().school?.timezone);
  const client = useQueryClient();
  const url = `/students/${student.id}/`;
  const emailField = [
    { name: 'email', label: t('field.email'), type: 'email' as const, help: t('users.emailHelp') },
  ];
  const current = student.enrolments.find((e) => e.status === 'active');

  const savePhoto = async (file: File | null) => {
    let body: FormData | { photo: null } = { photo: null };
    if (file) {
      body = new FormData();
      body.set('photo', file);
    }
    await api.patch(url, body);
    await client.invalidateQueries({ queryKey: ['student'] });
  };

  return (
    <>
      <Panel
        title={t('students.details')}
        actions={
          canManage && (
            <>
              <FormButton
                label={t('action.edit')}
                form={profileForm(t, student)}
                onSubmit={(body) => api.patch(url, body)}
              />
              {current && (
                <FormButton
                  label={t('students.changeSection')}
                  form={{
                    schema: sectionSchema,
                    defaults: {
                      section: String(current.section),
                      roll_no: String(current.roll_no ?? ''),
                      reason: '',
                    },
                    fields: [
                      {
                        name: 'section',
                        label: t('field.section'),
                        type: 'select',
                        source: sources.sections,
                      },
                      {
                        name: 'roll_no',
                        label: t('students.rollNo'),
                        type: 'number',
                        optional: true,
                      },
                      { name: 'reason', label: t('field.reason'), optional: true },
                    ],
                  }}
                  onSubmit={(body) => api.post(`${url}change-section/`, body)}
                />
              )}
              {!student.login_email && (
                <FormButton
                  label={t('students.createLogin')}
                  form={{ schema: emailSchema, defaults: { email: '' }, fields: emailField }}
                  onSubmit={(body) => api.post(`${url}create-login/`, body)}
                />
              )}
              {student.status === 'active' && (
                <FormButton
                  label={t('students.transfer')}
                  text={t('students.transferText')}
                  submitLabel={t('students.transfer')}
                  form={{
                    schema: transferSchema,
                    defaults: { date: today, destination: '', reason: '' },
                    fields: [
                      { name: 'date', label: t('field.date'), type: 'date' },
                      { name: 'destination', label: t('students.destination'), optional: true },
                      { name: 'reason', label: t('field.reason'), optional: true },
                    ],
                  }}
                  onSubmit={(body) => api.post(`${url}transfer/`, body)}
                />
              )}
            </>
          )
        }
      >
        {(canManage || student.photo) && (
          <div className="px-5 pt-5">
            {canManage ? (
              <ImageUpload
                label={t('profile.photo')}
                name="photo"
                url={student.photo}
                onChange={savePhoto}
              />
            ) : (
              <img
                src={student.photo!}
                alt={student.full_name}
                className="size-20 rounded-lg object-cover"
              />
            )}
          </div>
        )}
        <Facts
          items={[
            [t('students.admissionNo'), student.admission_no],
            [t('students.admissionDate'), dates.date(student.admission_date)],
            [t('students.rollNo'), student.roll_no],
            [t('students.birthDate'), dates.date(student.date_of_birth)],
            [t('students.gender'), t(`gender.${student.gender}`)],
            [t('students.bloodGroup'), student.blood_group],
            [t('field.phone'), student.phone],
            [t('field.address'), student.address],
            [t('students.previousSchool'), student.previous_school],
            [t('students.medicalNotes'), student.medical_notes],
            [t('students.nameNp'), student.name_np],
            [t('students.iemis'), student.iemis_no],
            [t('students.birthCertificate'), student.birth_certificate_no],
            [t('students.ethnicity'), student.ethnicity && t(`ethnicity.${student.ethnicity}`)],
            [t('students.motherTongue'), student.mother_tongue],
            [t('students.disability'), student.disability],
            [t('students.login'), student.login_email ?? t('students.noLogin')],
          ]}
        />
      </Panel>

      <Panel
        title={t('students.guardians')}
        actions={
          canManage && (
            <FormButton
              label={t('students.addGuardian')}
              form={{
                schema: guardianSchema,
                defaults: {
                  full_name: '',
                  phone: '',
                  email: '',
                  occupation: '',
                  relation: '',
                  is_primary: student.guardians.length === 0,
                },
                fields: [
                  { name: 'full_name', label: t('field.fullName') },
                  { name: 'phone', label: t('field.phone'), type: 'tel' },
                  { name: 'email', label: t('field.email'), type: 'email', optional: true },
                  { name: 'occupation', label: t('students.occupation'), optional: true },
                  {
                    name: 'relation',
                    label: t('students.relation'),
                    type: 'select',
                    options: relationOptions(t),
                  },
                  { name: 'is_primary', label: t('students.primary'), type: 'checkbox' },
                ],
              }}
              onSubmit={(body) => api.post(`${url}add-guardian/`, body)}
            />
          )
        }
      >
        {student.guardians.length === 0 ? (
          <p className="p-5 text-slate-600">{t('students.noGuardians')}</p>
        ) : (
          <DataTable
            caption={t('students.guardians')}
            rows={student.guardians}
            columns={[
              {
                key: 'name',
                label: t('field.fullName'),
                render: (r) => (
                  <>
                    {r.guardian.full_name}{' '}
                    {r.is_primary && <Badge tone="brand">{t('students.primaryShort')}</Badge>}
                  </>
                ),
              },
              {
                key: 'relation',
                label: t('students.relation'),
                render: (r) => t(`relation.${r.relation}`),
              },
              { key: 'phone', label: t('field.phone'), render: (r) => r.guardian.phone },
              {
                key: 'login',
                label: t('students.login'),
                render: (r) => r.guardian.login_email ?? t('students.noLogin'),
              },
            ]}
            actions={
              canManage
                ? (r) =>
                    r.guardian.login_email ? null : (
                      <FormButton
                        label={t('students.createLogin')}
                        form={{
                          schema: emailSchema,
                          defaults: { email: r.guardian.email },
                          fields: emailField,
                        }}
                        onSubmit={(body) =>
                          api.post(`/guardians/${r.guardian.id}/create-login/`, body)
                        }
                      />
                    )
                : undefined
            }
          />
        )}
      </Panel>

      <Panel title={t('students.history')}>
        <DataTable
          caption={t('students.history')}
          rows={student.enrolments}
          columns={[
            { key: 'year', label: t('field.year'), render: (r) => r.academic_year_name },
            {
              key: 'class',
              label: t('field.class'),
              render: (r) => `${r.class_name} ${r.section_name}`,
            },
            { key: 'roll', label: t('students.rollNo'), render: (r) => r.roll_no ?? '–' },
            {
              key: 'status',
              label: t('field.status'),
              render: (r) => t(`enrolmentStatus.${r.status}`),
            },
          ]}
        />
      </Panel>
    </>
  );
}

export default function StudentPage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const can = useCan();
  const [params, setParams] = useSearchParams();
  const query = useQuery({
    queryKey: ['student', id],
    queryFn: () => api.get<StudentRow | Student>(`/students/${id}/`),
  });
  if (query.isPending) return <LoadingState />;
  if (query.isError) {
    if (query.error instanceof ApiError && query.error.status === 404) return <NotFoundState />;
    return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  }
  const student = query.data;
  const full = isFull(student);
  const progress = can({ permission: 'exams.view' });
  const attendance = full && can({ permission: 'attendance.view' });
  const tabs = [
    (progress || attendance) && {
      key: 'progress',
      content: (
        <>
          {attendance && <StudentAttendance studentId={student.id} />}
          {progress && <StudentProgress studentId={student.id} />}
        </>
      ),
    },
    can({ permission: 'fees.view' }) && {
      key: 'fees',
      content: <StudentFees studentId={student.id} />,
    },
    full && { key: 'details', content: <Details student={student} /> },
    can({ permission: 'students.view_documents' }) && {
      key: 'documents',
      content: (
        <DocumentsPanel
          endpoint="/student-documents/"
          owner={{ student: student.id }}
          manage="students.manage"
        />
      ),
    },
  ].filter((item) => !!item);
  const tab = tabs.find((item) => item.key === params.get('tab')) ?? tabs[0];
  return (
    <>
      <PageHeader title={student.full_name} trail={[t('nav.students')]} text={placeOf(student)}>
        <Badge tone={student.status === 'active' ? 'green' : 'grey'}>
          {t(`studentStatus.${student.status}`)}
        </Badge>
      </PageHeader>
      {tabs.length > 1 && (
        <div className="mb-6 flex gap-1 overflow-x-auto [scrollbar-width:none] border-b border-slate-300">
          {tabs.map(({ key }) => (
            <button
              key={key}
              type="button"
              aria-pressed={key === tab?.key}
              onClick={() => setParams({ tab: key }, { replace: true })}
              className={`min-h-11 shrink-0 border-b-2 px-4 font-medium ${key === tab?.key ? 'border-brand-700 text-brand-800' : 'border-transparent text-slate-600 hover:text-slate-900'}`}
            >
              {t(`students.tab_${key}`)}
            </button>
          ))}
        </div>
      )}
      <div className="flex flex-col gap-6">{tab?.content}</div>
    </>
  );
}
