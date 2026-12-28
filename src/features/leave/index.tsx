import type { Feature } from '@/app/feature';
import { schoolPage } from '@/app/pages';

export const leave: Feature = {
  group: 'nav.staffGroup',
  routes: [
    schoolPage('/leave', () => import('./LeavePage'), 'leave.view', 'nav.leave', 'calendar'),
    schoolPage(
      '/leave/types',
      () => import('./LeaveTypesPage'),
      'leave.manage',
      'nav.leaveTypes',
      'layers',
    ),
  ],
};
