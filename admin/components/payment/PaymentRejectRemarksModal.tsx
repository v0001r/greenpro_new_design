"use client";

import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { useModalActionLock } from "@/hooks/useModalActionLock";

export type PaymentRejectRemarksModalProps = {
  open: boolean;
  draft: string;
  error: string | null;
  isLoading?: boolean;
  onDraftChange: (value: string) => void;
  onCancel: () => void | Promise<void>;
  onConfirm: () => void | Promise<void>;
  title?: string;
  description?: string;
};

/** Matches uncertified URN Payment tab reject-payment remarks dialog. */
export function PaymentRejectRemarksModal({
  open,
  draft,
  error,
  isLoading = false,
  onDraftChange,
  onCancel,
  onConfirm,
  title = "Reject payment",
  description = "Provide a reason for the vendor. Remarks are required.",
}: PaymentRejectRemarksModalProps) {
  const { busy, runLocked } = useModalActionLock(open, isLoading);

  if (!open) return null;

  const handleCancel = () => {
    void runLocked(onCancel);
  };

  const handleConfirm = () => {
    void runLocked(onConfirm);
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-3"
      role="presentation"
      onClick={() => {
        if (busy) return;
        handleCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="payment-reject-remarks-title"
        aria-describedby="payment-reject-remarks-desc"
        className="w-full max-w-sm rounded-xl border border-gray-200 bg-white p-4 shadow-xl sm:p-5 dark:border-gray-800 dark:bg-gray-900"
        onClick={(e) => e.stopPropagation()}
      >
        <h2
          id="payment-reject-remarks-title"
          className="text-lg font-bold tracking-tight text-gray-900 dark:text-gray-100"
        >
          {title}
        </h2>
        <p
          id="payment-reject-remarks-desc"
          className="mt-2 text-sm leading-relaxed text-gray-600 dark:text-gray-300"
        >
          {description}
        </p>
        <textarea
          value={draft}
          onChange={(e) => onDraftChange(e.target.value)}
          maxLength={500}
          rows={4}
          placeholder="Enter rejection remarks"
          disabled={busy}
          className={cn(
            "mt-4 w-full resize-y rounded-lg border bg-white px-3 py-2 text-sm outline-none transition-colors dark:bg-gray-950",
            error
              ? "border-red-300 focus:border-red-400 focus:ring-1 focus:ring-red-200 dark:border-red-800"
              : "border-gray-200 focus:border-[#28a745] focus:ring-1 focus:ring-[#28a745] dark:border-gray-700 dark:focus:border-emerald-500 dark:focus:ring-emerald-500"
          )}
        />
        {error ? (
          <p className="mt-1.5 text-sm font-medium text-red-600 dark:text-red-400">{error}</p>
        ) : null}
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleCancel}
            disabled={busy}
            className="rounded-lg border-gray-300 px-3.5 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50 disabled:pointer-events-none dark:border-gray-600"
          >
            Cancel
          </Button>
          <button
            type="button"
            className="rounded-lg border-0 bg-red-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-red-600 dark:hover:bg-red-700"
            disabled={busy}
            onClick={handleConfirm}
          >
            {busy ? "Please wait..." : "Reject"}
          </button>
        </div>
      </div>
    </div>
  );
}
