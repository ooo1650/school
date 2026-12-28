import { lazy } from 'react';
import type { Feature } from '@/app/feature';

const BalancesPage = lazy(() => import('./BalancesPage'));
const InvoicesPage = lazy(() => import('./InvoicesPage'));
const PaymentsPage = lazy(() => import('./PaymentsPage'));
const StructuresPage = lazy(() => import('./StructuresPage'));
const ExtraFeesPage = lazy(() => import('./ExtraFeesPage'));
const ScholarshipsPage = lazy(() => import('./ScholarshipsPage'));
const FeeTypesPage = lazy(() => import('./FeeTypesPage'));

const view = { permission: 'fees.view', scope: 'school' } as const;
const manage = { permission: 'fees.manage', scope: 'school' } as const;

export const fees: Feature = {
  group: 'nav.feesGroup',
  routes: [
    {
      path: '/fees',
      element: <BalancesPage />,
      ...view,
      nav: { label: 'nav.balances', icon: 'money' },
    },
    {
      path: '/fees/invoices',
      element: <InvoicesPage />,
      ...view,
      nav: { label: 'nav.invoices', icon: 'clipboard' },
    },
    {
      path: '/fees/payments',
      element: <PaymentsPage />,
      ...view,
      nav: { label: 'nav.payments', icon: 'money' },
    },
    {
      path: '/fees/structures',
      element: <StructuresPage />,
      ...manage,
      nav: { label: 'nav.structures', icon: 'layers' },
    },
    {
      path: '/fees/extra',
      element: <ExtraFeesPage />,
      ...manage,
      nav: { label: 'nav.extraFees', icon: 'layers' },
    },
    {
      path: '/fees/scholarships',
      element: <ScholarshipsPage />,
      ...manage,
      nav: { label: 'nav.scholarships', icon: 'award' },
    },
    {
      path: '/fees/types',
      element: <FeeTypesPage />,
      ...manage,
      nav: { label: 'nav.feeTypes', icon: 'layers' },
    },
  ],
};
