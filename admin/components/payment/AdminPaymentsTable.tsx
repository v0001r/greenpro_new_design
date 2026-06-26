"use client";

import { useMemo, useState } from "react";
import { PortalActionCell, PortalRowActions } from "@/components/portal/portal-actions";
import { PortalTableEmptyRow } from "@/components/portal/portal-table-empty";
import {
  PortalTableCell,
  PortalTableHead,
  PortalTableTh,
  PortalTableWrap,
  portalTableNameTextClass,
} from "@/components/portal/portal-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { cn } from "@/lib/cn";
import { formatPaymentCreatedOn } from "@/lib/formatDateDdMmYyyy";
import type {
  PaymentRow,
  PaymentSortDir,
  PaymentSortKey,
} from "@/components/payment/PaymentHistoryTable";
import {
  PaymentHistoryViewDrawer,
  type PaymentHistoryView,
} from "@/components/payment/PaymentHistoryViewDrawer";

const PAYMENT_TABLE_HEADERS = [
  { key: "index", label: "#", align: "left" as const },
  { key: "transactionId", label: "Transaction Id", align: "left" as const },
  { key: "manufacturer", label: "Manufacturer", align: "left" as const },
  { key: "amount", label: "Amount", align: "left" as const },
  { key: "date", label: "Date", align: "left" as const },
  { key: "method", label: "Method", align: "left" as const },
  { key: "status", label: "Status", align: "left" as const },
  { key: "actions", label: "Actions", align: "center" as const },
];

function formatCurrencyINR(value: number) {
  const n = Number(value);
  if (!Number.isFinite(n)) return String(value ?? "");
  return `₹${n.toLocaleString("en-IN")}`;
}

function mapStatusToBadge(status: string): {
  label: "Paid" | "Pending" | "Over Due" | "Rejected";
  variant: "success" | "warning" | "destructive" | "default";
} {
  const lower = String(status ?? "").trim().toLowerCase();
  if (lower === "approved" || lower === "paid" || lower === "success" || lower === "2") {
    return { label: "Paid", variant: "success" };
  }
  if (lower === "generated" || lower === "created" || lower === "over_due" || lower === "overdue" || lower === "0") {
    return { label: "Over Due", variant: "destructive" };
  }
  if (lower === "rejected" || lower === "3") {
    return { label: "Rejected", variant: "default" };
  }
  return { label: "Pending", variant: "warning" };
}

export function AdminPaymentsTable({
  payments,
  startIndex = 0,
  sortKey: _sortKey,
  sortDir: _sortDir,
  onSortChange: _onSortChange,
}: {
  payments: PaymentRow[];
  startIndex?: number;
  sortKey: PaymentSortKey;
  sortDir: PaymentSortDir;
  onSortChange: (next: { key: PaymentSortKey; dir: PaymentSortDir }) => void;
}) {
  const [detail, setDetail] = useState<PaymentHistoryView | null>(null);
  const rows = useMemo(() => payments, [payments]);

  return (
    <>
      <PortalTableWrap minWidth="900px">
        <PortalTableHead>
          {PAYMENT_TABLE_HEADERS.map((h) => (
            <PortalTableTh
              key={h.key}
              align={h.align}
              className={cn(h.key === "index" && "w-14")}
            >
              {h.label}
            </PortalTableTh>
          ))}
        </PortalTableHead>
        <tbody>
          {rows.length === 0 ? (
            <PortalTableEmptyRow colSpan={8} message="No payments found." />
          ) : (
            rows.map((p, index) => {
              const badge = mapStatusToBadge(p.status);
              const transactionId = p.paymentReferenceNo?.trim() || p.urnNumber || "—";

              return (
                <tr
                  key={p.id}
                  className="category-table-row group isolate border-b border-black/[0.04] last:border-0 dark:border-gray-800"
                >
                  <PortalTableCell className="text-[13px] font-semibold tabular-nums text-[#1C1C1E] dark:text-gray-100">
                    {String(startIndex + index + 1).padStart(2, "0")}
                  </PortalTableCell>
                  <PortalTableCell className="font-mono text-sm font-medium text-[#111827] dark:text-gray-100">
                    {transactionId}
                  </PortalTableCell>
                  <PortalTableCell className="min-w-[140px] max-w-md text-sm font-semibold text-[#111827] dark:text-gray-100">
                    <span className={portalTableNameTextClass}>{p.vendor || "—"}</span>
                  </PortalTableCell>
                  <PortalTableCell className="text-sm font-semibold text-[#111827] dark:text-gray-100">
                    {formatCurrencyINR(p.amount)}
                  </PortalTableCell>
                  <PortalTableCell className="whitespace-nowrap text-sm text-[#6B7280] dark:text-gray-400">
                    {formatPaymentCreatedOn(p.createdOn)}
                  </PortalTableCell>
                  <PortalTableCell className="text-sm text-[#6B7280] dark:text-gray-400">
                    {p.mode || "—"}
                  </PortalTableCell>
                  <PortalTableCell align="left" className="w-[1%] whitespace-nowrap">
                    <StatusBadge variant={badge.variant}>{badge.label}</StatusBadge>
                  </PortalTableCell>
                  <PortalActionCell>
                    <PortalRowActions
                      showEdit={false}
                      showDelete={false}
                      onView={() =>
                        setDetail({
                          id: p.id,
                          urnNumber: p.urnNumber,
                          vendor: p.vendor,
                          forType: p.forType,
                          mode: p.mode,
                          paymentReferenceNo: p.paymentReferenceNo,
                          status: p.status,
                          amount: p.amount,
                          quoteAmount: p.quoteAmount,
                          quoteGstAmount: p.quoteGstAmount,
                          quoteTdsAmount: p.quoteTdsAmount,
                          paymentTotal: p.paymentTotal,
                          createdOn: formatPaymentCreatedOn(p.createdOn),
                        })
                      }
                    />
                  </PortalActionCell>
                </tr>
              );
            })
          )}
        </tbody>
      </PortalTableWrap>

      <PaymentHistoryViewDrawer
        open={!!detail}
        payment={detail}
        onClose={() => setDetail(null)}
      />
    </>
  );
}
