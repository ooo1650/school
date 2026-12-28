import type { Feature } from '@/app/feature';
import { schoolPage } from '@/app/pages';

export const communication: Feature = {
  group: 'nav.communicationGroup',
  routes: [
    schoolPage(
      '/notices',
      () => import('./NoticesPage'),
      'communication.view',
      'nav.notices',
      'message',
    ),
    schoolPage(
      '/events',
      () => import('./EventsPage'),
      'communication.view',
      'nav.events',
      'calendar',
    ),
    schoolPage('/sms', () => import('./SmsPage'), 'communication.manage', 'nav.sms', 'message'),
    schoolPage('/notifications', () => import('./NotificationsPage'), 'communication.view'),
  ],
};
