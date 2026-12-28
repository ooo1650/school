import { lazy } from 'react';
import type { Feature } from '@/app/feature';

const StudentsPage = lazy(() => import('./StudentsPage'));
const StudentPage = lazy(() => import('./StudentPage'));
const PromotionPage = lazy(() => import('./PromotionPage'));

export const students: Feature = {
  group: 'nav.studentsGroup',
  routes: [
    {
      path: '/students',
      element: <StudentsPage />,
      permission: 'students.view',
      scope: 'school',
      nav: { label: 'nav.students', icon: 'student' },
    },
    {
      path: '/students/:id',
      element: <StudentPage />,
      permission: 'students.view',
      scope: 'school',
    },
    {
      path: '/promotion',
      element: <PromotionPage />,
      permission: 'students.manage',
      scope: 'school',
      nav: { label: 'nav.promotion', icon: 'layers' },
    },
  ],
};
