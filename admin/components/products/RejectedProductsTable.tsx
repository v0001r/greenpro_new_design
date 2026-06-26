"use client";

import * as React from "react";
import { CategoryStatusSwitch } from "@/components/admin/CategoryStatusSwitch";
import { DataTable, type DataTableColumn, type SortDirection } from "@/components/ui/DataTable";

function formatYmdToDmy(value: string) {
  const v = (value ?? "").trim();
  if (/^\d{2}-\d{2}-\d{4}$/.test(v)) return v;
  const m = v.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return v;
  return `${m[3]}-${m[2]}-${m[1]}`;
}

export type RejectedProductSortKey =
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

export type RejectedProductSortDir = "asc" | "desc";

export type RejectedProductRow = {
  id: string;
  eoiNo: string;
  manufacturerName: string;
  phone: string;
  email: string;
  name: string;
  category: string;
  manufacturingUnits: string;
  addedOn: string;
  /** For filters */
  state?: string;
  status: boolean;
};

type RejectedProductsTableProps = {
  products: RejectedProductRow[];
  sortKey: RejectedProductSortKey;
  sortDir: RejectedProductSortDir;
  onSortChange: (next: { key: RejectedProductSortKey; dir: RejectedProductSortDir }) => void;
  onToggleStatus: (product: RejectedProductRow) => void;
  startIndex?: number;
};

export function RejectedProductsTable({
  products,
  sortKey,
  sortDir,
  onSortChange,
  onToggleStatus,
  startIndex = 0,
}: RejectedProductsTableProps) {
  type Row = RejectedProductRow & { _sno: number };

  const rows: Row[] = products.map((p, idx) => ({
    ...p,
    _sno: startIndex + idx + 1,
  }));

  const sortColumn: keyof Row | null =
    sortKey === "index" ? "_sno" : sortKey === null ? null : (sortKey as keyof Row);

  const sortDirection: SortDirection = sortKey ? sortDir : null;

  const textCell = (cls?: string) => (
    <span className={cls ?? "block whitespace-normal break-words"} />
  );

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
        <span className="block whitespace-normal break-words font-medium" title={String(val ?? "")}>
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
      widthClassName: "w-[130px]",
      sortable: true,
      align: "center",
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
      widthClassName: "w-[140px]",
      sortable: true,
      render: (val) => (
        <span className="block whitespace-normal break-words" title={String(val ?? "")}>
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
  ];

  return (
    <DataTable<Row>
      size="sm"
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

        const key: Exclude<RejectedProductSortKey, null> =
          column === "_sno" ? "index" : (column as Exclude<RejectedProductSortKey, null>);

        onSortChange({ key, dir: direction });
      }}
      emptyLabel="No rejected products found"
    />
  );
}
