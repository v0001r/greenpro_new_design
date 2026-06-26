"use client";

import * as React from "react";
import { DataTable, type DataTableColumn, type SortDirection } from "@/components/ui/DataTable";
import { CategoryStatusSwitch } from "@/components/admin/CategoryStatusSwitch";

function formatYmdToDmy(value: string) {
  const v = (value ?? "").trim();
  if (/^\d{2}-\d{2}-\d{4}$/.test(v)) return v;
  const m = v.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return v;
  return `${m[3]}-${m[2]}-${m[1]}`;
}

export type ExpiredProductSortKey =
  | "index"
  | "eoiNo"
  | "manufacturerName"
  | "phone"
  | "email"
  | "name"
  | "category"
  | "manufacturingUnits"
  | "addedOn"
  | "status"
  | null;
export type ExpiredProductSortDir = "asc" | "desc";

export type ExpiredProductRow = {
  id: string;
  eoiNo: string;
  manufacturerName: string;
  phone: string;
  email: string;
  name: string;
  category: string;
  state: string;
  manufacturingUnits: string;
  addedOn: string;
  status: boolean;
};

type ExpiredProductsTableProps = {
  products: ExpiredProductRow[];
  sortKey: ExpiredProductSortKey;
  sortDir: ExpiredProductSortDir;
  onSort: (key: Exclude<ExpiredProductSortKey, null>) => void;
  onToggleStatus: (product: ExpiredProductRow) => void;
  startIndex?: number;
};

export function ExpiredProductsTable({
  products,
  sortKey,
  sortDir,
  onSort,
  onToggleStatus,
  startIndex = 0,
}: ExpiredProductsTableProps) {
  type Row = ExpiredProductRow & { _sno: number };

  const rows: Row[] = products.map((p, idx) => ({
    ...p,
    _sno: startIndex + idx + 1,
  }));

  const sortColumn: keyof Row | null =
    sortKey === "index" ? "_sno" : sortKey === null ? null : (sortKey as keyof Row);

  const sortDirection: SortDirection = sortKey ? sortDir : null;

  return (
    <DataTable<Row>
      size="sm"
      bodyCellClassName="text-sm"
      columns={[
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
            <span className="block whitespace-normal break-words" title={String(val ?? "")}>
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
            <span className="block whitespace-normal break-words font-medium" title={String(val ?? "")}>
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
        {
          header: "Status",
          accessor: "status",
          widthClassName: "w-24",
          sortable: true,
          align: "center",
          render: (_val, row) => (
            <CategoryStatusSwitch
              checked={row.status}
              onCheckedChange={() => onToggleStatus(row)}
            />
          ),
        },
      ] as DataTableColumn<Row>[]}
      data={rows}
      getRowKey={(r) => r.id}
      sortColumn={sortColumn}
      sortDirection={sortDirection}
      onSortChange={({ column, direction }) => {
        if (!sortKey) return;

        // DataTable clears sort on the 3rd click (desc -> null).
        // Our page only supports toggling between asc/desc, so map "clear"
        // into a direction toggle for the current key.
        if (!column || !direction) {
          onSort(sortKey as Exclude<ExpiredProductSortKey, null>);
          return;
        }

        const key: ExpiredProductSortKey =
          column === "_sno" ? "index" : (column as Exclude<ExpiredProductSortKey, null>);

        onSort(key as Exclude<ExpiredProductSortKey, null>);
      }}
      emptyLabel="No expired products found"
    />
  );
}
