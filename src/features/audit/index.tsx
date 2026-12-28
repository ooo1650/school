import type { Feature } from '@/app/feature';
import { AuditPage } from './AuditPage';

export const audit: Feature = {
  group: 'nav.adminGroup',
  routes: [
    {
      path: '/audit-log',
      element: <AuditPage />,
      permission: 'core.view_audit_log',
      nav: { label: 'nav.audit', icon: 'history' },
    },
  ],
};
