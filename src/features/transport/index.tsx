import type { Feature } from '@/app/feature';
import { schoolPage } from '@/app/pages';

export const transport: Feature = {
  group: 'nav.transportGroup',
  routes: [
    schoolPage('/transport', () => import('./RidersPage'), 'transport.view', 'nav.riders', 'bus'),
    schoolPage(
      '/transport/stops',
      () => import('./StopsPage'),
      'transport.manage',
      'nav.stops',
      'calendar',
    ),
    schoolPage(
      '/transport/vehicles',
      () => import('./VehiclesPage'),
      'transport.manage',
      'nav.vehicles',
      'bus',
    ),
  ],
};
