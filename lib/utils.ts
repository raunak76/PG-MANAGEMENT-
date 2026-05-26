import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, formatDistanceToNow } from 'date-fns';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(date: Date | string) {
  return format(new Date(date), 'dd MMM yyyy');
}

export function formatDateTime(date: Date | string) {
  return format(new Date(date), 'dd MMM yyyy, hh:mm a');
}

export function timeAgo(date: Date | string) {
  return formatDistanceToNow(new Date(date), { addSuffix: true });
}

export function generateReceiptNumber() {
  const now = Date.now();
  const rand = Math.floor(Math.random() * 1000);
  return `RCP-${now}-${rand}`;
}

export function getInitials(name: string) {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export const DAYS_OF_WEEK = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
] as const;

export const MEAL_TYPES = ['breakfast', 'lunch', 'dinner'] as const;

export const MEAL_TIMINGS = {
  breakfast: '7:00 AM – 9:00 AM',
  lunch: '12:00 PM – 2:00 PM',
  dinner: '7:00 PM – 9:00 PM',
};
