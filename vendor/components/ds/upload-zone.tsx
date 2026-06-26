'use client';

import { UploadCloud } from 'lucide-react';
import type { DragEvent, ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { motion } from '@/lib/motion';

export function UploadZoneShell({
  label,
  hint,
  disabled = false,
  isDragging = false,
  error,
  children,
  onActivate,
  onBrowse,
  onDragEnter,
  onDragOver,
  onDragLeave,
  onDrop,
  className,
  primaryText = 'Drop files here to upload',
  secondaryContent,
}: {
  label?: string;
  hint?: string;
  disabled?: boolean;
  isDragging?: boolean;
  error?: string | null;
  children?: ReactNode;
  onActivate?: () => void;
  onBrowse?: () => void;
  onDragEnter?: (e: DragEvent<HTMLDivElement>) => void;
  onDragOver?: (e: DragEvent<HTMLDivElement>) => void;
  onDragLeave?: (e: DragEvent<HTMLDivElement>) => void;
  onDrop?: (e: DragEvent<HTMLDivElement>) => void;
  className?: string;
  primaryText?: string;
  secondaryContent?: ReactNode;
}) {
  const openPicker = onBrowse ?? onActivate;

  return (
    <div className={cn('space-y-2', className)}>
      {label ? <p className="text-sm font-medium text-foreground">{label}</p> : null}
      <div
        role={disabled ? undefined : 'button'}
        tabIndex={disabled ? -1 : 0}
        aria-label={label ? `Upload: ${label}` : 'Upload files'}
        aria-disabled={disabled || undefined}
        onClick={() => {
          if (disabled) return;
          onActivate?.();
        }}
        onKeyDown={(e) => {
          if (disabled) return;
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onActivate?.();
          }
        }}
        onDragEnter={onDragEnter}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        className={cn(
          motion.uploadZone,
          'w-full',
          !disabled && 'cursor-pointer',
          isDragging && motion.uploadZoneActive,
          disabled && 'cursor-not-allowed opacity-60',
          error && 'border-destructive/40'
        )}
      >
        {children}
        <UploadCloud
          className={cn('upload-zone-icon mb-3 h-10 w-10 text-primary', isDragging && 'scale-110')}
          strokeWidth={1.5}
          aria-hidden
        />
        {secondaryContent ?? (
          <>
            <p className="text-sm font-medium text-foreground">{primaryText}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              or{' '}
              <button
                type="button"
                disabled={disabled}
                onClick={(e) => {
                  e.stopPropagation();
                  if (disabled) return;
                  openPicker?.();
                }}
                className={cn(motion.link, 'text-xs')}
              >
                browse
              </button>
            </p>
          </>
        )}
        {hint ? <p className="mt-3 max-w-md text-xs text-muted-foreground">{hint}</p> : null}
      </div>
      {error ? (
        <p className="text-sm font-medium text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
