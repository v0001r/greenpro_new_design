"use client";

import * as React from "react";
import { FiX } from "react-icons/fi";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/Button";
import { useDashboardScrollLock } from "@/hooks/useDashboardScrollLock";
import { formatPaymentCreatedOn } from "@/lib/formatDateDdMmYyyy";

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

const labelClassName =
  "block text-sm font-medium text-gray-700 dark:text-gray-300";
const valueClassName =
  "h-10 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-800/50 dark:text-gray-100 min-h-10 flex items-center";

export function PaymentHistoryViewDrawer({
  open,
  payment,
  onClose,
}: PaymentHistoryViewDrawerProps) {
  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  useDashboardScrollLock(open);

  const formatCurrency = (value: number) =>
    `₹${value.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  return (
    <div
      className={cn(
        "fixed inset-0 z-50",
        open ? "pointer-events-auto" : "pointer-events-none"
      )}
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
          "absolute right-0 top-0 flex h-[100dvh] min-h-0 w-full flex-col border-l border-gray-200 bg-white shadow-xl transition-transform duration-300 ease-in-out dark:border-gray-800 dark:bg-gray-900 sm:w-[480px]",
          open ? "translate-x-0" : "translate-x-full"
        )}
        role="dialog"
        aria-modal="true"
        aria-label="View Payment History"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
            Payment Details
          </h2>
          <Button variant="icon" aria-label="Close" onClick={onClose}>
            <FiX size={18} />
          </Button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 pt-0">
          <div className="space-y-4">
            <div className="space-y-1">
              <label className={labelClassName}>URN No.</label>
              <div className={valueClassName}>
                {payment?.urnNumber ?? "URN-20260123174332"}
              </div>
            </div>

            <div className="space-y-1">
              <label className={labelClassName}>Vendor</label>
              <div className={valueClassName}>
                {payment?.vendor ?? "naveen kumar"}
              </div>
            </div>

            <div className="space-y-1">
              <label className={labelClassName}>Payment For</label>
              <div className={valueClassName}>
                {payment?.forType?.toUpperCase() ?? "CERTIFICATION"}
              </div>
            </div>

            <div className="space-y-1">
              <label className={labelClassName}>Payment Reference No</label>
              <div className={valueClassName}>
                {payment?.paymentReferenceNo ?? "—"}
              </div>
            </div>

            <div className="space-y-1">
              <label className={labelClassName}>Status</label>
              <div className={valueClassName}>
                {payment?.status
                  ? payment.status.charAt(0).toUpperCase() +
                    payment.status.slice(1)
                  : "Generated"}
              </div>
            </div>

            <div className="space-y-1">
              <label className={labelClassName}>Quote Amount</label>
              <div className={valueClassName}>
                {formatCurrency(payment?.quoteAmount ?? 100)}
              </div>
            </div>

            <div className="space-y-1">
              <label className={labelClassName}>Quote GST amount</label>
              <div className={valueClassName}>
                {formatCurrency(payment?.quoteGstAmount ?? 18)}
              </div>
            </div>

            <div className="space-y-1">
              <label className={labelClassName}>Quote TDS amount</label>
              <div className={valueClassName}>
                {formatCurrency(payment?.quoteTdsAmount ?? 10)}
              </div>
            </div>

            <div className="space-y-1">
              <label className={labelClassName}>Payment Total</label>
              <div className={valueClassName}>
                {formatCurrency(payment?.paymentTotal ?? 108)}
              </div>
            </div>

            <div className="space-y-1">
              <label className={labelClassName}>Created On</label>
              <div className={valueClassName}>
                {formatPaymentCreatedOn(payment?.createdOn)}
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-gray-100 px-4 py-3 dark:border-gray-800">
          <div className="flex justify-end">
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      </aside>
    </div>
  );
}

