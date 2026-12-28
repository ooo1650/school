import type { Feature } from '@/app/feature';
import { SchoolsPage } from './SchoolsPage';

export const schools: Feature = {
  routes: [
    {
      path: '/platform/schools',
      element: <SchoolsPage />,
      permission: 'schools.manage_platform',
      scope: 'platform',
      nav: { label: 'nav.schools', icon: 'school' },
    },
  ],
};
