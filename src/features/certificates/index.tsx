import type { Feature } from '@/app/feature';
import { schoolPage } from '@/app/pages';

export const certificates: Feature = {
  group: 'nav.studentsGroup',
  routes: [
    schoolPage(
      '/certificates',
      () => import('./CertificatesPage'),
      'certificates.manage',
      'nav.certificates',
      'award',
    ),
  ],
};
