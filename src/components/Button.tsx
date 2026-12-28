import type { ButtonHTMLAttributes } from 'react';

const STYLES = {
  primary: 'bg-brand-700 text-white hover:bg-brand-800',
  secondary: 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-100',
  danger: 'bg-red-600 text-white hover:bg-red-700',
  ghost: 'text-brand-700 hover:bg-brand-50',
};

const FLOATING =
  'max-lg:fixed max-lg:right-4 max-lg:bottom-[calc(var(--tabbar)+1rem)] max-lg:z-20 max-lg:min-h-14 max-lg:rounded-2xl max-lg:px-5 max-lg:shadow-lg max-lg:shadow-brand-900/25';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof STYLES;
  busy?: boolean;
  small?: boolean;
  /** On phones, floats above the tab bar at the right. For a page's one main action. */
  floating?: boolean;
}

export function Button({
  variant = 'primary',
  busy = false,
  small = false,
  floating = false,
  disabled,
  className = '',
  type = 'button',
  children,
  ...rest
}: Props) {
  return (
    <button
      type={type}
      disabled={disabled || busy}
      aria-busy={busy}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-medium transition duration-100 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 ${small ? 'min-h-10 px-3 text-sm' : 'min-h-11 px-4'} ${STYLES[variant]} ${floating ? FLOATING : ''} ${className}`}
      {...rest}
    >
      {busy && (
        <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      )}
      {children}
    </button>
  );
}
