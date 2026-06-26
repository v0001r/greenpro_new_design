"use client";

import * as React from "react";
import * as ReactDOM from "react-dom";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { useModalActionLock } from "@/hooks/useModalActionLock";
import type { RejectedRestoreTarget } from "@/lib/products/rejectedRestore.service";
import { restoreTargetLabel } from "@/lib/products/rejectedRestore.service";

export type RejectedRestoreModalProps = {
  open: boolean;
  title: string;
  description: React.ReactNode;
  allowedTargets: RejectedRestoreTarget[];
  selectedTarget: RejectedRestoreTarget | null;
  onSelectTarget: (target: RejectedRestoreTarget) => void;
  gateNote?: string;
  confirmLabel: string;
  onCancel: () => void | Promise<void>;
  onConfirm: () => void | Promise<void>;
  isLoading?: boolean;
};

export function RejectedRestoreModal({
  open,
  title,
  description,
  allowedTargets,
  selectedTarget,
  onSelectTarget,
  gateNote,
  confirmLabel,
  onCancel,
  onConfirm,
  isLoading = false,
}: RejectedRestoreModalProps) {
  const { busy, runLocked } = useModalActionLock(open, isLoading);

  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) void runLocked(onCancel);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, busy, onCancel, runLocked]);

  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);

  const confirmDisabled = busy || !selectedTarget;

  if (!open || !mounted) return null;

  const handleCancel = () => {
    void runLocked(onCancel);
  };

  const handleConfirm = () => {
    void runLocked(onConfirm);
  };

  return ReactDOM.createPortal(
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 p-3"
      role="presentation"
      onClick={() => {
        if (busy) return;
        handleCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="rejected-restore-modal-title"
        className={cn(
          "w-full max-w-md rounded-xl border border-gray-200 bg-white p-4 shadow-xl sm:p-5",
          "dark:border-gray-800 dark:bg-gray-900"
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <h2
          id="rejected-restore-modal-title"
          className="text-lg font-bold tracking-tight text-gray-900 dark:text-gray-100"
        >
          {title}
        </h2>
        <div className="mt-2 text-sm leading-relaxed text-gray-600 dark:text-gray-300">{description}</div>

        {gateNote ? (
          <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-100">
            {gateNote}
          </p>
        ) : null}

        <fieldset className="mt-4 space-y-2">
          <legend className="sr-only">Restore destination</legend>
          {allowedTargets.includes("uncertified") ? (
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm dark:border-gray-700">
              <input
                type="radio"
                name="rejected-restore-target"
                checked={selectedTarget === "uncertified"}
                disabled={busy}
                onChange={() => onSelectTarget("uncertified")}
              />
              <span>Un-certified Products (Pending)</span>
            </label>
          ) : null}
          {allowedTargets.includes("certified") ? (
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm dark:border-gray-700">
              <input
                type="radio"
                name="rejected-restore-target"
                checked={selectedTarget === "certified"}
                disabled={busy}
                onChange={() => onSelectTarget("certified")}
              />
              <span>Certified Products</span>
            </label>
          ) : null}
        </fieldset>

        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleCancel}
            disabled={busy}
            className="rounded-lg border-gray-300 px-3.5 py-2 text-sm font-semibold dark:border-gray-600"
          >
            Cancel
          </Button>
          <button
            type="button"
            className="rounded-lg border-0 bg-[#28a745] px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#218838] focus:outline-none focus:ring-2 focus:ring-[#28a745] focus:ring-offset-2 disabled:opacity-60 dark:bg-[#28a745] dark:hover:bg-[#218838]"
            onClick={handleConfirm}
            disabled={confirmDisabled}
          >
            {busy
              ? "Please wait..."
              : selectedTarget
                ? `Move to ${restoreTargetLabel(selectedTarget)}`
                : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
