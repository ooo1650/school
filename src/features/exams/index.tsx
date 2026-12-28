import { lazy } from 'react';
import type { Feature } from '@/app/feature';

const ExamsPage = lazy(() => import('./ExamsPage'));
const PapersPage = lazy(() => import('./PapersPage'));
const MarksPage = lazy(() => import('./MarksPage'));
const ResultsPage = lazy(() => import('./ResultsPage'));
const GradesPage = lazy(() => import('./GradesPage'));

const manage = { permission: 'exams.manage', scope: 'school' } as const;

export const exams: Feature = {
  group: 'nav.examsGroup',
  routes: [
    {
      path: '/exams/results',
      element: <ResultsPage />,
      permission: 'exams.view',
      scope: 'school',
      nav: { label: 'nav.results', icon: 'chart' },
    },
    {
      path: '/exams/marks',
      element: <MarksPage />,
      permission: 'exams.enter_marks',
      scope: 'school',
      nav: { label: 'nav.marks', icon: 'clipboard' },
    },
    {
      path: '/exams',
      element: <ExamsPage />,
      ...manage,
      nav: { label: 'nav.exams', icon: 'calendar' },
    },
    {
      path: '/exams/papers',
      element: <PapersPage />,
      ...manage,
      nav: { label: 'nav.papers', icon: 'book' },
    },
    {
      path: '/exams/grades',
      element: <GradesPage />,
      ...manage,
      nav: { label: 'nav.grades', icon: 'layers' },
    },
  ],
};
