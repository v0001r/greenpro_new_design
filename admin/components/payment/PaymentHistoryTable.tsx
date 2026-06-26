"use client";

import * as React from "react";
import { FiEye } from "react-icons/fi";
import { portalTableNameTextClass } from "@/components/portal/portal-table";
import { DataTable, type DataTableColumn, type SortDirection } from "@/components/ui/DataTable";
import { formatPaymentCreatedOn } from "@/lib/formatDateDdMmYyyy";

export type PaymentStatus = "generated" | "approved" | "rejected" | "pending";

export type PaymentSortKey =
  | "index"
  | "urnNumber"
  | "vendor"
  | "forType"
  | "paymentReferenceNo"
  | "amount"
  | "status"
  | "createdOn"
  | null;

export type PaymentSortDir = "asc" | "desc";

export type PaymentRow = {
  id: string;
  urnNumber: string;
  vendor: string;
  forType: "certification" | "registration" | "renew";
  manufacturerId?: string;
  vendorEmail?: string;
  mode: string;
  paymentReferenceNo: string;
  amount: number;
  status: PaymentStatus;
  quoteAmount: number;
  quoteGstAmount: number;
  quoteTdsAmount: number;
  paymentTotal: number;
  createdOn: string;
};

type PaymentHistoryTableProps = {
  payments: PaymentRow[];
  sortKey: PaymentSortKey;
  sortDir: PaymentSortDir;
  onSortChange: (next: { key: PaymentSortKey; dir: PaymentSortDir }) => void;
  onView?: (payment: PaymentRow) => void;
  startIndex?: number;
};

function statusPill(status: PaymentStatus) {
  switch (status) {
    case "approved":
      return (
        <span
          className="inline-flex rounded-full px-2.5 py-1 text-xs font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
        >
          {status.toUpperCase()}
        </span>
      );
    case "generated":
      return (
        <span
          className="inline-flex rounded-full px-2.5 py-1 text-xs font-semibold bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300"
        >
          {status.toUpperCase()}
        </span>
      );
    case "rejected":
      return (
        <span
          className="inline-flex rounded-full px-2.5 py-1 text-xs font-semibold bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-300"
        >
          {status.toUpperCase()}
        </span>
      );
    case "pending":
    default:
      return (
        <span
          className="inline-flex rounded-full px-2.5 py-1 text-xs font-semibold bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300"
        >
          {status.toUpperCase()}
        </span>
      );
  }
}

export function PaymentHistoryTable({
  payments,
  sortKey,
  sortDir,
  onSortChange,
  onView,
  startIndex = 0,
}: PaymentHistoryTableProps) {
  type Row = PaymentRow & { _sno: number };

  const rows: Row[] = React.useMemo(
    () =>
      payments.map((p, idx) => ({
        ...p,
        _sno: startIndex + idx + 1,
      })),
    [payments, startIndex]
  );

  const sortColumn: keyof Row | null =
    sortKey === "index" ? "_sno" : sortKey === null ? null : (sortKey as keyof Row);

  const sortDirection: SortDirection = sortKey ? sortDir : null;

  const columns: DataTableColumn<Row>[] = [
    {
      header: "S.No",
      accessor: "_sno",
      widthClassName: "w-11",
      sortable: true,
      align: "center",
    },
    {
      header: "URN Number",
      accessor: "urnNumber",
      widthClassName: "w-[160px]",
      sortable: true,
      render: (val) => (
        <span className="block whitespace-normal break-words" title={String(val ?? "")}>
          {String(val ?? "")}
        </span>
      ),
    },
    {
      header: "Vendor",
      accessor: "vendor",
      widthClassName: "w-[220px]",
      sortable: true,
      render: (val) => (
        <span className={portalTableNameTextClass} title={String(val ?? "")}>
          {String(val ?? "")}
        </span>
      ),
    },
    {
      header: "For",
      accessor: "forType",
      widthClassName: "w-[160px]",
      sortable: true,
      align: "center",
      render: (val) => (
        <span className="block truncate capitalize" title={String(val ?? "")}>
          {String(val ?? "")}
        </span>
      ),
    },
    {
      header: "Reference No",
      accessor: "paymentReferenceNo",
      widthClassName: "w-[170px]",
      sortable: true,
      align: "center",
      render: (val) => (
        <span className="block truncate capitalize" title={String(val ?? "")}>
          {String(val ?? "")}
        </span>
      ),
    },
    {
      header: "Amount",
      accessor: "amount",
      widthClassName: "w-[140px]",
      sortable: true,
      align: "center",
      render: (val) => (
        <span className="block text-sm font-medium" title={String(val ?? "")}>
          ₹{Number(val ?? 0).toLocaleString("en-IN")}
        </span>
      ),
    },
    {
      header: "Status",
      accessor: "status",
      widthClassName: "w-[150px]",
      sortable: true,
      align: "center",
      render: (_val, row) => (
        <div className="flex items-center justify-center">{statusPill(row.status)}</div>
      ),
    },
    {
      header: "Created On",
      accessor: "createdOn",
      widthClassName: "w-[170px]",
      sortable: true,
      align: "center",
      render: (val) => (
        <div className="flex items-center justify-center">
          <span className="block truncate" title={String(val ?? "")}>
            {formatPaymentCreatedOn(String(val ?? ""))}
          </span>
        </div>
      ),
    },
  ];

  const actions =
    onView
      ? [
          {
            label: "View",
            onClick: (row: Row) => onView(row),
            icon: <FiEye className="h-3 w-3" />,
          },
        ]
      : [];

  return (
    <DataTable
      size="sm"
      containerClassName="rounded-xl"
      bodyCellClassName="text-sm"
      columns={columns}
      data={rows}
      getRowKey={(r) => r.id}
      sortColumn={sortColumn}
      sortDirection={sortDirection}
      onSortChange={({ column, direction }) => {
        if (!column || !direction) {
          onSortChange({ key: null, dir: "asc" });
          return;
        }

        const key: PaymentSortKey =
          column === "_sno" ? "index" : (column as Exclude<PaymentSortKey, null>);

        onSortChange({ key, dir: direction });
      }}
      actions={actions}
      actionsColumnClassName="w-24 min-w-24 max-w-24"
      emptyLabel="No payments found"
    />
  );
}

