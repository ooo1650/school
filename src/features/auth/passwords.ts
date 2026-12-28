import { z } from 'zod';

/** The server applies the full password rules; this catches the common mistakes early. */
export const newPassword = () =>
  z.string().min(1, 'validation.required').min(10, 'validation.passwordLength');

export const passwordsMatch = (first: string, second: string) => ({
  check: (values: Record<string, unknown>) => values[first] === values[second],
  options: { path: [second], message: 'validation.passwordMatch' },
});
