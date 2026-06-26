import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { motion } from '@/lib/motion';
import { cn } from '@/lib/cn';

type ButtonVariant =
  | 'primary'
  | 'outline'
  | 'ghost'
  | 'destructive'
  | 'compact-primary'
  | 'compact-outline';
type ButtonSize = 'default' | 'sm' | 'icon';

const variantClass: Record<ButtonVariant, string> = {
  primary: motion.btnPrimary,
  outline: motion.btnOutline,
  ghost: motion.btnGhost,
  destructive: motion.btnDestructive,
  'compact-primary': motion.btnCompactPrimary,
  'compact-outline': motion.btnCompactOutline,
};

const sizeClass: Record<ButtonSize, string> = {
  default: '',
  sm: 'text-xs px-3 py-1.5',
  icon: cn(motion.iconBtn, 'h-8 w-8 p-0'),
};

export function Button({
  variant = 'primary',
  size = 'default',
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children?: ReactNode;
}) {
  return (
    <button
      type="button"
      className={cn(
        variantClass[variant],
        size !== 'default' ? sizeClass[size] : '',
        size === 'default' && variant.startsWith('compact') ? 'h-8' : '',
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
