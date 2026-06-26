'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { Button } from './Button';

type Props = {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  /** Renders below the scroll area, pinned to the bottom of the drawer (e.g. form actions). */
  footer?: React.ReactNode;
  /**
   * Desktop width preset. Use this instead of dynamic class strings so Tailwind
   * always includes the needed responsive width utilities.
   */
  desktopWidthPx?: 360 | 560 | 720;
  /** Desktop width class override (prefer desktopWidthPx). */
  desktopWidthClassName?: string;
};

export default function RightDrawer({
  open,
  title,
  onClose,
  children,
  footer,
  desktopWidthPx,
  desktopWidthClassName,
}: Props) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const widthClassName =
    desktopWidthPx === 360
      ? 'sm:w-[360px]'
      : desktopWidthPx === 560
        ? 'sm:w-[560px]'
        : desktopWidthPx === 720
          ? 'sm:w-[720px]'
          : desktopWidthClassName ?? 'sm:w-[720px]';

  useEffect(() => {
    if (!open) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);

    const html = document.documentElement;
    const body = document.body;
    const mainEl = document.getElementById('vendor-main-scroll');

    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;
    const prevMainOverflow = mainEl?.style.overflow ?? '';

    // Lock background scroll (MainLayout scrolls on #vendor-main-scroll, not body)
    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    if (mainEl) mainEl.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', onKey);
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
      if (mainEl) mainEl.style.overflow = prevMainOverflow;
    };
  }, [open, onClose]);

  const drawer = (
    <div
      className={`fixed inset-0 z-[100] ${open ? 'pointer-events-auto' : 'pointer-events-none'}`}
      aria-hidden={!open}
    >
      <div
        className={`absolute inset-0 bg-black/50 transition-opacity duration-300 ${open ? 'opacity-100' : 'opacity-0'}`}
        onClick={onClose}
      />

      <aside
        className={`absolute right-0 top-0 flex min-h-0 h-[100dvh] w-full flex-col border-l border-gray-200 bg-white shadow-xl transition-transform duration-300 ease-in-out ${widthClassName} ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
          <h2 className="text-lg font-semibold text-gray-800">{title}</h2>
          <Button variant="icon" aria-label="Close" onClick={onClose}>
            <X size={18} />
          </Button>
        </div>

        {footer != null ? (
          <>
            <div className="min-h-0 flex-1 overflow-y-auto p-4">{children}</div>
            <div className="shrink-0 border-t border-gray-200 bg-white p-4 pb-[calc(2rem+env(safe-area-inset-bottom))]">
              {footer}
            </div>
          </>
        ) : (
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 space-y-4">{children}</div>
        )}
      </aside>
    </div>
  );

  if (!mounted || typeof document === 'undefined') {
    return null;
  }

  return createPortal(drawer, document.body);
}

