import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiError } from '@/lib/api';
import { Button } from './Button';

function State({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-16 text-center">
      <p className="font-display text-xl font-semibold">{title}</p>
      {text && <p className="max-w-md text-slate-600">{text}</p>}
      {children}
    </div>
  );
}

export function LoadingState() {
  const { t } = useTranslation();
  return (
    <div
      role="status"
      className="flex items-center justify-center gap-3 animate-late py-16 text-slate-600"
    >
      <span className="size-5 animate-spin rounded-full border-2 border-slate-300 border-t-brand-700" />
      {t('state.loading')}
    </div>
  );
}

/** The shape of a list while it loads, so nothing jumps when the rows arrive. */
export function ListSkeleton() {
  const { t } = useTranslation();
  return (
    <div role="status" className="animate-late divide-y divide-slate-200">
      <span className="sr-only">{t('state.loading')}</span>
      {Array.from({ length: 6 }, (_, index) => (
        <div key={index} className="flex items-center gap-8 px-4 py-5">
          {['w-1/3', 'w-1/5', 'w-1/4'].map((width) => (
            <span
              key={width}
              className={`h-3.5 animate-shimmer rounded bg-linear-to-r from-slate-200 via-slate-100 to-slate-200 bg-[length:200%_100%] ${width}`}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ text, children }: { text?: string; children?: ReactNode }) {
  const { t } = useTranslation();
  return (
    <State title={t('state.emptyTitle')} text={text ?? t('state.emptyText')}>
      {children}
    </State>
  );
}

export function NoPermissionState() {
  const { t } = useTranslation();
  return <State title={t('state.forbiddenTitle')} text={t('state.forbiddenText')} />;
}

export function NotFoundState() {
  const { t } = useTranslation();
  return <State title={t('state.notFoundTitle')} text={t('state.notFoundText')} />;
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const { t } = useTranslation();
  if (error instanceof ApiError && error.status === 403) return <NoPermissionState />;
  return (
    <div role="alert">
      <State title={t('state.errorTitle')} text={errorMessage(error, t('state.errorText'))}>
        {onRetry && (
          <Button variant="secondary" onClick={onRetry}>
            {t('action.retry')}
          </Button>
        )}
      </State>
    </div>
  );
}

/** The most useful text for an error that isn't tied to one form field. */
export function errorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof ApiError)) return fallback;
  const general = error.fields?.non_field_errors;
  if (Array.isArray(general) && general.length) return general.join(' ');
  return error.message || fallback;
}
