import { useEffect, useId, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from './Icon';

const EXIT = 140;

interface Props {
  title: string;
  onClose: () => void;
  /** A function gets `close`, which slides the sheet away first. */
  children: ReactNode | ((close: () => void) => ReactNode);
}

/**
 * Choices that slide up from the bottom. Swipe down, tap outside, or use the close button.
 * Forms use Modal instead, which a stray swipe can't close.
 */
export function Sheet({ title, onClose, children }: Props) {
  const { t } = useTranslation();
  const ref = useRef<HTMLDialogElement>(null);
  const drag = useRef<{ from: number; y: number; at: number; speed: number } | null>(null);
  const latest = useRef(onClose);
  const [closing, setClosing] = useState(false);
  const titleId = useId();
  useEffect(() => {
    latest.current = onClose;
  });
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  const close = () => setClosing(true);
  useEffect(() => {
    const dialog = ref.current;
    if (!closing || !dialog) return;
    // Turning the transition on before moving lets the sheet leave from where the finger let go.
    dialog.style.transition = '';
    dialog.getBoundingClientRect();
    dialog.style.transform = '';
    dialog.dataset.closing = '';
    const timer = setTimeout(() => latest.current(), EXIT);
    return () => clearTimeout(timer);
  }, [closing]);

  const start = (event: PointerEvent<HTMLElement>) => {
    if ((event.target as Element).closest('button') || !event.isPrimary) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { from: event.clientY, y: 0, at: event.timeStamp, speed: 0 };
  };
  const move = (event: PointerEvent) => {
    const now = drag.current;
    if (!now || !ref.current) return;
    const y = Math.max(0, event.clientY - now.from);
    const time = event.timeStamp - now.at;
    if (time > 0) now.speed = (y - now.y) / time;
    now.y = y;
    now.at = event.timeStamp;
    ref.current.style.transition = 'none';
    ref.current.style.transform = `translateY(${y}px)`;
  };
  const end = (event: PointerEvent) => {
    const now = drag.current;
    const dialog = ref.current;
    drag.current = null;
    if (!now || !dialog) return;
    const flicked = now.speed > 0.4 && event.timeStamp - now.at < 100;
    if (event.type === 'pointerup' && (flicked || now.y > dialog.offsetHeight / 4)) return close();
    dialog.style.transition = '';
    dialog.style.transform = '';
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        // The dialog's own area is filled by its children, so this is the page behind it.
        if (event.target === ref.current) close();
      }}
      className="sheet m-0 mx-auto mt-auto max-h-[88dvh] w-full max-w-xl overflow-hidden rounded-t-3xl bg-white p-0 text-slate-900 shadow-xl backdrop:bg-slate-900/35 open:flex"
    >
      <div className="flex min-h-0 w-full flex-col">
        <header
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
          className="shrink-0 touch-none px-4 pt-2 pb-1 select-none"
        >
          <span aria-hidden="true" className="mx-auto block h-1 w-9 rounded-full bg-slate-300" />
          <div className="flex items-center justify-between">
            <h2 id={titleId} className="font-display text-xl font-semibold">
              {title}
            </h2>
            <button
              type="button"
              onClick={close}
              aria-label={t('action.close')}
              className="-mr-2 flex size-11 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100"
            >
              <Icon name="close" />
            </button>
          </div>
        </header>
        <div className="min-h-0 overflow-y-auto overscroll-contain px-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
          {typeof children === 'function' ? children(close) : children}
        </div>
      </div>
    </dialog>
  );
}
