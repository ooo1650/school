import { useEffect } from 'react';

/**
 * Every role has its own colour, like the houses of a school. It is set on the page as
 * data-house, and src/index.css turns it into the whole palette.
 */
export function useHouse(role: string | undefined) {
  useEffect(() => {
    document.documentElement.dataset.house = role ?? '';
  }, [role]);
}
