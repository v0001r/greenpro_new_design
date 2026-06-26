"use client";

import { useEffect } from "react";
import { FiX } from "react-icons/fi";
import { cn } from "@/lib/cn";

export type PaymentHistoryView = {
  id: string;
  urnNumber: string;
  vendor: string;
  forType: string;
  mode: string;
  paymentReferenceNo?: string;
  status: string;
  amount: number;
  quoteAmount: number;
  quoteGstAmount: number;
  quoteTdsAmount: number;
  paymentTotal: number;
  createdOn: string;
};

type PaymentHistoryViewDrawerProps = {
  open: boolean;
  payment: PaymentHistoryView | null;
  onClose: () => void;
};

const labelClassName = "block text-sm font-medium text-gray-700";
const valueClassName =
  "h-10 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 min-h-10 flex items-center";

export function PaymentHistoryViewDrawer({
  open,
  payment,
  onClose,
}: PaymentHistoryViewDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const formatCurrency = (value: number) =>
    `₹${value.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  return (
    <div
      className={cn("fixed inset-0 z-50", open ? "pointer-events-auto" : "pointer-events-none")}
      aria-hidden={!open}
    >
      <div
        className={cn(
          "absolute inset-0 bg-black/50 transition-opacity duration-300",
          open ? "opacity-100" : "opacity-0"
        )}
        onClick={onClose}
      />

      <aside
        className={cn(
          "absolute right-0 top-0 flex h-[100dvh] min-h-0 w-full flex-col border-l border-gray-200 bg-white shadow-xl transition-transform duration-300 ease-in-out sm:w-[480px]",
          open ? "translate-x-0" : "translate-x-full"
        )}
        role="dialog"
        aria-modal="true"
        aria-label="View Payment History"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3">
          <h2 className="text-lg font-semibold text-gray-800">Payment Details</h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700"
          >
            <FiX size={18} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 pt-0">
          <div className="space-y-4">
            <div className="space-y-1">
              <label className={labelClassName}>URN No.</label>
              <div className={valueClassName}>{payment?.urnNumber ?? "—"}</div>
            </div>

            <div className="space-y-1">
              <label className={labelClassName}>Vendor</label>
              <div className={valueClassName}>{payment?.vendor ?? "—"}</div>
            </div>

            <div className="space-y-1">
              <label className={labelClassName}>Payment For</label>
              <div className={valueClassName}>{payment?.forType?.toUpperCase() ?? "—"}</div>
            </div>

            <div className="space-y-1">
              <label className={labelClassName}>Payment Reference No</label>
              <div className={valueClassName}>{payment?.paymentReferenceNo ?? "—"}</div>
            </div>

            <div className="space-y-1">
              <label className={labelClassName}>Status</label>
              <div className={valueClassName}>{payment?.status ?? "—"}</div>
            </div>

            <div className="space-y-1">
              <label className={labelClassName}>Quote Amount</label>
              <div className={valueClassName}>{formatCurrency(payment?.quoteAmount ?? 0)}</div>
            </div>

            <div className="space-y-1">
              <label className={labelClassName}>Quote GST amount</label>
              <div className={valueClassName}>{formatCurrency(payment?.quoteGstAmount ?? 0)}</div>
            </div>

            <div className="space-y-1">
              <label className={labelClassName}>Quote TDS amount</label>
              <div className={valueClassName}>{formatCurrency(payment?.quoteTdsAmount ?? 0)}</div>
            </div>

            <div className="space-y-1">
              <label className={labelClassName}>Payment Total</label>
              <div className={valueClassName}>{formatCurrency(payment?.paymentTotal ?? 0)}</div>
            </div>

            <div className="space-y-1">
              <label className={labelClassName}>Created On</label>
              <div className={valueClassName}>{payment?.createdOn ?? "—"}</div>
            </div>
          </div>
        </div>

        <div className="border-t border-gray-100 px-4 py-3">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-10 items-center justify-center rounded-lg border border-gray-300 bg-white px-6 text-sm font-medium text-gray-800 transition-colors hover:bg-gray-50"
            >
              Close
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
