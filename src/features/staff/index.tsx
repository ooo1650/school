import { lazy } from 'react';
import type { Feature } from '@/app/feature';

const StaffPage = lazy(() => import('./StaffPage'));
const DepartmentsPage = lazy(() =>
  import('./SetupPages').then((m) => ({ default: m.DepartmentsPage })),
);
const DesignationsPage = lazy(() =>
  import('./SetupPages').then((m) => ({ default: m.DesignationsPage })),
);

const manage = { permission: 'staff.manage', scope: 'school' } as const;

export const staff: Feature = {
  group: 'nav.staffGroup',
  routes: [
    {
      path: '/staff',
      element: <StaffPage />,
      permission: 'staff.view',
      scope: 'school',
      nav: { label: 'nav.staff', icon: 'briefcase' },
    },
    {
      path: '/staff/departments',
      element: <DepartmentsPage />,
      ...manage,
      nav: { label: 'nav.departments', icon: 'layers' },
    },
    {
      path: '/staff/designations',
      element: <DesignationsPage />,
      ...manage,
      nav: { label: 'nav.designations', icon: 'layers' },
    },
  ],
};
