import { publicPath } from '@/lib/publicPath';
import { cn } from '@/lib/cn';

const SIZE_MAP = {
  xs: 24,
  sm: 32,
  md: 40,
  lg: 56,
  xl: 72,
} as const;

export type GreenProLogoSize = keyof typeof SIZE_MAP | number;

function resolveSize(size: GreenProLogoSize): number {
  return typeof size === 'number' ? size : SIZE_MAP[size];
}

export function GreenProLogo({
  size = 'md',
  className,
  alt = 'GreenPro logo',
}: {
  size?: GreenProLogoSize;
  className?: string;
  alt?: string;
}) {
  const px = resolveSize(size);

  return (
    <img
      src={publicPath('/logo.png')}
      alt={alt}
      width={px}
      height={px}
      className={cn('shrink-0 object-contain', className)}
      decoding="async"
    />
  );
}

export function GreenProBrand({
  size = 'md',
  showWordmark = true,
  subtitle,
  compact = false,
  className,
  wordmarkClassName,
  subtitleClassName,
}: {
  size?: GreenProLogoSize;
  showWordmark?: boolean;
  subtitle?: string;
  compact?: boolean;
  className?: string;
  wordmarkClassName?: string;
  subtitleClassName?: string;
}) {
  return (
    <div className={cn('flex min-w-0 items-center gap-2.5', className)}>
      <GreenProLogo size={size} />
      {showWordmark ? (
        <div className={cn('min-w-0', compact && 'hidden md:block')}>
          <p className={cn('truncate text-sm font-bold tracking-tight text-foreground', wordmarkClassName)}>
            GreenPro
          </p>
          {subtitle ? (
            <p className={cn('truncate text-xs text-muted-foreground', subtitleClassName)}>{subtitle}</p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
