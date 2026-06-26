"use client";

import * as React from "react";
import { FiEdit2, FiEye, FiExternalLink } from "react-icons/fi";
import { Tooltip } from "@/components/ui/Tooltip";
import { DataTable, type DataTableColumn, type SortDirection } from "@/components/ui/DataTable";

function formatYmdToDmy(value: string) {
  const v = (value ?? "").trim();
  if (/^\d{2}-\d{2}-\d{4}$/.test(v)) return v;
  const m = v.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return v;
  return `${m[3]}-${m[2]}-${m[1]}`;
}

export type CertifiedProductSortKey =
  | "index"
  | "eoiNo"
  | "manufacturerName"
  | "phone"
  | "email"
  | "name"
  | "category"
  | "manufacturingUnits"
  | "addedOn"
  | null;
export type CertifiedProductSortDir = "asc" | "desc";

export type CertifiedProductRow = {
  id: string;
  eoiNo: string;
  manufacturerName: string;
  phone: string;
  email: string;
  name: string;
  category: string;
  manufacturingUnits: string;
  addedOn: string;
  /** For filtering */
  validTillYears?: string;
  state?: string;
  city?: string;
};

type CertifiedProductsTableProps = {
  products: CertifiedProductRow[];
  sortKey: CertifiedProductSortKey;
  sortDir: CertifiedProductSortDir;
  onSortChange: (next: { key: CertifiedProductSortKey; dir: CertifiedProductSortDir }) => void;
  onView?: (product: CertifiedProductRow) => void;
  onEdit?: (product: CertifiedProductRow) => void;
  onUrnDetails?: (product: CertifiedProductRow) => void;
  startIndex?: number;
};

export function CertifiedProductsTable({
  products,
  sortKey,
  sortDir,
  onSortChange,
  onView,
  onEdit,
  onUrnDetails,
  startIndex = 0,
}: CertifiedProductsTableProps) {
  type Row = CertifiedProductRow & { _sno: number };

  const rows: Row[] = products.map((p, idx) => ({
    ...p,
    _sno: startIndex + idx + 1,
  }));

  const sortColumn: keyof Row | null =
    sortKey === "index"
      ? "_sno"
      : sortKey === "eoiNo"
        ? "eoiNo"
        : sortKey === "manufacturerName"
          ? "manufacturerName"
          : sortKey === "phone"
            ? "phone"
            : sortKey === "email"
              ? "email"
              : sortKey === "name"
                ? "name"
                : sortKey === "category"
                  ? "category"
                  : sortKey === "manufacturingUnits"
                    ? "manufacturingUnits"
                    : sortKey === "addedOn"
                      ? "addedOn"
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
      header: "EOI No",
      accessor: "eoiNo",
      widthClassName: "w-[120px]",
      sortable: true,
      render: (val) => (
        <span className="block truncate font-medium" title={String(val ?? "")}>
          {String(val ?? "")}
        </span>
      ),
    },
    {
      header: "Manufacturer name",
      accessor: "manufacturerName",
      widthClassName: "w-[220px]",
      sortable: true,
      render: (val) => (
        <span
          className="block whitespace-normal break-words"
          title={String(val ?? "")}
        >
          {String(val ?? "")}
        </span>
      ),
    },
    {
      header: "Phone",
      accessor: "phone",
      widthClassName: "w-[120px]",
      sortable: true,
      align: "center",
      render: (val) => (
        <span className="block truncate" title={String(val ?? "")}>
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
        <span className="block truncate" title={String(val ?? "")}>
          {String(val ?? "")}
        </span>
      ),
    },
    {
      header: "Product name",
      accessor: "name",
      widthClassName: "w-[200px]",
      sortable: true,
      render: (val) => (
        <span className="block min-w-0 whitespace-normal break-words font-medium [overflow-wrap:anywhere]">
          {String(val ?? "")}
        </span>
      ),
    },
    {
      header: "Category",
      accessor: "category",
      widthClassName: "w-[120px]",
      sortable: true,
      render: (val) => (
        <span className="block truncate" title={String(val ?? "")}>
          {String(val ?? "")}
        </span>
      ),
    },
    {
      header: "Manufacturing units",
      accessor: "manufacturingUnits",
      widthClassName: "w-[190px]",
      sortable: true,
      render: (val) => (
        <span
          className="block whitespace-normal break-words"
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
        <span
          className="block whitespace-normal break-words"
          title={String(val ?? "")}
        >
          {formatYmdToDmy(String(val ?? ""))}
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
    ...(onUrnDetails
      ? [
          {
            label: "Go to URN",
            onClick: (row: Row) => onUrnDetails?.(row),
            icon: <FiExternalLink className="h-4 w-4 text-gray-600 dark:text-gray-300" />,
          },
        ]
      : []),
  ];

  return (
    <DataTable
      size="sm"
      bodyCellClassName="text-sm"
      actionsColumnClassName="w-24 min-w-24 max-w-24"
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

        const key: CertifiedProductSortKey =
          column === "_sno"
            ? "index"
            : (column as Exclude<CertifiedProductSortKey, "index" | null>);
        onSortChange({ key, dir: direction });
      }}
      actions={actions}
    />
  );
}
