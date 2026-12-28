import type { TFunction } from 'i18next';
import { z } from 'zod';
import type { FieldDef } from '@/components/fields';
import type { FormConfig } from '@/components/ResourcePage';
import {
  optionalEmail,
  optionalInt,
  optionalText,
  requiredDate,
  requiredId,
  requiredText,
} from '@/lib/schema';
import { sources } from '../shared';

export interface StudentRow {
  id: number;
  admission_no: string;
  full_name: string;
  gender: string;
  status: string;
  class_name: string | null;
  section_name: string | null;
  roll_no: number | null;
}

export interface GuardianLink {
  id: number;
  relation: string;
  is_primary: boolean;
  guardian: {
    id: number;
    full_name: string;
    phone: string;
    email: string;
    occupation: string;
    login_email: string | null;
  };
}

export interface Enrolment {
  id: number;
  student: number;
  student_name: string;
  academic_year: number;
  academic_year_name: string;
  section: number;
  section_name: string;
  class_name: string;
  roll_no: number | null;
  status: string;
}

export interface Student extends StudentRow {
  date_of_birth: string;
  admission_date: string;
  phone: string;
  address: string;
  blood_group: string;
  medical_notes: string;
  previous_school: string;
  name_np: string;
  iemis_no: string;
  birth_certificate_no: string;
  ethnicity: string;
  mother_tongue: string;
  disability: string;
  photo: string | null;
  guardians: GuardianLink[];
  enrolments: Enrolment[];
  login_email: string | null;
}

/** Finance and library staff get a short version without personal details. */
export const isFull = (student: StudentRow | Student): student is Student =>
  'date_of_birth' in student;

export const placeOf = (row: StudentRow) =>
  row.class_name ? `${row.class_name} ${row.section_name ?? ''}`.trim() : '–';

const ETHNICITIES = ['dalit', 'janajati', 'brahmin_chhetri', 'madhesi', 'muslim', 'other'];
const RELATIONS = ['father', 'mother', 'guardian'];
export const relationOptions = (t: TFunction) =>
  RELATIONS.map((value) => ({ value, label: t(`relation.${value}`) }));
const genderOptions = (t: TFunction) =>
  ['female', 'male', 'other'].map((value) => ({ value, label: t(`gender.${value}`) }));

const personal = {
  full_name: requiredText(150),
  date_of_birth: requiredDate(),
  gender: requiredText(),
  phone: optionalText(30),
  address: optionalText(300),
  blood_group: optionalText(5),
  medical_notes: optionalText(500),
  previous_school: optionalText(200),
  name_np: optionalText(150),
  iemis_no: optionalText(30),
  birth_certificate_no: optionalText(50),
  ethnicity: z.string(),
  mother_tongue: optionalText(50),
  disability: optionalText(100),
};

const personalFields = (t: TFunction): FieldDef[] => [
  { name: 'full_name', label: t('field.fullName') },
  { name: 'date_of_birth', label: t('students.birthDate'), type: 'date' },
  { name: 'gender', label: t('students.gender'), type: 'select', options: genderOptions(t) },
];
const extraFields = (t: TFunction): FieldDef[] => [
  { name: 'phone', label: t('field.phone'), type: 'tel', optional: true },
  { name: 'address', label: t('field.address'), optional: true },
  { name: 'blood_group', label: t('students.bloodGroup'), optional: true },
  { name: 'medical_notes', label: t('students.medicalNotes'), optional: true },
  { name: 'previous_school', label: t('students.previousSchool'), optional: true },
  { name: 'name_np', label: t('students.nameNp'), optional: true, help: t('students.nameNpHelp') },
  { name: 'iemis_no', label: t('students.iemis'), optional: true },
  { name: 'birth_certificate_no', label: t('students.birthCertificate'), optional: true },
  {
    name: 'ethnicity',
    label: t('students.ethnicity'),
    type: 'select',
    options: ETHNICITIES.map((value) => ({ value, label: t(`ethnicity.${value}`) })),
    optional: true,
    help: t('students.ethnicityHelp'),
  },
  { name: 'mother_tongue', label: t('students.motherTongue'), optional: true },
  { name: 'disability', label: t('students.disability'), optional: true },
];
const blankPersonal = Object.fromEntries(Object.keys(personal).map((name) => [name, '']));

const admissionSchema = z
  .object({
    ...personal,
    section: requiredId(),
    roll_no: optionalInt(),
    admission_no: optionalText(30),
    admission_date: requiredDate(),
    guardian_name: optionalText(150),
    guardian_phone: optionalText(30),
    guardian_email: optionalEmail(),
    guardian_relation: z.string(),
  })
  .refine((v) => !v.guardian_name || v.guardian_phone, {
    path: ['guardian_phone'],
    message: 'validation.required',
  })
  .refine((v) => !v.guardian_name || v.guardian_relation, {
    path: ['guardian_relation'],
    message: 'validation.required',
  });

export const admissionForm = (t: TFunction, today: string): FormConfig => ({
  schema: admissionSchema,
  defaults: {
    ...blankPersonal,
    section: '',
    roll_no: '',
    admission_no: '',
    admission_date: today,
    guardian_name: '',
    guardian_phone: '',
    guardian_email: '',
    guardian_relation: '',
  },
  fields: [
    ...personalFields(t),
    { name: 'section', label: t('field.section'), type: 'select', source: sources.sections },
    { name: 'roll_no', label: t('students.rollNo'), type: 'number', optional: true },
    { name: 'admission_date', label: t('students.admissionDate'), type: 'date' },
    {
      name: 'admission_no',
      label: t('students.admissionNo'),
      optional: true,
      help: t('students.admissionNoHelp'),
    },
    { name: 'guardian_name', label: t('students.guardianName'), optional: true },
    { name: 'guardian_phone', label: t('students.guardianPhone'), type: 'tel' },
    { name: 'guardian_email', label: t('students.guardianEmail'), type: 'email', optional: true },
    {
      name: 'guardian_relation',
      label: t('students.relation'),
      type: 'select',
      options: relationOptions(t),
    },
    ...extraFields(t),
  ],
  toBody: ({ guardian_name, guardian_phone, guardian_email, guardian_relation, ...student }) => ({
    ...student,
    guardian: guardian_name
      ? {
          full_name: guardian_name,
          phone: guardian_phone,
          email: guardian_email,
          relation: guardian_relation,
        }
      : undefined,
  }),
});

export const profileForm = (t: TFunction, student: Student): FormConfig => ({
  schema: z.object(personal),
  defaults: Object.fromEntries(
    Object.keys(personal).map((name) => [name, String(student[name as keyof Student] ?? '')]),
  ),
  fields: [...personalFields(t), ...extraFields(t)],
});
