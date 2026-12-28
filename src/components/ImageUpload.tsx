import { useMutation } from '@tanstack/react-query';
import { useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiError } from '@/lib/api';
import { Button } from './Button';
import { errorMessage } from './states';

const TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 2 * 1024 * 1024;

interface Props {
  label: string;
  /** The API field name, used to read its error messages. */
  name: string;
  url: string | null;
  onChange: (file: File | null) => Promise<unknown>;
}

export function ImageUpload({ label, name, url, onChange }: Props) {
  const { t } = useTranslation();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const mutation = useMutation({ mutationFn: onChange });

  const choose = (file: File | undefined) => {
    if (input.current) input.current.value = '';
    if (!file) return;
    if (!TYPES.includes(file.type)) return setProblem(t('validation.imageType'));
    if (file.size > MAX_BYTES) return setProblem(t('validation.imageSize'));
    setProblem(null);
    mutation.mutate(file);
  };

  const serverError = () => {
    const fields = mutation.error instanceof ApiError ? mutation.error.fields?.[name] : null;
    return Array.isArray(fields)
      ? fields.join(' ')
      : errorMessage(mutation.error, t('state.errorText'));
  };
  const error = problem ?? (mutation.isError ? serverError() : null);

  return (
    <div className="flex items-center gap-4">
      {url ? (
        <img
          src={url}
          alt={label}
          className="size-20 shrink-0 rounded-lg border border-slate-200 object-cover"
        />
      ) : (
        <div className="flex size-20 shrink-0 items-center justify-center rounded-lg border border-dashed border-slate-400 text-center text-xs text-slate-600">
          {t('form.noImage')}
        </div>
      )}
      <div className="flex min-w-0 flex-col gap-1">
        <label htmlFor={id} className="font-medium">
          {label}
        </label>
        <input
          ref={input}
          id={id}
          type="file"
          accept={TYPES.join(',')}
          disabled={mutation.isPending}
          aria-describedby={`${id}-note`}
          onChange={(event) => choose(event.target.files?.[0])}
          className="max-w-full text-sm file:mr-3 file:min-h-9 file:rounded-lg file:border file:border-slate-300 file:bg-white file:px-3 file:font-medium"
        />
        <span id={`${id}-note`} className="text-sm text-slate-600">
          {t('form.imageHelp')}
        </span>
        {error && (
          <span role="alert" className="text-sm text-red-700">
            {error}
          </span>
        )}
        {url && (
          <Button
            small
            variant="ghost"
            className="self-start"
            busy={mutation.isPending}
            onClick={() => mutation.mutate(null)}
          >
            {t('action.remove')}
          </Button>
        )}
      </div>
    </div>
  );
}
