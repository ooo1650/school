import { useLayoutEffect, useSyncExternalStore } from 'react';

/** The open page's title, which the phone's title bar shows in place of a heading on the page. */
let title: string | null = null;
const listeners = new Set<() => void>();
const set = (next: string | null) => {
  title = next;
  listeners.forEach((listener) => listener());
};

export function useSetPageTitle(next: string) {
  useLayoutEffect(() => {
    set(next);
    return () => set(null);
  }, [next]);
}

export const usePageTitle = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => title,
  );
