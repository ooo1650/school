import type { Feature } from '@/app/feature';
import { schoolPage } from '@/app/pages';

export const inventory: Feature = {
  group: 'nav.inventoryGroup',
  routes: [
    schoolPage('/inventory', () => import('./ItemsPage'), 'inventory.manage', 'nav.items', 'box'),
    schoolPage(
      '/inventory/movements',
      () => import('./MovementsPage'),
      'inventory.manage',
      'nav.movements',
      'history',
    ),
  ],
};
