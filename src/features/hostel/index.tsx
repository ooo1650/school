import type { Feature } from '@/app/feature';
import { schoolPage } from '@/app/pages';

export const hostel: Feature = {
  group: 'nav.hostelGroup',
  routes: [
    schoolPage('/hostel', () => import('./StaysPage'), 'hostel.view', 'nav.stays', 'bed'),
    schoolPage(
      '/hostel/rooms',
      () => import('./RoomsPage'),
      'hostel.manage',
      'nav.rooms',
      'layers',
    ),
  ],
};
