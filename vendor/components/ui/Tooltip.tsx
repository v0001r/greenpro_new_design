'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/cn';

type TooltipProps = {
  content: string;
  side?: 'right' | 'left' | 'top' | 'bottom';
  children: React.ReactNode;
};

export function Tooltip({ content, side = 'bottom', children }: TooltipProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLSpanElement | null>(null);
  const [pos, setPos] = useState<{ top: number; left: number; transform: string }>({
    top: -9999,
    left: -9999,
    transform: 'translate(-50%, -100%)',
  });

  useEffect(() => {
    if (!open) return;

    const update = () => {
      const el = anchorRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();

      // Anchor points in viewport coords
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;

      if (side === 'top') setPos({ top: r.top, left: cx, transform: 'translate(-50%, calc(-100% - 8px))' });
      else if (side === 'bottom') setPos({ top: r.bottom, left: cx, transform: 'translate(-50%, 8px)' });
      else if (side === 'left') setPos({ top: cy, left: r.left, transform: 'translate(calc(-100% - 8px), -50%)' });
      else setPos({ top: cy, left: r.right, transform: 'translate(8px, -50%)' });
    };

    update();
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
    };
  }, [open, side]);

  return (
    <span
      className="relative inline-flex"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      <span ref={anchorRef} aria-describedby={id}>
        {children}
      </span>
      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <span
            id={id}
            role="tooltip"
            className={cn(
              'pointer-events-none fixed z-[9999] max-w-[min(14rem,calc(100vw-2rem))] whitespace-normal break-words rounded-md bg-gray-500 px-2.5 py-1.5 text-center text-xs text-white shadow-lg'
            )}
            style={{ top: pos.top, left: pos.left, transform: pos.transform }}
          >
            {content}
          </span>,
          document.body
        )}
    </span>
  );
}

