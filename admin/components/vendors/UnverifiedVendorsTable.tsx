"use client";

import * as React from "react";
import { FiTrash2 } from "react-icons/fi";
import { MdOutlineVerifiedUser } from "react-icons/md";
import { portalTableNameTextClass } from "@/components/portal/portal-table";
import { DataTable, type DataTableColumn, type SortDirection } from "@/components/ui/DataTable";

function formatYmdToDmy(value: string) {
  const v = (value ?? "").trim();
  // already dd-mm-yyyy
  if (/^\d{2}-\d{2}-\d{4}$/.test(v)) return v;
  // yyyy-mm-dd -> dd-mm-yyyy
  const m = v.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return v;
  return `${m[3]}-${m[2]}-${m[1]}`;
}

export type UnverifiedVendorSortKey =
  | "index"
  | "manufacturer"
  | "email"
  | "phone"
  | "registrationDate"
  | null;
export type UnverifiedVendorSortDir = "asc" | "desc";

export type UnverifiedVendorRow = {
  id: string;
  manufacturer: string;
  email: string;
  phone: string;
  registrationDate: string;
};

type UnverifiedVendorsTableProps = {
  vendors: UnverifiedVendorRow[];
  sortKey: UnverifiedVendorSortKey;
  sortDir: UnverifiedVendorSortDir;
  onSortChange: (next: { key: UnverifiedVendorSortKey; dir: UnverifiedVendorSortDir }) => void;
  onVerify?: (vendor: UnverifiedVendorRow) => void;
  onDelete?: (vendor: UnverifiedVendorRow) => void;
  startIndex?: number;
};

export function UnverifiedVendorsTable({
  vendors,
  sortKey,
  sortDir,
  onSortChange,
  onVerify,
  onDelete,
  startIndex = 0,
}: UnverifiedVendorsTableProps) {
  type Row = UnverifiedVendorRow & { _sno: number };

  const rows: Row[] = vendors.map((v, idx) => ({
    ...v,
    _sno: startIndex + idx + 1,
  }));

  const sortColumn: keyof Row | null =
    sortKey === "index"
      ? "_sno"
      : sortKey === "manufacturer"
        ? "manufacturer"
        : sortKey === "email"
          ? "email"
          : sortKey === "phone"
            ? "phone"
            : sortKey === "registrationDate"
              ? "registrationDate"
              : null;
  const sortDirection: SortDirection = sortKey ? sortDir : null;

  const columns: DataTableColumn<Row>[] = [
    { header: "S.No", accessor: "_sno", widthClassName: "w-11", sortable: true, align: "center" },
    {
      header: "Manufacturer",
      accessor: "manufacturer",
      widthClassName: "w-[200px]",
      sortable: true,
      render: (val) => <span className={portalTableNameTextClass}>{String(val ?? "")}</span>,
    },
    {
      header: "Email",
      accessor: "email",
      widthClassName: "w-[200px]",
      sortable: true,
      render: (val) => <span className="block truncate">{String(val ?? "")}</span>,
    },
    { header: "Phone", accessor: "phone", widthClassName: "w-[130px]", sortable: true, align: "center" },
    {
      header: "Registration Date",
      accessor: "registrationDate",
      widthClassName: "w-[140px]",
      sortable: true,
      align: "center",
      render: (val) => <span className="block truncate">{formatYmdToDmy(String(val ?? ""))}</span>,
    },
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
        const key: UnverifiedVendorSortKey =
          column === "_sno" ? "index" : (column as Exclude<UnverifiedVendorSortKey, "index" | null>);
        onSortChange({ key, dir: direction });
      }}
      actions={[
        {
          label: "Verify",
          onClick: (row) => onVerify?.(row),
          icon: <MdOutlineVerifiedUser className="h-4 w-4 text-gray-600 dark:text-gray-300" />,
        },
        {
          label: "Delete",
          onClick: (row) => onDelete?.(row),
          icon: <FiTrash2 className="h-4 w-4 text-gray-600 dark:text-gray-300" />,
        },
      ]}
    />
  );
}
