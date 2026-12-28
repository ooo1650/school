import type { TFunction } from 'i18next';
import { z } from 'zod';
import type { FormConfig } from '@/components/ResourcePage';
import {
  optionalText,
  requiredDate,
  requiredDecimal,
  requiredId,
  requiredText,
} from '@/lib/schema';
import { isPositive } from '@/lib/money';
import { sources } from '../shared';

export interface Balance {
  id: number;
  admission_no: string;
  full_name: string;
  class_name: string | null;
  section_name: string | null;
  billed: string;
  paid: string;
  balance: string;
  overdue: string;
}

export interface Invoice {
  id: number;
  invoice_no: string;
  student: number;
  student_name: string;
  class_name: string;
  title: string;
  issue_date: string;
  due_date: string;
  status: 'issued' | 'cancelled';
  total: string;
  paid: string;
  balance: string;
}

export interface Payment {
  id: number;
  receipt_no: string;
  student: number;
  student_name: string;
  kind: 'payment' | 'reversal';
  amount: string;
  date: string;
  method: string;
  reference: string;
  reverses_no: string | null;
  reversed_by_no: string | null;
}

export const FREQUENCIES = ['monthly', 'yearly', 'once'];
export const frequencyOptions = (t: TFunction) =>
  FREQUENCIES.map((value) => ({ value, label: t(`frequency.${value}`) }));
export const methodOptions = (t: TFunction, methods = ['cash', 'bank', 'cheque', 'wallet']) =>
  methods.map((value) => ({ value, label: t(`method.${value}`) }));

export const amount = () => requiredDecimal().refine(isPositive, 'validation.positive');

export const paymentForm = (t: TFunction, today: string, balance: string): FormConfig => ({
  schema: z.object({
    amount: amount(),
    date: requiredDate(),
    method: requiredText(),
    reference: optionalText(100),
    note: optionalText(300),
  }),
  defaults: {
    amount: isPositive(balance) ? balance : '',
    date: today,
    method: 'cash',
    reference: '',
    note: '',
  },
  fields: [
    { name: 'amount', label: t('fees.amount'), type: 'number', help: t('fees.amountHelp') },
    { name: 'date', label: t('field.date'), type: 'date' },
    { name: 'method', label: t('fees.method'), type: 'select', options: methodOptions(t) },
    { name: 'reference', label: t('fees.reference'), optional: true },
    { name: 'note', label: t('fees.note'), optional: true },
  ],
});

export const extraFeeForm = (t: TFunction): FormConfig => ({
  schema: z.object({
    academic_year: requiredId(),
    fee_type: requiredId(),
    amount: amount(),
    frequency: requiredText(),
  }),
  defaults: { academic_year: '', fee_type: '', amount: '', frequency: 'monthly' },
  fields: [
    { name: 'academic_year', label: t('field.year'), type: 'select', source: sources.years },
    { name: 'fee_type', label: t('fees.type'), type: 'select', source: sources.feeTypes },
    { name: 'amount', label: t('fees.amount'), type: 'number' },
    {
      name: 'frequency',
      label: t('fees.frequency'),
      type: 'select',
      options: frequencyOptions(t),
    },
  ],
});

export const reasonForm = (t: TFunction): FormConfig => ({
  schema: z.object({ reason: requiredText(300) }),
  defaults: { reason: '' },
  fields: [{ name: 'reason', label: t('field.reason') }],
});
