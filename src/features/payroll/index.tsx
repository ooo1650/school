import { lazy } from 'react';
import type { Feature } from '@/app/feature';

const StaffPayPage = lazy(() => import('./StaffPayPage'));
const RunsPage = lazy(() => import('./RunsPage'));
const PayslipsPage = lazy(() => import('./PayslipsPage'));
const ComponentsPage = lazy(() => import('./ComponentsPage'));

const manage = { permission: 'payroll.manage', scope: 'school' } as const;

export const payroll: Feature = {
  group: 'nav.payGroup',
  routes: [
    {
      path: '/pay/staff',
      element: <StaffPayPage />,
      ...manage,
      nav: { label: 'nav.staffPay', icon: 'money' },
    },
    {
      path: '/pay/runs',
      element: <RunsPage />,
      ...manage,
      nav: { label: 'nav.payRuns', icon: 'calendar' },
    },
    {
      path: '/pay/payslips',
      element: <PayslipsPage />,
      permission: 'payroll.view',
      scope: 'school',
      nav: { label: 'nav.payslips', icon: 'clipboard' },
    },
    {
      path: '/pay/components',
      element: <ComponentsPage />,
      ...manage,
      nav: { label: 'nav.payComponents', icon: 'layers' },
    },
  ],
};
