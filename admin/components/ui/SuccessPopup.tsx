"use client";

import { useEffect } from "react";
import { FiCheck } from "react-icons/fi";

type SuccessPopupProps = {
  open: boolean;
  message: string;
  onClose: () => void;
  autoCloseMs?: number;
  title?: string;
  secondaryText?: string;
};

export function SuccessPopup({
  open,
  message,
  onClose,
  autoCloseMs = 2500,
  title = "Success",
  secondaryText,
}: SuccessPopupProps) {
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(onClose, autoCloseMs);
    return () => clearTimeout(t);
  }, [open, onClose, autoCloseMs]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-emerald-50/80 p-4 dark:bg-emerald-950/30"
      role="alert"
      aria-live="polite"
    >
      <div
        className="flex w-full max-w-sm flex-col items-center rounded-2xl border border-gray-200 bg-white px-8 py-10 shadow-xl dark:border-gray-700 dark:bg-gray-900"
        onClick={onClose}
      >
        <div className="mb-6 flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#28a745] shadow-[0_4px_14px_rgba(40,167,69,0.4)] dark:bg-[#28a745] dark:shadow-[0_4px_14px_rgba(40,167,69,0.3)]">
          <FiCheck size={32} className="text-white" />
        </div>
        <h3 className="mb-3 text-center text-lg font-bold text-gray-900 dark:text-gray-100">
          {title}
        </h3>
        <p className="max-w-[280px] text-center text-sm leading-relaxed text-gray-600 dark:text-gray-400">
          {message}
        </p>
        {secondaryText && (
          <p className="mt-2 max-w-[280px] text-center text-xs text-gray-500 dark:text-gray-500">
            {secondaryText}
          </p>
        )}
      </div>
    </div>
  );
}
