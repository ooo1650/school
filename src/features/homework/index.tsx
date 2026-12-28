import type { Feature } from '@/app/feature';
import { schoolPage } from '@/app/pages';

export const homework: Feature = {
  group: 'nav.teachingGroup',
  routes: [
    schoolPage(
      '/homework',
      () => import('./HomeworkPage'),
      'homework.view',
      'nav.homework',
      'book',
    ),
  ],
};
