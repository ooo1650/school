import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Button } from './Button';
import { Modal } from './Modal';
import { errorMessage } from './states';

interface Props {
  title: string;
  text: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => Promise<unknown>;
  onClose: () => void;
}

export function ConfirmDialog({ title, text, confirmLabel, danger, onConfirm, onClose }: Props) {
  const { t } = useTranslation();
  const mutation = useMutation({ mutationFn: onConfirm, onSuccess: onClose });
  return (
    <Modal title={title} onClose={onClose}>
      <p className="text-slate-700">{text}</p>
      {mutation.isError && (
        <p role="alert" className="mt-3 text-red-700">
          {errorMessage(mutation.error, t('state.errorText'))}
        </p>
      )}
      <div className="mt-6 flex justify-end gap-3 max-sm:*:grow">
        <Button variant="secondary" onClick={onClose}>
          {t('action.cancel')}
        </Button>
        <Button
          variant={danger ? 'danger' : 'primary'}
          busy={mutation.isPending}
          onClick={() => mutation.mutate()}
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
