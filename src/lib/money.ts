/** Formats the API's decimal text. The amount is never turned into a floating-point number. */
export function formatMoney(amount: string | null | undefined, currency: string): string {
  if (amount === null || amount === undefined) return '–';
  const lakhs = currency === 'NPR' || currency === 'INR';
  const formatter = new Intl.NumberFormat(lakhs ? 'en-IN' : 'en-US', { minimumFractionDigits: 2 });
  // The non-breaking space keeps the currency and amount on one line.
  return `${currency}\u00a0${formatter.format(amount as Intl.StringNumericLiteral)}`;
}

/** Whether decimal text is more than zero, without parsing it as a float. */
export const isPositive = (amount: string) => !amount.startsWith('-') && /[1-9]/.test(amount);
