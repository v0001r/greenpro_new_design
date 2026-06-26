"use client";

import { useCallback } from "react";
import { useModalActionLock } from "@/hooks/useModalActionLock";

type ConfirmPopupProps = {
  open: boolean;
  message: string;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void | Promise<void>;
  confirmLabel?: string;
  cancelLabel?: string;
  /** When true, confirm/cancel stay disabled (e.g. while parent async state is active). */
  pending?: boolean;
};

export function ConfirmPopup({
  open,
  message,
  onConfirm,
  onCancel,
  confirmLabel = "Yes",
  cancelLabel = "No",
  pending = false,
}: ConfirmPopupProps) {
  const { busy, runLocked } = useModalActionLock(open, pending);

  const handleCancel = useCallback(() => {
    void runLocked(onCancel);
  }, [onCancel, runLocked]);

  const handleConfirm = useCallback(() => {
    void runLocked(onConfirm);
  }, [onConfirm, runLocked]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-title"
      onClick={() => {
        if (busy) return;
        handleCancel();
      }}
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-gray-200 bg-white px-5 py-6 shadow-xl dark:border-gray-700 dark:bg-gray-900"
        onClick={(e) => e.stopPropagation()}
      >
        <p
          id="confirm-title"
          className="whitespace-pre-line break-words text-sm leading-relaxed text-gray-800 [overflow-wrap:anywhere] dark:text-gray-200"
        >
          {message}
        </p>
        <div className="mt-5 flex justify-end gap-3">
          <button
            type="button"
            onClick={handleCancel}
            disabled={busy}
            className="rounded-md border border-gray-300 bg-white px-5 py-2.5 text-sm font-medium text-[#32363b] transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 disabled:pointer-events-none dark:border-gray-400 dark:bg-white dark:text-[#32363b] dark:hover:bg-gray-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={busy}
            className="rounded-md bg-red-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-red-600 dark:hover:bg-red-700"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
