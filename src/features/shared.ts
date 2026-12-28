import { now } from '@/demo/clock';
import type { OptionSource } from '@/components/fields';

const active = { is_active: true };

/** Drop-down choices used by several features. */
export const sources = {
  years: {
    endpoint: '/academic-years/',
    params: active,
    label: (row: { name: string }) => row.name,
    preselect: (row: { is_current: boolean }) => row.is_current,
  },
  classes: { endpoint: '/classes/', params: active, label: (row: { name: string }) => row.name },
  sections: {
    endpoint: '/sections/',
    params: active,
    label: (row: { class_name: string; name: string }) => `${row.class_name} ${row.name}`,
  },
  subjects: { endpoint: '/subjects/', params: active, label: (row: { name: string }) => row.name },
  teachers: {
    endpoint: '/users/',
    params: { role: 'teacher', is_active: true },
    label: (row: { full_name: string }) => row.full_name,
  },
  /** Use these three with a field of type "search": the lists are long. */
  students: {
    endpoint: '/students/',
    params: { status: 'active' },
    label: (row: { full_name: string; admission_no: string; class_name: string | null }) =>
      `${row.full_name} · ${row.class_name ?? row.admission_no}`,
  },
  anyStudents: {
    endpoint: '/students/',
    label: (row: { full_name: string; admission_no: string }) =>
      `${row.full_name} · ${row.admission_no}`,
  },
  staff: {
    endpoint: '/staff/',
    params: { status: 'active' },
    label: (row: { full_name: string }) => row.full_name,
  },
  feeTypes: { endpoint: '/fee-types/', params: active, label: (row: { name: string }) => row.name },
} satisfies Record<string, OptionSource>;

/** Today in the school's timezone, as the API expects it. */
export const todayIn = (timeZone: string | undefined) =>
  new Intl.DateTimeFormat('en-CA', { timeZone }).format(now());
