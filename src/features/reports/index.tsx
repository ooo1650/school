import type { Feature } from '@/app/feature';
import { schoolPage } from '@/app/pages';

export const reports: Feature = {
  group: 'nav.adminGroup',
  routes: [
    schoolPage('/reports', () => import('./ReportsPage'), 'reports.view', 'nav.reports', 'chart'),
  ],
};
