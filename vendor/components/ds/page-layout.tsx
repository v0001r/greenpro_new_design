import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { ds } from '@/lib/design-system/tokens';

export function PageLayout({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn(ds.pageShell, className)}>{children}</div>;
}
