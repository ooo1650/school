import type { ReactNode } from 'react';

const TONES = {
  green: 'bg-emerald-100 text-emerald-900',
  grey: 'bg-slate-200 text-slate-800',
  red: 'bg-red-100 text-red-900',
  amber: 'bg-amber-100 text-amber-950',
  brand: 'bg-brand-100 text-brand-800',
};

export function Badge({
  tone = 'grey',
  children,
}: {
  tone?: keyof typeof TONES;
  children: ReactNode;
}) {
  return (
    <span className={`inline-block rounded-md px-2 py-0.5 text-sm font-medium ${TONES[tone]}`}>
      {children}
    </span>
  );
}
