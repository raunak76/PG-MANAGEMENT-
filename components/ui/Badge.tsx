'use client';

import { cn } from '@/lib/utils';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'paid' | 'pending' | 'overdue' | 'open' | 'in_progress' | 'resolved' | 'available' | 'partially_occupied' | 'full' | 'occupied' | 'maintenance' | 'low' | 'medium' | 'high' | 'admin' | 'student' | 'approved' | 'rejected';
  className?: string;
  style?: React.CSSProperties;
}

export function Badge({ children, variant = 'default', className, style }: BadgeProps) {
  const variants: Record<string, string> = {
    default: 'bg-[var(--surface-container)] text-[var(--on-surface-variant)]',
    paid: 'status-paid',
    pending: 'status-pending',
    overdue: 'status-overdue',
    open: 'status-open',
    in_progress: 'status-progress',
    resolved: 'status-resolved',
    available: 'status-available',
    partially_occupied: 'status-partially-occupied',
    full: 'status-full',
    occupied: 'status-full',
    maintenance: 'status-maintenance',

    low: 'priority-low',
    medium: 'priority-medium',
    high: 'priority-high',
    admin: 'bg-blue-100 text-blue-700',
    student: 'bg-purple-100 text-purple-700',
    approved: 'status-resolved',
    rejected: 'status-overdue',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize',
        variants[variant],
        className
      )}
      style={style}
    >
      {children}
    </span>
  );
}
