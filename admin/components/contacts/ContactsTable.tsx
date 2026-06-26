"use client";

import * as React from "react";
import { FiEye, FiTrash2 } from "react-icons/fi";
import { portalTableNameTextClass } from "@/components/portal/portal-table";
import { DataTable, type DataTableColumn, type SortDirection } from "@/components/ui/DataTable";

function formatPhoneDisplay(value: unknown): string {
  return String(value ?? "").trim();
}

export type ContactRow = {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject?: string;
  message: string;
  createdAt?: string;
};

export type ContactsSortKey = "index" | "name" | "email" | "phone" | null;
export type ContactsSortDir = "asc" | "desc";

type ContactsTableProps = {
  rows: ContactRow[];
  startIndex?: number;
  sortKey?: ContactsSortKey;
  sortDir?: ContactsSortDir;
  onSort?: (key: Exclude<ContactsSortKey, null>) => void;
  onView?: (row: ContactRow) => void;
  onDelete?: (row: ContactRow) => void;
};

export function ContactsTable({
  rows,
  startIndex = 0,
  sortKey = null,
  sortDir = "asc",
  onSort,
  onView,
  onDelete,
}: ContactsTableProps) {
  type Row = ContactRow & { _sno: number };

  const data: Row[] = React.useMemo(
    () =>
      rows.map((r, idx) => ({
        ...r,
        _sno: startIndex + idx + 1,
      })),
    [rows, startIndex]
  );

  const sortColumn: keyof Row | null =
    sortKey === "index" ? "_sno" : sortKey ? (sortKey as keyof Row) : null;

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
      header: "Name",
      accessor: "name",
      widthClassName: "w-[220px]",
      sortable: true,
      render: (val) => (
        <span className={`${portalTableNameTextClass} font-medium text-gray-900 dark:text-gray-100`} title={String(val ?? "")}>
          {String(val ?? "")}
        </span>
      ),
    },
    {
      header: "Email",
      accessor: "email",
      widthClassName: "w-[260px]",
      sortable: true,
      render: (val) => (
        <span className="block truncate" title={String(val ?? "")}>
          {String(val ?? "")}
        </span>
      ),
    },
    {
      header: "Phone No",
      accessor: "phone",
      widthClassName: "w-[160px]",
      sortable: true,
      align: "center",
      render: (val) => (
        <span className="block truncate" title={String(val ?? "")}>
          {formatPhoneDisplay(val) || "—"}
        </span>
      ),
    },
  ];

  const actions = [
    ...(onView
      ? [
          {
            label: "View",
            onClick: (row: Row) => onView(row),
            icon: <FiEye className="h-3 w-3" />,
          },
        ]
      : []),
    ...(onDelete
      ? [
          {
            label: "Delete",
            onClick: (row: Row) => onDelete(row),
            icon: <FiTrash2 className="h-3 w-3" />,
          },
        ]
      : []),
  ];

  return (
    <DataTable<Row>
      size="sm"
      containerClassName="rounded-xl"
      bodyCellClassName="text-sm"
      columns={columns}
      data={data}
      getRowKey={(r) => r.id}
      sortColumn={sortColumn}
      sortDirection={sortDirection}
      onSortChange={({ column, direction }) => {
        if (!onSort) return;

        // DataTable clears sort on 3rd click; keep toggle behavior consistent with existing page.
        if (!column || !direction) {
          if (sortKey) onSort(sortKey as Exclude<ContactsSortKey, null>);
          return;
        }

        const key: Exclude<ContactsSortKey, null> =
          column === "_sno" ? "index" : (column as Exclude<ContactsSortKey, null>);
        onSort(key);
      }}
      actions={actions}
      actionsColumnClassName="w-24 min-w-24 max-w-24"
      emptyLabel="No contacts match your search."
    />
  );
}
