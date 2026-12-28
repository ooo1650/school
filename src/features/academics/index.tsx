import type { Feature, FeatureRoute } from '@/app/feature';
import {
  AcademicYearsPage,
  AssignmentsPage,
  ClassesPage,
  ClassSubjectsPage,
  ClassTeachersPage,
  HolidaysPage,
  SectionsPage,
  SubjectsPage,
  TermsPage,
} from './pages';

const page = (
  path: string,
  element: FeatureRoute['element'],
  nav: NonNullable<FeatureRoute['nav']>,
): FeatureRoute => ({
  path: `/academics/${path}`,
  element,
  permission: 'academics.view',
  scope: 'school',
  nav,
});

export const academics: Feature = {
  group: 'nav.academics',
  routes: [
    page('years', <AcademicYearsPage />, { label: 'nav.years', icon: 'calendar' }),
    page('terms', <TermsPage />, { label: 'nav.terms', icon: 'calendar' }),
    page('holidays', <HolidaysPage />, { label: 'nav.holidays', icon: 'calendar' }),
    page('classes', <ClassesPage />, { label: 'nav.classes', icon: 'layers' }),
    page('sections', <SectionsPage />, { label: 'nav.sections', icon: 'layers' }),
    page('subjects', <SubjectsPage />, { label: 'nav.subjects', icon: 'book' }),
    page('class-subjects', <ClassSubjectsPage />, { label: 'nav.classSubjects', icon: 'book' }),
    page('class-teachers', <ClassTeachersPage />, {
      label: 'nav.classTeachers',
      icon: 'clipboard',
    }),
    page('assignments', <AssignmentsPage />, { label: 'nav.assignments', icon: 'clipboard' }),
  ],
};
