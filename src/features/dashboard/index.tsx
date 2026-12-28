import type { Feature } from '@/app/feature';
import { DashboardPage } from './DashboardPage';

export const dashboard: Feature = {
  routes: [
    { path: '/', element: <DashboardPage />, nav: { label: 'nav.dashboard', icon: 'home' } },
  ],
};
