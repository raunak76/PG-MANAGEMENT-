'use client';

import { cn } from '@/lib/utils';
import { ButtonHTMLAttributes, forwardRef } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', loading, children, disabled, ...props }, ref) => {
    const base = 'inline-flex items-center justify-center gap-2 font-semibold transition-all duration-200 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed';

    const variants = {
      primary: 'text-white shadow-lg hover:-translate-y-0.5 hover:shadow-xl active:translate-y-0',
      secondary: 'text-[var(--primary)] hover:bg-[var(--surface-container)] active:bg-[var(--surface-container)]',
      ghost: 'text-[var(--on-surface-variant)] hover:bg-[var(--surface-container)] hover:text-[var(--on-surface)]',
      danger: 'bg-[var(--error)] text-white hover:-translate-y-0.5 hover:shadow-lg',
      outline: 'border border-[var(--outline-variant)] text-[var(--on-surface)] hover:bg-[var(--surface-container)]',
    };

    const sizes = {
      sm: 'px-3 py-1.5 text-xs rounded-lg',
      md: 'px-4 py-2.5 text-sm rounded-xl',
      lg: 'px-6 py-3 text-base rounded-2xl',
    };

    const primaryStyle = variant === 'primary'
      ? { background: 'linear-gradient(135deg, #0060ad, #68abff)' }
      : {};

    return (
      <button
        ref={ref}
        className={cn(base, variants[variant], sizes[size], className)}
        style={primaryStyle}
        disabled={disabled || loading}
        {...props}
      >
        {loading && (
          <svg className="animate-spin" width="16" height="16" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="30 70" />
          </svg>
        )}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
