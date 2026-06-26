'use client';

import { Eye, EyeOff, Loader2, Lock } from 'lucide-react';
import { forwardRef, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { AuthFieldLabel } from '@/components/auth/auth-field';
import { authInputClass } from '@/lib/auth-motion';
import { cn } from '@/lib/cn';

export const AuthPasswordInput = forwardRef<
  HTMLInputElement,
  Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
    id: string;
    hasError?: boolean;
  }
>(function AuthPasswordInput({ id, hasError, disabled, className, ...props }, ref) {
  const [show, setShow] = useState(false);
  const [focused, setFocused] = useState(false);

  return (
    <div className={cn('group relative', focused && 'z-10')}>
      <Lock
        className={cn(
          'pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 transition-colors duration-200',
          focused ? 'text-[var(--auth-primary)]' : 'text-[var(--auth-muted-foreground)]',
        )}
      />
      <input
        ref={ref}
        id={id}
        type={show ? 'text' : 'password'}
        disabled={disabled}
        onFocus={(e) => {
          setFocused(true);
          props.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          props.onBlur?.(e);
        }}
        className={cn(
          authInputClass,
          'pl-9 pr-10 transition-all duration-200',
          hasError ? 'border-red-300 focus:border-red-400 focus:ring-2 focus:ring-red-400/15' : undefined,
          disabled ? 'cursor-not-allowed bg-gray-50 opacity-70' : undefined,
          className,
        )}
        {...props}
      />
      <button
        type="button"
        disabled={disabled}
        onClick={() => setShow((v) => !v)}
        className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-md text-[var(--auth-muted-foreground)] transition-colors hover:bg-[var(--auth-surface-muted)] hover:text-[var(--auth-foreground)] disabled:pointer-events-none disabled:opacity-40"
        aria-label={show ? 'Hide password' : 'Show password'}
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
});

export function AuthFieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="mt-1 text-sm font-medium text-red-500" role="alert">
      {message}
    </p>
  );
}

export function AuthSubmitButton({
  children,
  loading,
  className,
}: {
  children: ReactNode;
  loading?: boolean;
  className?: string;
}) {
  return (
    <button
      type="submit"
      disabled={loading}
      className={cn(
        'auth-submit-shine inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg text-sm font-semibold text-white shadow-[0_4px_14px_oklch(0.35_0.08_152/30%)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_6px_20px_oklch(0.35_0.08_152/38%)] active:translate-y-0 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:shadow-none',
        className,
      )}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
      {children}
    </button>
  );
}

export function AuthLegalNote() {
  return (
    <p className="text-center text-[11px] leading-relaxed text-[var(--auth-muted-foreground)]">
      This site is protected by reCAPTCHA and the Google{' '}
      <a
        href="https://policies.google.com/privacy"
        target="_blank"
        rel="noopener noreferrer"
        className="text-[var(--auth-primary)] transition-colors hover:underline"
      >
        Privacy Policy
      </a>{' '}
      and{' '}
      <a
        href="https://policies.google.com/terms"
        target="_blank"
        rel="noopener noreferrer"
        className="text-[var(--auth-primary)] transition-colors hover:underline"
      >
        Terms of Service
      </a>{' '}
      apply.
    </p>
  );
}
