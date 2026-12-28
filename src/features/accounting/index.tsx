import type { Feature } from '@/app/feature';
import { schoolPage } from '@/app/pages';

export const accounting: Feature = {
  group: 'nav.accountsGroup',
  routes: [
    schoolPage(
      '/accounts',
      () => import('./SummaryPage'),
      'accounting.manage',
      'accounts.summary',
      'chart',
    ),
    schoolPage(
      '/accounts/entries',
      () => import('./EntriesPage'),
      'accounting.manage',
      'nav.entries',
      'money',
    ),
    schoolPage(
      '/accounts/categories',
      () => import('./CategoriesPage'),
      'accounting.manage',
      'nav.accountCategories',
      'layers',
    ),
  ],
};
