"use client";

import { useMemo, useState } from "react";
import { PortalRowActions } from "@/components/portal/portal-actions";
import { StatusPill } from "@/components/portal-shell";
import { cn } from "@/lib/cn";
import { ds } from "@/lib/design-system/tokens";
import { motion } from "@/lib/motion";
import {
  formatPaymentCreatedOn,
  mapPaymentStatusToBadge,
  paymentModeLabel,
  paymentStatusLabel,
  paymentTypeLabel,
} from "@/lib/paymentsList";
import type { Payment } from "@/services/payment.service";
import {
  PaymentHistoryViewDrawer,
  type PaymentHistoryView,
} from "@/components/payment-history/PaymentHistoryViewDrawer";

const PAYMENT_TABLE_HEADERS = [
  { key: "index", label: "#", align: "left" as const },
  { key: "transactionId", label: "Transaction Id", align: "left" as const },
  { key: "paymentFor", label: "Payment For", align: "left" as const },
  { key: "amount", label: "Amount", align: "left" as const },
  { key: "date", label: "Date", align: "left" as const },
  { key: "method", label: "Method", align: "left" as const },
  { key: "status", label: "Status", align: "left" as const },
  { key: "actions", label: "Actions", align: "center" as const },
];

function formatCurrencyINR(value: number) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "—";
  return `₹${n.toLocaleString("en-IN")}`;
}

function paymentStatusTone(
  status: number
): "success" | "pending" | "destructive" | "neutral" {
  switch (status) {
    case 2:
      return "success";
    case 0:
      return "destructive";
    case 3:
      return "neutral";
    case 1:
    default:
      return "pending";
  }
}

function toPaymentHistoryView(payment: Payment): PaymentHistoryView {
  const amount = Number(payment.quoteTotal ?? payment.quoteAmount ?? 0);
  return {
    id: payment._id,
    urnNumber: payment.urnNo || "—",
    vendor: paymentTypeLabel(payment.paymentType),
    forType: paymentTypeLabel(payment.paymentType),
    mode: paymentModeLabel(payment.paymentMode),
    paymentReferenceNo: payment.paymentReferenceNo,
    status: paymentStatusLabel(payment.paymentStatus ?? 0),
    amount,
    quoteAmount: Number(payment.quoteAmount ?? 0),
    quoteGstAmount: Number(payment.quoteGstAmount ?? 0),
    quoteTdsAmount: Number(payment.quoteTdsAmount ?? 0),
    paymentTotal: amount,
    createdOn: formatPaymentCreatedOn(payment.createdDate || payment.createdAt),
  };
}

export function VendorPaymentsTable({
  payments,
  startIndex = 0,
}: {
  payments: Payment[];
  startIndex?: number;
}) {
  const [detail, setDetail] = useState<PaymentHistoryView | null>(null);
  const rows = useMemo(() => payments, [payments]);

  return (
    <>
      <div className={ds.table.scroll}>
        <table className={ds.table.table} style={{ minWidth: "900px" }}>
          <thead>
            <tr className={ds.table.headerRow}>
              {PAYMENT_TABLE_HEADERS.map((h) => (
                <th
                  key={h.key}
                  className={cn(
                    h.align === "center" ? ds.table.headCenter : ds.table.head,
                    h.key === "index" && "w-14"
                  )}
                >
                  {h.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={8} className={ds.table.empty}>
                  No payments found.
                </td>
              </tr>
            ) : (
              rows.map((p, index) => {
                const badge = mapPaymentStatusToBadge(p.paymentStatus ?? 0);
                const transactionId = p.paymentReferenceNo?.trim() || p.urnNo || "—";
                const amount = Number(p.quoteTotal ?? p.quoteAmount ?? 0);

                return (
                  <tr key={p._id} className={motion.tableRow}>
                    <td
                      className={cn(
                        ds.table.cell,
                        "w-14 tabular-nums text-muted-foreground"
                      )}
                    >
                      {String(startIndex + index + 1).padStart(2, "0")}
                    </td>
                    <td className={cn(ds.table.cell, "font-mono font-medium")}>
                      {transactionId}
                    </td>
                    <td className={cn(ds.table.cell, "max-w-md font-medium")}>
                      <span
                        className="block whitespace-normal break-words leading-snug"
                        title={paymentTypeLabel(p.paymentType)}
                      >
                        {paymentTypeLabel(p.paymentType)}
                      </span>
                    </td>
                    <td className={cn(ds.table.cellRight, "font-semibold")}>
                      {formatCurrencyINR(amount)}
                    </td>
                    <td className={cn(ds.table.cellMuted, "whitespace-nowrap")}>
                      {formatPaymentCreatedOn(p.createdDate || p.createdAt)}
                    </td>
                    <td className={ds.table.cellMuted}>
                      {paymentModeLabel(p.paymentMode)}
                    </td>
                    <td className={cn(ds.table.cell, "w-[1%] whitespace-nowrap")}>
                      <StatusPill tone={paymentStatusTone(p.paymentStatus ?? 0)}>
                        {badge.label}
                      </StatusPill>
                    </td>
                    <td className={cn(ds.table.cell, "w-[1%] whitespace-nowrap text-center")}>
                      <PortalRowActions
                        showEdit={false}
                        showDelete={false}
                        onView={() => setDetail(toPaymentHistoryView(p))}
                      />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <PaymentHistoryViewDrawer
        open={!!detail}
        payment={detail}
        onClose={() => setDetail(null)}
      />
    </>
  );
}
