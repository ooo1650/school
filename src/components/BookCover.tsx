import type { ReactNode } from 'react';

/** An exercise book: a coloured cover with a darker taped spine. */
export function BookCover({
  className = '',
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`relative overflow-hidden rounded-r-2xl rounded-l-md bg-brand-700 text-white ${className}`}
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-[var(--spine)] bg-brand-900"
      />
      {children}
    </div>
  );
}

/** The white name label stuck on the cover, with its ruled lines. */
export function BookLabel({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="rounded-md bg-white p-1.5 text-slate-900">
      <div className="rounded-sm border border-brand-600 px-4 pt-1 pb-3">
        {items.map(([label, value]) => (
          <div key={label} className="flex items-baseline gap-3 border-b border-slate-300 pt-2">
            <dt className="w-14 shrink-0 text-sm text-slate-600">{label}</dt>
            <dd className="min-w-0 font-display text-lg leading-snug font-semibold break-words">
              {value}
            </dd>
          </div>
        ))}
      </div>
    </dl>
  );
}
