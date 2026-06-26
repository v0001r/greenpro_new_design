"use client";

import * as React from "react";
import { FiEdit2, FiEye, FiTrash2 } from "react-icons/fi";
import { DataTable, type DataTableColumn, type SortDirection } from "@/components/ui/DataTable";

function formatYmdToDmy(value: string) {
  const v = (value ?? "").trim();
  if (/^\d{2}-\d{2}-\d{4}$/.test(v)) return v;
  const m = v.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return v;
  return `${m[3]}-${m[2]}-${m[1]}`;
}

export type UncertifiedProductStatus = "pending" | "submitted";

export type UncertifiedProductSortKey =
  | "index"
  | "eoiNo"
  | "urnNo"
  | "manufacturerName"
  | "phone"
  | "email"
  | "location"
  | "state"
  | "city"
  | "name"
  | "addedOn"
  | "category"
  | "status"
  | null;
export type UncertifiedProductSortDir = "asc" | "desc";

export type UncertifiedProductRow = {
  id: string;
  eoiNo: string;
  urnNo: string;
  manufacturerName: string;
  phone: string;
  email: string;
  location: string;
  state: string;
  city: string;
  name: string;
  addedOn: string;
  category: string;
  status: UncertifiedProductStatus;
  /** For filtering */
  validTillYears?: string;
  /** From API / view drawer */
  manufacturingUnits?: string;
  productDetails?: string;
  vendorName?: string;
  appliedEois?: string;
  gstNo?: string;
  vendorStatus?: string;
  company?: string;
  designation?: string;
};

type UncertifiedProductsTableProps = {
  products: UncertifiedProductRow[];
  sortKey: UncertifiedProductSortKey;
  sortDir: UncertifiedProductSortDir;
  onSortChange: (next: { key: UncertifiedProductSortKey; dir: UncertifiedProductSortDir }) => void;
  onView?: (product: UncertifiedProductRow) => void;
  onEdit?: (product: UncertifiedProductRow) => void;
  onDelete?: (product: UncertifiedProductRow) => void;
  startIndex?: number;
};

export function UncertifiedProductsTable({
  products,
  sortKey,
  sortDir,
  onSortChange,
  onView,
  onEdit,
  onDelete,
  startIndex = 0,
}: UncertifiedProductsTableProps) {
  type Row = UncertifiedProductRow & { _sno: number };

  const rows: Row[] = products.map((p, idx) => ({
    ...p,
    _sno: startIndex + idx + 1,
  }));

  const sortColumn: keyof Row | null =
    sortKey === "index"
      ? "_sno"
      : sortKey === "eoiNo"
        ? "eoiNo"
        : sortKey === "urnNo"
          ? "urnNo"
          : sortKey === "manufacturerName"
            ? "manufacturerName"
            : sortKey === "phone"
              ? "phone"
              : sortKey === "email"
                ? "email"
                : sortKey === "location"
                  ? "location"
                  : sortKey === "state"
                    ? "state"
                    : sortKey === "city"
                      ? "city"
                      : sortKey === "name"
                        ? "name"
                        : sortKey === "addedOn"
                          ? "addedOn"
                          : sortKey === "category"
                            ? "category"
                            : sortKey === "status"
                              ? "status"
                              : null;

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
      header: "EOI No.",
      accessor: "eoiNo",
      widthClassName: "w-[140px]",
      sortable: true,
      render: (val) => (
        <span
          className="block whitespace-normal break-words text-left"
          title={String(val ?? "")}
        >
          {String(val ?? "")}
        </span>
      ),
    },
    {
      header: "URN No.",
      accessor: "urnNo",
      widthClassName: "w-[140px]",
      sortable: true,
      render: (val) => (
        <span className="block whitespace-normal break-words text-left" title={String(val ?? "")}>
          {String(val ?? "") || "—"}
        </span>
      ),
    },
    {
      header: "Manufacturer",
      accessor: "manufacturerName",
      widthClassName: "w-[220px]",
      sortable: true,
      render: (val) => (
        <span className="block whitespace-normal break-words text-left" title={String(val ?? "")}>
          {String(val ?? "")}
        </span>
      ),
    },
    {
      header: "Phone",
      accessor: "phone",
      widthClassName: "w-[130px]",
      sortable: true,
      render: (val) => (
        <span className="block whitespace-normal break-words" title={String(val ?? "")}>
          {String(val ?? "")}
        </span>
      ),
    },
    {
      header: "Email",
      accessor: "email",
      widthClassName: "w-[220px]",
      sortable: true,
      render: (val) => (
        <span className="block whitespace-normal break-words" title={String(val ?? "")}>
          {String(val ?? "")}
        </span>
      ),
    },
    {
      header: "Location",
      accessor: "location",
      widthClassName: "w-[190px]",
      sortable: true,
      render: (val) => (
        <span className="block whitespace-normal break-words text-left" title={String(val ?? "")}>
          {String(val ?? "") || "—"}
        </span>
      ),
    },
    {
      header: "State",
      accessor: "state",
      widthClassName: "w-[120px]",
      sortable: true,
      render: (val) => (
        <span className="block whitespace-normal break-words" title={String(val ?? "")}>
          {String(val ?? "")}
        </span>
      ),
    },
    {
      header: "City",
      accessor: "city",
      widthClassName: "w-[120px]",
      sortable: true,
      render: (val) => (
        <span className="block whitespace-normal break-words" title={String(val ?? "")}>
          {String(val ?? "")}
        </span>
      ),
    },
    {
      header: "Product name",
      accessor: "name",
      widthClassName: "w-[220px]",
      sortable: true,
      render: (val) => (
        <span
          className="block whitespace-normal break-words font-medium"
          title={String(val ?? "")}
        >
          {String(val ?? "")}
        </span>
      ),
    },
    {
      header: "Added on",
      accessor: "addedOn",
      widthClassName: "w-[140px]",
      sortable: true,
      align: "center",
      render: (val) => (
        <span className="block whitespace-normal break-words" title={String(val ?? "")}>
          {formatYmdToDmy(String(val ?? ""))}
        </span>
      ),
    },
    {
      header: "Category",
      accessor: "category",
      widthClassName: "w-[140px]",
      sortable: true,
      render: (val) => (
        <span className="block whitespace-normal break-words" title={String(val ?? "")}>
          {String(val ?? "")}
        </span>
      ),
    },
    {
      header: "Status",
      accessor: "status",
      widthClassName: "w-[120px]",
      sortable: true,
      align: "center",
      render: (val) => (
        <span
          className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium capitalize ${
            val === "submitted"
              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-400"
              : "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-400"
          }`}
        >
          {String(val)}
        </span>
      ),
    },
  ];

  const actions = [
    ...(onView
      ? [
          {
            label: "View",
            onClick: (row: Row) => onView?.(row),
            icon: <FiEye className="h-4 w-4 text-gray-600 dark:text-gray-300" />,
          },
        ]
      : []),
    ...(onEdit
      ? [
          {
            label: "Edit",
            onClick: (row: Row) => onEdit?.(row),
            icon: <FiEdit2 className="h-4 w-4 text-gray-600 dark:text-gray-300" />,
          },
        ]
      : []),
    ...(onDelete
      ? [
          {
            label: "Delete",
            onClick: (row: Row) => onDelete?.(row),
            icon: <FiTrash2 className="h-4 w-4 text-gray-600 dark:text-gray-300" />,
          },
        ]
      : []),
  ];

  return (
    <DataTable
      size="sm"
      bodyCellClassName="text-sm"
      actionsColumnClassName="w-20 min-w-20 max-w-20"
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

        const key: UncertifiedProductSortKey = column === "_sno" ? "index" : (column as UncertifiedProductSortKey);
        onSortChange({ key, dir: direction });
      }}
      actions={actions}
    />
  );
}
