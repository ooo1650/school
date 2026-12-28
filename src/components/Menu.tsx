import { useEffect, useRef, useState } from 'react';
import { Icon } from './Icon';

interface Props {
  label: string;
  items: { label: string; danger?: boolean; run: () => void }[];
}

/** Less common actions behind one button. Arrow keys move, Escape closes. */
export function Menu({ label, items }: Props) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    list.current?.querySelector('button')?.focus();
    const close = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);

  const move = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      setOpen(false);
      button.current?.focus();
    }
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const buttons = [...list.current!.querySelectorAll('button')];
    const next = buttons.indexOf(document.activeElement as HTMLButtonElement) + step;
    buttons.at(next % buttons.length)?.focus();
  };

  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex size-10 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100"
      >
        <Icon name="more" />
      </button>
      {open && (
        <div
          ref={list}
          role="menu"
          onKeyDown={move}
          className="absolute top-full right-0 z-20 min-w-48 origin-top-right animate-appear rounded-lg border border-slate-200 bg-white p-1 text-left shadow-lg"
        >
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                item.run();
              }}
              className={`block min-h-10 w-full rounded-md px-3 text-left whitespace-nowrap hover:bg-slate-100 focus:bg-slate-100 ${item.danger ? 'text-red-700' : ''}`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
