"use client";

import * as React from "react";
import { FiTrash2 } from "react-icons/fi";
import { DataTable, type DataTableColumn, type SortDirection } from "@/components/ui/DataTable";
import { Tooltip } from "@/components/ui/Tooltip";
import { Switch } from "@/components/ui/Switch";

export type SubscriberStatus = "active" | "inactive";

export type SubscriberRow = {
  id: string;
  email: string;
  subscribeFor: string;
  createdDate: string;
  status: SubscriberStatus;
};

export type SubscribersSortKey =
  | "index"
  | "email"
  | "subscribeFor"
  | "createdDate"
  | "status"
  | null;

export type SubscribersSortDir = "asc" | "desc";

type SubscribersTableProps = {
  subscribers: SubscriberRow[];
  sortKey: SubscribersSortKey;
  sortDir: SubscribersSortDir;
  onSortChange: (next: { key: SubscribersSortKey; dir: SubscribersSortDir }) => void;
  startIndex?: number;
  onToggleStatus: (row: SubscriberRow) => void;
  onRequestDelete: (row: SubscriberRow) => void;
};

function formatIsoDate(dateStr: string) {
  if (!dateStr) return "—";
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toISOString().slice(0, 10);
}

function formatDmy(dateStr: string) {
  const iso = formatIsoDate(dateStr);
  if (!iso || iso === "—") return iso;
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return iso;
  return `${m[3]}-${m[2]}-${m[1]}`;
}

export function SubscribersTable({
  subscribers,
  sortKey,
  sortDir,
  onSortChange,
  startIndex = 0,
  onToggleStatus,
  onRequestDelete,
}: SubscribersTableProps) {
  type Row = SubscriberRow & { _sno: number };

  const rows: Row[] = React.useMemo(
    () =>
      subscribers.map((s, idx) => ({
        ...s,
        _sno: startIndex + idx + 1,
      })),
    [subscribers, startIndex]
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
      header: "Subscribed For",
      accessor: "subscribeFor",
      widthClassName: "w-[220px]",
      sortable: true,
      render: (val) => (
        <span className="block truncate" title={String(val ?? "")}>
          {String(val ?? "")}
        </span>
      ),
    },
    {
      header: "Created Date",
      accessor: "createdDate",
      widthClassName: "w-[150px]",
      sortable: true,
      align: "center",
      render: (val) => (
        <span className="block whitespace-normal break-words" title={String(val ?? "")}>
          {formatDmy(String(val ?? ""))}
        </span>
      ),
    },
    {
      header: "Status",
      accessor: "status",
      widthClassName: "w-[140px]",
      sortable: true,
      align: "center",
      render: (_val, row) => (
        <div className="flex items-center justify-center">
          <Tooltip content={row.status === "active" ? "Active" : "Inactive"} side="bottom">
            <Switch
              size="sm"
              checked={row.status === "active"}
              onClick={() => onToggleStatus(row)}
            />
          </Tooltip>
        </div>
      ),
    },
  ];

  const actions = [
    {
      label: "Delete",
      onClick: (row: Row) => onRequestDelete(row),
      icon: <FiTrash2 className="h-3 w-3" />,
    },
  ];

  return (
    <DataTable
      size="sm"
      containerClassName="rounded-xl"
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
        const key: SubscribersSortKey =
          column === "_sno" ? "index" : (column as Exclude<SubscribersSortKey, null>);
        onSortChange({ key, dir: direction });
      }}
      actions={actions}
      emptyLabel="No subscribers found"
    />
  );
}

