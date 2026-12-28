import { academics } from '@/features/academics';
import { accounting } from '@/features/accounting';
import { attendance } from '@/features/attendance';
import { audit } from '@/features/audit';
import { calendar } from '@/features/calendar';
import { certificates } from '@/features/certificates';
import { communication } from '@/features/communication';
import { dashboard } from '@/features/dashboard';
import { exams } from '@/features/exams';
import { fees } from '@/features/fees';
import { homework } from '@/features/homework';
import { hostel } from '@/features/hostel';
import { inventory } from '@/features/inventory';
import { leave } from '@/features/leave';
import { library } from '@/features/library';
import { payroll } from '@/features/payroll';
import { profile } from '@/features/profile';
import { reports } from '@/features/reports';
import { schools } from '@/features/schools';
import { settings } from '@/features/settings';
import { staff } from '@/features/staff';
import { students } from '@/features/students';
import { timetable } from '@/features/timetable';
import { transport } from '@/features/transport';
import { users } from '@/features/users';
import type { Feature } from './feature';

/** Add a new module's feature here. Sidebar order follows this list, daily work first. */
export const features: Feature[] = [
  dashboard,
  calendar,
  schools,
  attendance,
  students,
  certificates,
  homework,
  timetable,
  exams,
  fees,
  accounting,
  staff,
  leave,
  payroll,
  communication,
  library,
  transport,
  hostel,
  inventory,
  academics,
  reports,
  users,
  settings,
  audit,
  profile,
];
