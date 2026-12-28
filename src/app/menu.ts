import { useCan } from '@/lib/session';
import type { FeatureRoute } from './feature';
import { features } from './features';

export type NavRoute = FeatureRoute & { nav: NonNullable<FeatureRoute['nav']> };

/** The pages this person can open, under their headings. Home and Calendar have none. */
export function useMenu() {
  const can = useCan();
  const groups = new Map<string, NavRoute[]>();
  for (const feature of features)
    for (const route of feature.routes)
      if (route.nav && can(route)) {
        const key = feature.group ?? '';
        groups.set(key, [...(groups.get(key) ?? []), route as NavRoute]);
      }
  return { groups, all: [...groups.values()].flat() };
}

/** The two pages each role opens most, on the phone's tab bar beside Home and Calendar. */
const TABS: Record<string, string[]> = {
  school_admin: ['/attendance', '/fees'],
  teacher: ['/attendance', '/homework'],
  accountant: ['/fees', '/accounts'],
  librarian: ['/library/loans', '/library'],
  student: ['/timetable', '/homework'],
  parent: ['/homework', '/fees'],
};

/** What the tab bar holds. The platform's owner sees schools until one is open. */
export function useTabs(role: string | undefined, inSchool: boolean) {
  const { all } = useMenu();
  const own = inSchool
    ? (TABS[role ?? ''] ?? TABS.school_admin!)
    : ['/platform/schools', '/audit-log'];
  return ['/', '/calendar', ...own]
    .map((path) => all.find((route) => route.path === path))
    .filter((route) => !!route);
}
