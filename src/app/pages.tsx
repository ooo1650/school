import { lazy, type ComponentType } from 'react';
import type { IconName } from '@/components/Icon';
import type { FeatureRoute } from './feature';

type Load = () => Promise<{ default: ComponentType }>;

/** One lazily loaded page of the open school, with a sidebar entry when label and icon are given. */
export function schoolPage(
  path: string,
  load: Load,
  permission: string,
  label?: string,
  icon?: IconName,
): FeatureRoute {
  const Page = lazy(load);
  return {
    path,
    element: <Page />,
    permission,
    scope: 'school',
    nav: label && icon ? { label, icon } : undefined,
  };
}
