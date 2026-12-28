import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { Badge } from '@/components/Badge';
import type { OptionSource } from '@/components/fields';
import { ResourcePage, type FormConfig, type RowAction } from '@/components/ResourcePage';
import { api } from '@/lib/api';
import {
  optionalInt,
  requiredDate,
  requiredDecimal,
  requiredId,
  requiredInt,
  requiredText,
} from '@/lib/schema';
import { useDates } from '@/lib/session';

const MANAGE = 'academics.manage';

interface Archivable {
  id: number;
  is_active: boolean;
}
interface Dated {
  id: number;
  name: string;
  start_date: string;
  end_date: string;
}
interface Year extends Dated, Archivable {
  is_current: boolean;
}
interface Term extends Dated {
  academic_year_name: string;
}
interface SchoolClass extends Archivable {
  name: string;
  order: number;
}
interface Section extends Archivable {
  name: string;
  class_name: string;
  capacity: number | null;
}
interface Subject extends Archivable {
  name: string;
  code: string;
}
interface ClassSubject {
  id: number;
  class_name: string;
  subject_name: string;
  credit_hours: string;
  is_optional: boolean;
}
interface ClassTeacher {
  id: number;
  academic_year_name: string;
  section_name: string;
  teacher_name: string;
}
interface Assignment extends ClassTeacher {
  subject_name: string;
}

const active = { is_active: true };
const years: OptionSource = {
  endpoint: '/academic-years/',
  params: active,
  label: (row: Year) => row.name,
};
const classes: OptionSource = {
  endpoint: '/classes/',
  params: active,
  label: (row: SchoolClass) => row.name,
};
const sections: OptionSource = {
  endpoint: '/sections/',
  params: active,
  label: (row: Section) => `${row.class_name} ${row.name}`,
};
const subjects: OptionSource = {
  endpoint: '/subjects/',
  params: active,
  label: (row: Subject) => `${row.name} (${row.code})`,
};
const teachers: OptionSource = {
  endpoint: '/users/',
  params: { role: 'teacher', is_active: true },
  label: (row: { full_name: string }) => row.full_name,
};

/** The page heading, breadcrumb and shared column and action helpers. */
function useAcademics(titleKey: string) {
  const { t } = useTranslation();
  const dates = useDates();
  return {
    t,
    dates,
    heading: {
      title: t(titleKey),
      addLabel: t(titleKey.replace('nav.', 'add.')),
      trail: [t('nav.academics')],
      manage: MANAGE,
    },
    statusColumn: {
      key: 'status',
      label: t('field.status'),
      render: (row: Archivable) => (
        <Badge tone={row.is_active ? 'green' : 'grey'}>
          {t(row.is_active ? 'status.active' : 'status.archived')}
        </Badge>
      ),
    },
    statusFilter: {
      name: 'is_active',
      label: t('field.status'),
      options: [
        { value: 'true', label: t('status.active') },
        { value: 'false', label: t('status.archived') },
      ],
    },
    dateColumns: [
      {
        key: 'start',
        label: t('field.startDate'),
        sort: 'start_date',
        render: (row: Dated) => dates.date(row.start_date),
      },
      { key: 'end', label: t('field.endDate'), render: (row: Dated) => dates.date(row.end_date) },
    ],
    dateFields: [
      { name: 'start_date', label: t('field.startDate'), type: 'date' as const },
      { name: 'end_date', label: t('field.endDate'), type: 'date' as const },
    ],
    archiveActions: (endpoint: string): RowAction<Archivable>[] => [
      {
        label: t('action.archive'),
        confirm: t('confirm.archive'),
        visible: (row) => row.is_active,
        run: (row) => api.post(`${endpoint}${row.id}/archive/`),
      },
      {
        label: t('action.restore'),
        confirm: t('confirm.restore'),
        visible: (row) => !row.is_active,
        run: (row) => api.post(`${endpoint}${row.id}/restore/`),
      },
    ],
    deleteAction: (endpoint: string): RowAction<{ id: number }> => ({
      label: t('action.delete'),
      confirm: t('confirm.delete'),
      danger: true,
      run: (row) => api.delete(`${endpoint}${row.id}/`),
      done: t('form.deleted'),
    }),
  };
}

const datesInOrder = {
  check: (values: { start_date: string; end_date: string }) => values.end_date >= values.start_date,
  options: { path: ['end_date'], message: 'validation.dateOrder' },
};
const dated = { name: requiredText(50), start_date: requiredDate(), end_date: requiredDate() };
const yearSchema = z.object(dated).refine(datesInOrder.check, datesInOrder.options);
const holidaySchema = z
  .object({ ...dated, name: requiredText(100) })
  .refine(datesInOrder.check, datesInOrder.options);
const termSchema = z
  .object({ academic_year: requiredId(), ...dated })
  .refine(datesInOrder.check, datesInOrder.options);

export function AcademicYearsPage() {
  const { t, heading, statusColumn, statusFilter, dateColumns, dateFields, archiveActions } =
    useAcademics('nav.years');
  const form: FormConfig = {
    schema: yearSchema,
    defaults: { name: '', start_date: '', end_date: '' },
    fields: [{ name: 'name', label: t('field.name') }, ...dateFields],
  };
  const [archive, restore] = archiveActions('/academic-years/');
  return (
    <ResourcePage<Year>
      {...heading}
      text={t('academics.yearsText')}
      endpoint="/academic-years/"
      create={form}
      edit={form}
      filters={[statusFilter]}
      columns={[
        {
          key: 'name',
          label: t('field.name'),
          sort: 'name',
          render: (row) => (
            <>
              {row.name} {row.is_current && <Badge tone="brand">{t('status.current')}</Badge>}
            </>
          ),
        },
        ...dateColumns,
        statusColumn,
      ]}
      rowActions={[
        {
          label: t('academics.makeCurrent'),
          confirm: t('academics.makeCurrentConfirm'),
          visible: (row) => row.is_active && !row.is_current,
          run: (row) => api.post(`/academic-years/${row.id}/set-current/`),
        },
        { ...archive!, visible: (row) => row.is_active && !row.is_current },
        restore!,
      ]}
    />
  );
}

export function TermsPage() {
  const { t, heading, dateColumns, dateFields, deleteAction } = useAcademics('nav.terms');
  const form: FormConfig = {
    schema: termSchema,
    defaults: { academic_year: '', name: '', start_date: '', end_date: '' },
    fields: [
      { name: 'academic_year', label: t('field.year'), type: 'select', source: years },
      { name: 'name', label: t('field.name') },
      ...dateFields,
    ],
  };
  return (
    <ResourcePage<Term>
      {...heading}
      endpoint="/terms/"
      create={form}
      edit={form}
      filters={[{ name: 'academic_year', label: t('field.year'), source: years }]}
      columns={[
        { key: 'name', label: t('field.name'), sort: 'name', render: (row) => row.name },
        { key: 'year', label: t('field.year'), render: (row) => row.academic_year_name },
        ...dateColumns,
      ]}
      rowActions={[deleteAction('/terms/')]}
    />
  );
}

export function HolidaysPage() {
  const { t, heading, dateColumns, dateFields, deleteAction } = useAcademics('nav.holidays');
  const form: FormConfig = {
    schema: holidaySchema,
    defaults: { name: '', start_date: '', end_date: '' },
    fields: [{ name: 'name', label: t('field.name') }, ...dateFields],
  };
  return (
    <ResourcePage<Dated>
      {...heading}
      endpoint="/holidays/"
      create={form}
      edit={form}
      columns={[
        { key: 'name', label: t('field.name'), sort: 'name', render: (row) => row.name },
        ...dateColumns,
      ]}
      rowActions={[deleteAction('/holidays/')]}
    />
  );
}

const classSchema = z.object({ name: requiredText(50), order: requiredInt() });

export function ClassesPage() {
  const { t, heading, statusColumn, statusFilter, archiveActions } = useAcademics('nav.classes');
  const form: FormConfig = {
    schema: classSchema,
    defaults: { name: '', order: '' },
    fields: [
      { name: 'name', label: t('field.name') },
      {
        name: 'order',
        label: t('academics.order'),
        type: 'number',
        help: t('academics.orderHelp'),
      },
    ],
  };
  return (
    <ResourcePage<SchoolClass>
      {...heading}
      endpoint="/classes/"
      create={form}
      edit={form}
      filters={[statusFilter]}
      columns={[
        { key: 'name', label: t('field.name'), sort: 'name', render: (row) => row.name },
        { key: 'order', label: t('academics.order'), sort: 'order', render: (row) => row.order },
        statusColumn,
      ]}
      rowActions={archiveActions('/classes/')}
    />
  );
}

const sectionSchema = z.object({
  school_class: requiredId(),
  name: requiredText(30),
  capacity: optionalInt(),
});

export function SectionsPage() {
  const { t, heading, statusColumn, statusFilter, archiveActions } = useAcademics('nav.sections');
  const form: FormConfig = {
    schema: sectionSchema,
    defaults: { school_class: '', name: '', capacity: '' },
    fields: [
      { name: 'school_class', label: t('field.class'), type: 'select', source: classes },
      { name: 'name', label: t('field.name') },
      { name: 'capacity', label: t('academics.capacity'), type: 'number', optional: true },
    ],
  };
  return (
    <ResourcePage<Section>
      {...heading}
      endpoint="/sections/"
      create={form}
      edit={form}
      filters={[{ name: 'school_class', label: t('field.class'), source: classes }, statusFilter]}
      columns={[
        {
          key: 'class',
          label: t('field.class'),
          sort: 'school_class__order',
          render: (row) => row.class_name,
        },
        { key: 'name', label: t('field.name'), sort: 'name', render: (row) => row.name },
        { key: 'capacity', label: t('academics.capacity'), render: (row) => row.capacity ?? '–' },
        statusColumn,
      ]}
      rowActions={archiveActions('/sections/')}
    />
  );
}

const subjectSchema = z.object({ name: requiredText(100), code: requiredText(20) });

export function SubjectsPage() {
  const { t, heading, statusColumn, statusFilter, archiveActions } = useAcademics('nav.subjects');
  const form: FormConfig = {
    schema: subjectSchema,
    defaults: { name: '', code: '' },
    fields: [
      { name: 'name', label: t('field.name') },
      { name: 'code', label: t('field.code') },
    ],
  };
  return (
    <ResourcePage<Subject>
      {...heading}
      endpoint="/subjects/"
      create={form}
      edit={form}
      filters={[statusFilter]}
      columns={[
        { key: 'name', label: t('field.name'), sort: 'name', render: (row) => row.name },
        { key: 'code', label: t('field.code'), sort: 'code', render: (row) => row.code },
        statusColumn,
      ]}
      rowActions={archiveActions('/subjects/')}
    />
  );
}

const classSubjectSchema = z.object({
  school_class: requiredId(),
  subject: requiredId(),
  credit_hours: requiredDecimal(),
  is_optional: z.boolean(),
});

export function ClassSubjectsPage() {
  const { t, heading, deleteAction } = useAcademics('nav.classSubjects');
  const form: FormConfig = {
    schema: classSubjectSchema,
    defaults: { school_class: '', subject: '', credit_hours: '4.00', is_optional: false },
    fields: [
      { name: 'school_class', label: t('field.class'), type: 'select', source: classes },
      { name: 'subject', label: t('field.subject'), type: 'select', source: subjects },
      { name: 'credit_hours', label: t('academics.creditHours'), type: 'number' },
      { name: 'is_optional', label: t('academics.optional'), type: 'checkbox' },
    ],
  };
  return (
    <ResourcePage<ClassSubject>
      {...heading}
      text={t('academics.classSubjectsText')}
      endpoint="/class-subjects/"
      create={form}
      edit={form}
      filters={[{ name: 'school_class', label: t('field.class'), source: classes }]}
      columns={[
        {
          key: 'class',
          label: t('field.class'),
          sort: 'school_class__order',
          render: (row) => row.class_name,
        },
        {
          key: 'subject',
          label: t('field.subject'),
          sort: 'subject__name',
          render: (row) => row.subject_name,
        },
        { key: 'credit', label: t('academics.creditHours'), render: (row) => row.credit_hours },
        {
          key: 'optional',
          label: t('academics.type'),
          render: (row) => t(row.is_optional ? 'academics.optionalShort' : 'academics.compulsory'),
        },
      ]}
      rowActions={[deleteAction('/class-subjects/')]}
    />
  );
}

const classTeacherSchema = z.object({
  academic_year: requiredId(),
  section: requiredId(),
  teacher: requiredId(),
});

export function ClassTeachersPage() {
  const { t, heading, deleteAction } = useAcademics('nav.classTeachers');
  const form: FormConfig = {
    schema: classTeacherSchema,
    defaults: { academic_year: '', section: '', teacher: '' },
    fields: [
      { name: 'academic_year', label: t('field.year'), type: 'select', source: years },
      { name: 'section', label: t('field.section'), type: 'select', source: sections },
      { name: 'teacher', label: t('field.teacher'), type: 'select', source: teachers },
    ],
  };
  return (
    <ResourcePage<ClassTeacher>
      {...heading}
      text={t('academics.classTeachersText')}
      endpoint="/class-teachers/"
      create={form}
      edit={form}
      filters={[{ name: 'academic_year', label: t('field.year'), source: years }]}
      columns={[
        {
          key: 'section',
          label: t('field.section'),
          sort: 'section__school_class__order',
          render: (row) => row.section_name,
        },
        {
          key: 'teacher',
          label: t('field.teacher'),
          sort: 'teacher__full_name',
          render: (row) => row.teacher_name,
        },
        { key: 'year', label: t('field.year'), render: (row) => row.academic_year_name },
      ]}
      rowActions={[deleteAction('/class-teachers/')]}
    />
  );
}

const assignmentSchema = z.object({
  academic_year: requiredId(),
  section: requiredId(),
  subject: requiredId(),
  teacher: requiredId(),
});

export function AssignmentsPage() {
  const { t, heading, deleteAction } = useAcademics('nav.assignments');
  const form: FormConfig = {
    schema: assignmentSchema,
    defaults: { academic_year: '', section: '', subject: '', teacher: '' },
    fields: [
      { name: 'academic_year', label: t('field.year'), type: 'select', source: years },
      { name: 'section', label: t('field.section'), type: 'select', source: sections },
      { name: 'subject', label: t('field.subject'), type: 'select', source: subjects },
      { name: 'teacher', label: t('field.teacher'), type: 'select', source: teachers },
    ],
  };
  return (
    <ResourcePage<Assignment>
      {...heading}
      text={t('academics.assignmentsText')}
      endpoint="/teacher-assignments/"
      create={form}
      edit={form}
      filters={[
        { name: 'academic_year', label: t('field.year'), source: years },
        { name: 'section', label: t('field.section'), source: sections },
      ]}
      columns={[
        {
          key: 'section',
          label: t('field.section'),
          sort: 'section__school_class__order',
          render: (row) => row.section_name,
        },
        {
          key: 'subject',
          label: t('field.subject'),
          sort: 'subject__name',
          render: (row) => row.subject_name,
        },
        {
          key: 'teacher',
          label: t('field.teacher'),
          sort: 'teacher__full_name',
          render: (row) => row.teacher_name,
        },
        { key: 'year', label: t('field.year'), render: (row) => row.academic_year_name },
      ]}
      rowActions={[deleteAction('/teacher-assignments/')]}
    />
  );
}
