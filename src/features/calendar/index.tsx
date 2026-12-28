import type { Feature } from '@/app/feature';
import { schoolPage } from '@/app/pages';

export const calendar: Feature = {
  routes: [
    schoolPage(
      '/calendar',
      () => import('./CalendarPage'),
      'planner.use',
      'nav.calendar',
      'calendar',
    ),
  ],
};
