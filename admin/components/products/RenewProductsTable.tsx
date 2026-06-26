"use client";

import * as React from "react";
import { FiEdit2, FiEye } from "react-icons/fi";
import { portalTableNameTextClass } from "@/components/portal/portal-table";
import { DataTable, type DataTableColumn, type SortDirection } from "@/components/ui/DataTable";

function formatYmdToDmy(value: string) {
  const v = (value ?? "").trim();
  if (/^\d{2}-\d{2}-\d{4}$/.test(v)) return v;
  const m = v.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  // "16 April, 2024" -> dd-mm-yyyy
  const m2 = v.match(/^\s*(\d{1,2})\s+([A-Za-z]+),\s+(\d{4})\s*$/);
  if (!m2) return v;
  const day = Number(m2[1]);
  const monthName = m2[2].toLowerCase();
  const year = Number(m2[3]);
  const months: Record<string, number> = {
    january: 1,
    february: 2,
    march: 3,
    april: 4,
    may: 5,
    june: 6,
    july: 7,
    august: 8,
    september: 9,
    october: 10,
    november: 11,
    december: 12,
  };
  const mm = months[monthName];
  if (!mm || !Number.isFinite(day) || !Number.isFinite(year)) return v;
  const dd = String(day).padStart(2, "0");
  const mmm = String(mm).padStart(2, "0");
  return `${dd}-${mmm}-${year}`;
}

export type RenewProductSortKey =
  | "index"
  | "eoiNo"
  | "name"
  | "category"
  | "manufacturingUnits"
  | "addedOn"
  | null;
export type RenewProductSortDir = "asc" | "desc";

export type RenewProductRow = {
  id: string;
  eoiNo: string;
  name: string;
  category: string;
  /** For filtering */
  state?: string;
  manufacturingUnits: string;
  addedOn: string;
  urnNumber: string;
  productStatus: string;
  productDetails: string[];
  vendorName: string;
  vendorEmail: string;
  vendorPhone: string;
  appliedEois: string;
  gstNo: string;
  vendorStatus: string;
  company: string;
  designation: string;
  validTillDate: string;
};

type RenewProductsTableProps = {
  products: RenewProductRow[];
  sortKey: RenewProductSortKey;
  sortDir: RenewProductSortDir;
  onSortChange: (next: { key: RenewProductSortKey; dir: RenewProductSortDir }) => void;
  onView?: (product: RenewProductRow) => void;
  onEdit?: (product: RenewProductRow) => void;
  startIndex?: number;
};

export function RenewProductsTable({
  products,
  sortKey,
  sortDir,
  onSortChange,
  onView,
  onEdit,
  startIndex = 0,
}: RenewProductsTableProps) {
  type Row = RenewProductRow & { _sno: number };

  const rows: Row[] = React.useMemo(
    () =>
      products.map((p, idx) => ({
        ...p,
        _sno: startIndex + idx + 1,
      })),
    [products, startIndex]
  );

  const sortColumn: keyof Row | null =
    sortKey === "index"
      ? "_sno"
      : sortKey === null
        ? null
        : (sortKey as keyof Row);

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
      widthClassName: "w-[140px]",
      sortable: true,
      render: (val) => (
        <span className="block truncate font-medium" title={String(val ?? "")}>
          {String(val ?? "")}
        </span>
      ),
    },
    {
      header: "Name",
      accessor: "name",
      widthClassName: "w-[220px]",
      sortable: true,
      render: (val) => (
        <span className={portalTableNameTextClass} title={String(val ?? "")}>
          {String(val ?? "")}
        </span>
      ),
    },
    {
      header: "Category",
      accessor: "category",
      widthClassName: "w-[140px]",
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
      widthClassName: "w-[200px]",
      sortable: true,
      render: (val) => (
        <span className="block whitespace-normal break-words" title={String(val ?? "")}>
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
  ];

  const actions =
    onView || onEdit
      ? [
          ...(onView
            ? [
                {
                  label: "View",
                  onClick: (row: Row) => onView(row),
                  icon: <FiEye className="h-4 w-4 text-gray-600 dark:text-gray-300" />,
                },
              ]
            : []),
          ...(onEdit
            ? [
                {
                  label: "Edit",
                  onClick: (row: Row) => onEdit(row),
                  icon: <FiEdit2 className="h-4 w-4 text-gray-600 dark:text-gray-300" />,
                },
              ]
            : []),
        ]
      : [];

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

        const key: RenewProductSortKey =
          column === "_sno" ? "index" : (column as Exclude<RenewProductSortKey, null>);

        onSortChange({ key, dir: direction });
      }}
      actions={actions}
      emptyLabel="No renew products found"
    />
  );
}

