import { zodResolver } from '@hookform/resolvers/zod';
import type { ReactNode } from 'react';
import { FormProvider, useForm, type FieldValues, type Resolver } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import type { z } from 'zod';
import { ApiError } from '@/lib/api';
import { Button } from './Button';
import { FormField, type FieldDef } from './fields';
import { errorMessage } from './states';

interface Props<Schema extends z.ZodType<FieldValues, FieldValues>> {
  schema: Schema;
  fields: FieldDef[];
  defaultValues: FieldValues;
  submitLabel: string;
  onSubmit: (values: z.output<Schema>) => Promise<unknown>;
  onCancel?: () => void;
  /** Start again from the default values after saving. */
  resetOnSuccess?: boolean;
  children?: ReactNode;
}

export function Form<Schema extends z.ZodType<FieldValues, FieldValues>>({
  schema,
  fields,
  defaultValues,
  submitLabel,
  onSubmit,
  onCancel,
  resetOnSuccess,
  children,
}: Props<Schema>) {
  const { t } = useTranslation();
  const form = useForm<FieldValues>({
    resolver: zodResolver(schema) as unknown as Resolver<FieldValues>,
    defaultValues,
    // Checked on leaving a field, then as the person fixes it. Never while first typing.
    mode: 'onTouched',
  });

  const submit = form.handleSubmit(async (values) => {
    try {
      await onSubmit(values as z.output<Schema>);
      if (resetOnSuccess) form.reset();
    } catch (error) {
      const unmatched: string[] = [];
      if (error instanceof ApiError && error.fields) {
        for (const [name, messages] of Object.entries(error.fields)) {
          const message = Array.isArray(messages) ? messages.flat().join(' ') : String(messages);
          if (fields.some((field) => field.name === name)) {
            form.setError(name, { message }, { shouldFocus: true });
          } else {
            unmatched.push(message);
          }
        }
      } else {
        unmatched.push(errorMessage(error, t('state.errorText')));
      }
      if (unmatched.length) form.setError('root', { message: unmatched.join(' ') });
    }
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-4">
        {form.formState.errors.root && (
          <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">
            {form.formState.errors.root.message}
          </p>
        )}
        {fields.map((field) => (
          <FormField key={field.name} {...field} />
        ))}
        {children}
        <div className="mt-2 flex flex-wrap justify-end gap-3 max-sm:*:grow in-[dialog]:sticky in-[dialog]:bottom-0 in-[dialog]:-mx-5 in-[dialog]:border-t in-[dialog]:border-slate-200 in-[dialog]:bg-white in-[dialog]:px-5 in-[dialog]:pt-3 in-[dialog]:pb-3">
          {onCancel && (
            <Button variant="secondary" onClick={onCancel}>
              {t('action.cancel')}
            </Button>
          )}
          <Button type="submit" busy={form.formState.isSubmitting}>
            {submitLabel}
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}
