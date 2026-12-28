import type { TFunction } from 'i18next';
import { z } from 'zod';
import type { FormConfig } from '@/components/ResourcePage';
import { optionalText, requiredDate, requiredText } from '@/lib/schema';

const schema = z
  .object({
    title: requiredText(150),
    description: optionalText(2000),
    start_date: requiredDate(),
    end_date: requiredDate(),
  })
  .refine((v) => v.end_date >= v.start_date, {
    path: ['end_date'],
    message: 'validation.dateOrder',
  });

/** Used by the events list and the calendar, which already knows the day. */
export const eventForm = (t: TFunction, day = ''): FormConfig => ({
  schema,
  defaults: { title: '', description: '', start_date: day, end_date: day },
  fields: [
    { name: 'title', label: t('field.name') },
    { name: 'start_date', label: t('field.startDate'), type: 'date' },
    { name: 'end_date', label: t('field.endDate'), type: 'date' },
    { name: 'description', label: t('field.details'), type: 'textarea', optional: true },
  ],
});
