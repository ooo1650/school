import type { Feature } from '@/app/feature';
import { UsersPage } from './UsersPage';

export const users: Feature = {
  group: 'nav.adminGroup',
  routes: [
    {
      path: '/users',
      element: <UsersPage />,
      permission: 'accounts.manage_users',
      scope: 'school',
      nav: { label: 'nav.users', icon: 'users' },
    },
  ],
};
