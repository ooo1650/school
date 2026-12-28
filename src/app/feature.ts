import type { ReactNode } from 'react';
import type { IconName } from '@/components/Icon';
import type { Access } from '@/lib/session';

export interface FeatureRoute extends Access {
  path: string;
  element: ReactNode;
  /** Shown in the sidebar when set. */
  nav?: { label: string; icon: IconName };
}

/** What each folder in src/features exports. Menus and guards are built from it. */
export interface Feature {
  /** Sidebar heading, as a translation key. */
  group?: string;
  routes: FeatureRoute[];
}
