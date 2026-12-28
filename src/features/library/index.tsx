import type { Feature } from '@/app/feature';
import { schoolPage } from '@/app/pages';

export const library: Feature = {
  group: 'nav.libraryGroup',
  routes: [
    schoolPage('/library', () => import('./BooksPage'), 'library.view', 'nav.books', 'book'),
    schoolPage(
      '/library/loans',
      () => import('./LoansPage'),
      'library.view',
      'nav.loans',
      'clipboard',
    ),
  ],
};
