import { useEffect, useId, useRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from './Icon';

interface Props {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/** Native dialog: the browser traps focus, closes on Escape and restores focus. */
export function Modal({ title, onClose, children }: Props) {
  const { t } = useTranslation();
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    // Ready to type. Not on touch screens, where it would raise the keyboard over the form.
    // Waits a frame, so a remount doesn't count as leaving the field and show an error.
    const frame = requestAnimationFrame(() => {
      if (window.matchMedia?.('(pointer: coarse)').matches) return;
      dialog
        ?.querySelector<HTMLElement>('form :is(input:not([type=file]), select, textarea)')
        ?.focus();
    });
    return () => {
      cancelAnimationFrame(frame);
      dialog?.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-3xl bg-white p-0 shadow-xl backdrop:bg-slate-900/35 sm:m-auto sm:w-[36rem] sm:rounded-2xl"
    >
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-2">
        <h2 id={titleId} className="font-display text-xl font-semibold">
          {title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={t('action.close')}
          className="flex size-11 items-center justify-center rounded-lg hover:bg-slate-100"
        >
          <Icon name="close" />
        </button>
      </header>
      <div className="p-5 max-sm:pb-[calc(1.25rem+env(safe-area-inset-bottom))]">{children}</div>
    </dialog>
  );
}
