import type { Feature } from '@/app/feature';
import { schoolPage } from '@/app/pages';

export const timetable: Feature = {
  group: 'nav.teachingGroup',
  routes: [
    schoolPage(
      '/timetable',
      () => import('./TimetablePage'),
      'timetable.view',
      'nav.timetable',
      'calendar',
    ),
    schoolPage(
      '/timetable/cover',
      () => import('./CoverPage'),
      'timetable.manage',
      'nav.cover',
      'users',
    ),
    schoolPage(
      '/timetable/periods',
      () => import('./PeriodsPage'),
      'timetable.manage',
      'nav.periods',
      'history',
    ),
  ],
};
