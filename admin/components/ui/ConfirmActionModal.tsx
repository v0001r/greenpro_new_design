"use client";

import * as React from "react";
import * as ReactDOM from "react-dom";
import { cn } from "@/lib/cn";
import {
  adminDangerButtonClassName,
  adminPrimaryButtonClassName,
  adminSecondaryButtonClassName,
} from "@/lib/adminBrandStyles";
import { useModalActionLock } from "@/hooks/useModalActionLock";

export type ConfirmActionModalConfirmVariant = "danger" | "primary";

export type ConfirmActionModalProps = {
  open: boolean;
  title: string;
  /** Full message; wrap the item name in `<span className="font-semibold">…</span>` where needed. */
  description: React.ReactNode;
  cancelLabel?: string;
  confirmLabel: string;
  /** `danger` = red (delete / set inactive). `primary` = app green (e.g. set active). */
  confirmVariant?: ConfirmActionModalConfirmVariant;
  onCancel: () => void | Promise<void>;
  onConfirm: () => void | Promise<void>;
  isLoading?: boolean;
  loadingConfirmLabel?: string;
  /** When false, backdrop clicks do not cancel (default true). */
  closeOnBackdropClick?: boolean;
  /** Accessible label for the dialog (defaults to title). */
  ariaLabel?: string;
  /** Merged onto the fixed overlay (e.g. higher z-index over portaled toolbars). */
  overlayClassName?: string;
};

export function ConfirmActionModal({
  open,
  title,
  description,
  cancelLabel = "Cancel",
  confirmLabel,
  confirmVariant = "danger",
  onCancel,
  onConfirm,
  isLoading = false,
  loadingConfirmLabel = "Please wait...",
  closeOnBackdropClick = true,
  ariaLabel,
  overlayClassName,
}: ConfirmActionModalProps) {
  const [mounted, setMounted] = React.useState(false);
  const { busy, runLocked } = useModalActionLock(open, isLoading);

  React.useEffect(() => setMounted(true), []);

  const handleCancel = React.useCallback(() => {
    void runLocked(onCancel);
  }, [onCancel, runLocked]);

  const handleConfirm = React.useCallback(() => {
    void runLocked(onConfirm);
  }, [onConfirm, runLocked]);

  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) handleCancel();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, busy, handleCancel]);

  if (!open || !mounted) return null;

  const confirmClass =
    confirmVariant === "danger" ? adminDangerButtonClassName : adminPrimaryButtonClassName;
  const cancelButtonClassName = cn(
    adminSecondaryButtonClassName,
    "disabled:cursor-not-allowed disabled:opacity-50 disabled:pointer-events-none disabled:hover:bg-[#E5E5EA] dark:disabled:hover:bg-gray-800",
  );
  const confirmButtonClassName = cn(
    confirmClass,
    "disabled:cursor-not-allowed disabled:opacity-50 disabled:pointer-events-none disabled:active:scale-100",
  );

  return ReactDOM.createPortal(
    <div
      className={cn(
        "fixed inset-0 z-[200] flex items-center justify-center bg-black/50 p-3",
        overlayClassName,
      )}
      role="presentation"
      data-admin-lock-exempt
      onClick={() => {
        if (!closeOnBackdropClick || busy) return;
        handleCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-action-modal-title"
        aria-describedby="confirm-action-modal-desc"
        aria-label={ariaLabel ?? title}
        className={cn(
          "w-full min-w-0 max-w-sm rounded-xl border border-gray-200 bg-white p-4 shadow-xl sm:p-5",
          "dark:border-gray-800 dark:bg-gray-900"
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <h2
          id="confirm-action-modal-title"
          className="text-lg font-bold tracking-tight text-gray-900 dark:text-gray-100"
        >
          {title}
        </h2>
        <div
          id="confirm-action-modal-desc"
          className="mt-2 break-words text-sm leading-relaxed text-gray-600 [overflow-wrap:anywhere] dark:text-gray-300"
        >
          {description}
        </div>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            className={cancelButtonClassName}
            onClick={handleCancel}
            disabled={busy}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={confirmButtonClassName}
            onClick={handleConfirm}
            disabled={busy}
          >
            {busy ? loadingConfirmLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
