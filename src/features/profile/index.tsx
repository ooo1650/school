import type { Feature } from '@/app/feature';
import { ProfilePage } from './ProfilePage';

export const profile: Feature = { routes: [{ path: '/profile', element: <ProfilePage /> }] };
