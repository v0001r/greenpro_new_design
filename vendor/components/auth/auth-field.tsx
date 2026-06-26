'use client';

import type { LucideIcon } from 'lucide-react';
import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { authInputClass } from '@/lib/auth-motion';
import { cn } from '@/lib/cn';

export function AuthFieldLabel({
  htmlFor,
  children,
  required,
}: {
  htmlFor: string;
  children: ReactNode;
  required?: boolean;
}) {
  return (
    <label htmlFor={htmlFor} className="text-sm font-medium text-[var(--auth-foreground)]">
      {children}
      {required ? <span className="ml-0.5 text-red-600">*</span> : null}
    </label>
  );
}

export const AuthTextInput = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement> & {
    id: string;
    icon?: LucideIcon;
    hasError?: boolean;
  }
>(function AuthTextInput({ id, icon: Icon, className, hasError, disabled, ...props }, ref) {
  return (
    <div className="group relative">
      {Icon ? (
        <Icon
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--auth-muted-foreground)] transition-colors duration-200 group-focus-within:text-[var(--auth-primary)]"
          strokeWidth={1.75}
        />
      ) : null}
      <input
        ref={ref}
        id={id}
        disabled={disabled}
        className={cn(
          authInputClass,
          'transition-all duration-200',
          Icon ? 'pl-9' : undefined,
          hasError ? 'border-red-300 focus:border-red-400 focus:ring-2 focus:ring-red-400/15' : undefined,
          disabled ? 'cursor-not-allowed bg-gray-50 opacity-70' : undefined,
          className,
        )}
        {...props}
      />
    </div>
  );
});
