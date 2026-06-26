import { Check } from 'lucide-react';
import { motion } from '@/lib/motion';
import { cn } from '@/lib/cn';

export function RegistrationFormField({
  label,
  required,
  error,
  helper,
  valid,
  showError = true,
  showValidIcon = true,
  children,
  className,
}: {
  label: string;
  required?: boolean;
  error?: string;
  helper?: string;
  valid?: boolean;
  showError?: boolean;
  showValidIcon?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  const displayError = showError && error;

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <label className={motion.regLabel}>
        {label}
        {required ? <span className="ml-0.5 text-destructive">*</span> : null}
      </label>
      <div className="relative">
        {children}
        {showValidIcon && valid && !displayError ? (
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-success animate-in zoom-in-50 duration-200">
            <Check className="h-4 w-4" strokeWidth={2.5} />
          </span>
        ) : null}
      </div>
      {displayError ? (
        <p
          className="text-xs text-destructive animate-in fade-in slide-in-from-top-0.5 duration-200"
          role="alert"
        >
          {error}
        </p>
      ) : helper ? (
        <p className="text-xs text-muted-foreground">{helper}</p>
      ) : null}
    </div>
  );
}

export function regInputClass(error?: boolean, withValidIcon?: boolean) {
  return cn(
    'h-10 w-full rounded-lg border border-border-subtle bg-surface text-sm text-foreground outline-none transition-all duration-200',
    'placeholder:text-muted-foreground',
    'focus:border-primary focus:ring-[3px] focus:ring-primary/12',
    withValidIcon && 'pr-10',
    error && 'border-destructive ring-1 ring-destructive/25 focus:ring-destructive/15'
  );
}
