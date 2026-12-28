import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from './Button';
import { Form } from './Form';
import { Icon } from './Icon';
import { Modal } from './Modal';
import type { FormConfig } from './ResourcePage';
import { useToast } from './Toast';

interface Props {
  label: string;
  text?: string;
  form: FormConfig;
  submitLabel?: string;
  variant?: 'primary' | 'secondary';
  /** Normal beside a page title, small inside a panel. */
  size?: 'small' | 'normal';
  /** The page's main action, which floats on phones. */
  floating?: boolean;
  onSubmit: (body: unknown) => Promise<unknown>;
  /** Message after saving. May use what the server answered. */
  done?: string | ((result: unknown) => string);
}

/** A button that opens a form. Everything on screen is refreshed after saving. */
export function FormButton({
  label,
  text,
  form,
  submitLabel,
  variant,
  size = 'small',
  floating,
  onSubmit,
  done,
}: Props) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        small={size === 'small'}
        floating={floating}
        variant={variant ?? 'secondary'}
        onClick={() => setOpen(true)}
      >
        {floating && <Icon name="plus" className="size-4" />}
        {label}
      </Button>
      {open && (
        <Modal title={label} onClose={() => setOpen(false)}>
          {text && <p className="mb-4 text-slate-700">{text}</p>}
          <Form
            schema={form.schema}
            fields={form.fields}
            defaultValues={form.defaults}
            submitLabel={submitLabel ?? (label === t('action.edit') ? t('action.save') : label)}
            onSubmit={async (values) => {
              const result = await onSubmit(form.toBody ? form.toBody(values) : values);
              await client.invalidateQueries({ predicate: (q) => q.queryKey[0] !== 'session' });
              setOpen(false);
              toast((typeof done === 'function' ? done(result) : done) ?? t('form.saved'));
            }}
            onCancel={() => setOpen(false)}
          />
        </Modal>
      )}
    </>
  );
}
