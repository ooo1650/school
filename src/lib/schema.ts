import { z } from 'zod';

/**
 * Form inputs hold strings; these turn them into what the API expects.
 * Messages are translation keys, resolved where the error is shown.
 */
const REQUIRED = 'validation.required';

export const requiredText = (max = 200) =>
  z.string().trim().min(1, REQUIRED).max(max, 'validation.tooLong');
export const optionalText = (max = 200) => z.string().trim().max(max, 'validation.tooLong');
export const requiredEmail = () =>
  z.string().trim().min(1, REQUIRED).pipe(z.email('validation.email'));
export const optionalEmail = () =>
  z.union([z.literal(''), z.string().trim().pipe(z.email('validation.email'))]);
export const requiredDate = () => z.string().min(1, REQUIRED);
export const optionalId = () =>
  z.string().transform((value) => (value === '' ? null : Number(value)));
export const requiredId = () => z.string().min(1, REQUIRED).transform(Number);
export const requiredInt = () =>
  z.string().min(1, REQUIRED).regex(/^\d+$/, 'validation.wholeNumber').transform(Number);
export const optionalInt = () =>
  z
    .string()
    .regex(/^\d*$/, 'validation.wholeNumber')
    .transform((value) => (value === '' ? null : Number(value)));
/** Stays a string, so decimals never pass through floating point. */
export const requiredDecimal = () =>
  z
    .string()
    // "1,25,000" and "1 500" mean what they say, so accept them and send plain digits.
    .transform((value) => value.replace(/[,\s]/g, ''))
    .pipe(
      z
        .string()
        .min(1, REQUIRED)
        .regex(/^\d+(\.\d{1,2})?$/, 'validation.decimal'),
    );
