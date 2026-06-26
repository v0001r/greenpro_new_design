'use client';

import { Tooltip } from '@/components/ui/Tooltip';
import { cn } from '@/lib/cn';

type ProductNameDisplayProps = {
  name: string;
  className?: string;
  as?: 'span' | 'div';
};

/** Long product names: wrap in layout and show full text on hover. */
export function ProductNameDisplay({ name, className, as = 'span' }: ProductNameDisplayProps) {
  const text = String(name ?? '').trim() || '—';
  const Tag = as;
  const content = (
    <Tag
      className={cn(
        'block min-w-0 whitespace-normal break-words [overflow-wrap:anywhere]',
        className
      )}
    >
      {text}
    </Tag>
  );
  if (text === '—') return content;
  return (
    <Tooltip content={text} side="bottom">
      {content}
    </Tooltip>
  );
}
