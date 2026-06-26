"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/cn";
import {
  adminDangerButtonClassName,
  adminPrimaryButtonClassName,
  adminSecondaryButtonClassName,
} from "@/lib/filterButtonStyles";

/** Matches admin `components/ui/ConfirmActionModal` (design only). */
export type ConfirmActionModalConfirmVariant = "danger" | "primary";

export type ConfirmActionModalProps = {
  open: boolean;
  title: string;
  description: React.ReactNode;
  cancelLabel?: string;
  confirmLabel: string;
  confirmVariant?: ConfirmActionModalConfirmVariant;
  onCancel: () => void;
  onConfirm: () => void;
  isLoading?: boolean;
  loadingConfirmLabel?: string;
  closeOnBackdropClick?: boolean;
  ariaLabel?: string;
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

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const handleCancel = React.useCallback(() => {
    if (isLoading) return;
    onCancel();
  }, [isLoading, onCancel]);

  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isLoading) handleCancel();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, isLoading, handleCancel]);

  React.useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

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

  return createPortal(
    <div
      className={cn(
        "fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-3",
        overlayClassName,
      )}
      role="presentation"
      onClick={() => {
        if (!closeOnBackdropClick || isLoading) return;
        handleCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="vendor-confirm-action-modal-title"
        aria-describedby="vendor-confirm-action-modal-desc"
        aria-label={ariaLabel ?? title}
        className={cn(
          "w-full min-w-0 max-w-sm rounded-xl border border-gray-200 bg-white p-4 text-gray-900 shadow-xl sm:p-5",
          /* Match admin ConfirmActionModal: always light card (ignore OS dark mode). */
          "dark:border-gray-200 dark:bg-white dark:text-gray-900",
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <h2
          id="vendor-confirm-action-modal-title"
          className="text-lg font-bold tracking-tight text-gray-900 dark:text-gray-900"
        >
          {title}
        </h2>
        <div
          id="vendor-confirm-action-modal-desc"
          className="mt-2 break-words text-sm leading-relaxed text-gray-600 [overflow-wrap:anywhere] dark:text-gray-600"
        >
          {description}
        </div>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={handleCancel}
            disabled={isLoading}
            className={cancelButtonClassName}
          >
            {cancelLabel}
          </button>
          <button type="button" className={confirmButtonClassName} onClick={onConfirm} disabled={isLoading}>
            {isLoading ? loadingConfirmLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
