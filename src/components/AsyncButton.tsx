import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Button } from './Button';
import { errorMessage } from './states';

interface Props {
  label: string;
  run: () => Promise<unknown>;
  variant?: 'ghost' | 'secondary';
}

/** Runs something at once, such as a download, and says so if it fails. */
export function AsyncButton({ label, run, variant = 'ghost' }: Props) {
  const { t } = useTranslation();
  const mutation = useMutation({ mutationFn: run });
  return (
    <span className="inline-flex flex-col items-end">
      <Button
        small={variant === 'ghost'}
        variant={variant}
        busy={mutation.isPending}
        onClick={() => mutation.mutate()}
      >
        {label}
      </Button>
      {mutation.isError && (
        <span role="alert" className="text-sm text-red-700">
          {errorMessage(mutation.error, t('state.errorText'))}
        </span>
      )}
    </span>
  );
}
