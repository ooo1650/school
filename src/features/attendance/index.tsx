import type { Feature } from '@/app/feature';
import { schoolPage } from '@/app/pages';

export const attendance: Feature = {
  group: 'nav.attendanceGroup',
  routes: [
    schoolPage(
      '/attendance',
      () => import('./StudentAttendancePage'),
      'attendance.mark',
      'nav.attendance',
      'check',
    ),
    schoolPage(
      '/attendance/report',
      () => import('./StudentReportPage'),
      'attendance.mark',
      'nav.attendanceReport',
      'chart',
    ),
    schoolPage(
      '/attendance/staff',
      () => import('./StaffAttendancePage'),
      'attendance.staff',
      'nav.staffAttendance',
      'briefcase',
    ),
    schoolPage(
      '/attendance/staff/report',
      () => import('./StaffReportPage'),
      'attendance.staff',
      'nav.staffAttendanceReport',
      'chart',
    ),
  ],
};
