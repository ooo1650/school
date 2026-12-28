import type { Feature } from '@/app/feature';
import { SettingsPage } from './SettingsPage';

export const settings: Feature = {
  group: 'nav.adminGroup',
  routes: [
    {
      path: '/settings',
      element: <SettingsPage />,
      permission: 'schools.manage_settings',
      scope: 'school',
      nav: { label: 'nav.settings', icon: 'settings' },
    },
  ],
};
