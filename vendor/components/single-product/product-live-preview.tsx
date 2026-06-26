import { Package } from 'lucide-react';
import { motion } from '@/lib/motion';
import { cn } from '@/lib/cn';

export function ProductLivePreview({
  productName,
  categoryLabel,
  description,
  className,
}: {
  productName: string;
  categoryLabel: string;
  description: string;
  className?: string;
}) {
  const hasContent = Boolean(productName.trim() || categoryLabel || description.trim());
  const shortDescription =
    description.length > 120 ? `${description.slice(0, 120).trim()}…` : description;

  if (!hasContent) {
    return (
      <aside
        className={cn(
          motion.card,
          'flex flex-col items-center justify-center border-dashed border-border-subtle bg-surface-muted/30 p-6 text-center',
          className
        )}
      >
        <div className="grid h-10 w-10 place-items-center rounded-lg bg-surface-muted text-muted-foreground">
          <Package className="h-5 w-5" />
        </div>
        <p className="mt-3 text-sm font-medium text-foreground">Live preview</p>
        <p className="mt-1 max-w-[200px] text-xs text-muted-foreground">
          Start typing to see your product summary here.
        </p>
      </aside>
    );
  }

  return (
    <aside
      className={cn(
        motion.card,
        'border-primary/15 bg-primary-soft/20 p-4 transition-all duration-300 animate-in fade-in duration-300',
        className
      )}
    >
      <div className="mb-3 flex items-center gap-2">
        <div className="grid h-8 w-8 place-items-center rounded-lg bg-primary-soft text-primary">
          <Package className="h-4 w-4" />
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">Live preview</p>
          <p className="text-[11px] text-muted-foreground">Updates as you type</p>
        </div>
      </div>

      <dl className="space-y-3">
        <div>
          <dt className="text-xs font-medium text-muted-foreground">Product name</dt>
          <dd className="mt-0.5 text-sm font-semibold text-foreground">
            {productName.trim() || '—'}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-muted-foreground">Category</dt>
          <dd className="mt-0.5 text-sm font-semibold text-foreground">{categoryLabel || '—'}</dd>
        </div>
        {shortDescription ? (
          <div>
            <dt className="text-xs font-medium text-muted-foreground">Description</dt>
            <dd className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{shortDescription}</dd>
          </div>
        ) : null}
      </dl>
    </aside>
  );
}
