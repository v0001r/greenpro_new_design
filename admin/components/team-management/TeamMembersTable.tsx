"use client";

import * as React from "react";
import { FiEdit2, FiEye, FiTrash2 } from "react-icons/fi";
import { Switch } from "@/components/ui/Switch";
import { portalTableNameTextClass } from "@/components/portal/portal-table";
import { DataTable, type DataTableColumn, type SortDirection } from "@/components/ui/DataTable";

export type TeamMembersSortKey = "index" | "name" | "designation" | "email" | "mobile" | null;
export type TeamMembersSortDir = "asc" | "desc";

export type TeamMemberRow = {
  id: string;
  name: string;
  designation: string;
  email: string;
  mobile: string;
  displayOrder?: number;
  team?: string;
  status: boolean;
  imageUrl?: string | null;
  facebookUrl?: string;
  twitterUrl?: string;
  linkedinUrl?: string;
  sectorIds?: string[];
};

type TeamMembersTableProps = {
  members: TeamMemberRow[];
  sortKey: TeamMembersSortKey;
  sortDir: TeamMembersSortDir;
  onSort: (key: Exclude<TeamMembersSortKey, null>) => void;
  onToggleStatus: (member: TeamMemberRow) => void;
  onView?: (member: TeamMemberRow) => void;
  onEdit?: (member: TeamMemberRow) => void;
  onDelete?: (member: TeamMemberRow) => void;
  startIndex?: number;
};

export function TeamMembersTable({
  members,
  sortKey,
  sortDir,
  onSort,
  onToggleStatus,
  onView,
  onEdit,
  onDelete,
  startIndex = 0,
}: TeamMembersTableProps) {
  type Row = TeamMemberRow & { _sno: number };

  const rows: Row[] = React.useMemo(
    () =>
      members.map((m, idx) => ({
        ...m,
        _sno: startIndex + idx + 1,
      })),
    [members, startIndex]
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
      header: "Designation",
      accessor: "designation",
      widthClassName: "w-[220px]",
      sortable: true,
      render: (val) => (
        <span className="block truncate" title={String(val ?? "")}>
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
      header: "Mobile",
      accessor: "mobile",
      widthClassName: "w-[160px]",
      sortable: true,
      align: "center",
      render: (val) => (
        <span className="block truncate" title={String(val ?? "")}>
          {String(val ?? "")}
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
        <div className="flex items-center justify-center">
          <Switch size="sm" checked={row.status} onClick={() => onToggleStatus(row)} />
        </div>
      ),
    },
  ];

  const actions = [
    ...(onView
      ? [
          { label: "View", onClick: (row: Row) => onView(row), icon: <FiEye className="h-3 w-3" /> },
        ]
      : []),
    ...(onEdit
      ? [
          { label: "Edit", onClick: (row: Row) => onEdit(row), icon: <FiEdit2 className="h-3 w-3" /> },
        ]
      : []),
    ...(onDelete
      ? [
          { label: "Delete", onClick: (row: Row) => onDelete(row), icon: <FiTrash2 className="h-3 w-3" /> },
        ]
      : []),
  ];

  return (
    <DataTable<Row>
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
        // DataTable clears sort on 3rd click; keep existing 2-state toggle behavior.
        if (!column || !direction) {
          if (sortKey) onSort(sortKey as Exclude<TeamMembersSortKey, null>);
          return;
        }

        const key: Exclude<TeamMembersSortKey, null> =
          column === "_sno" ? "index" : (column as Exclude<TeamMembersSortKey, null>);
        onSort(key);
      }}
      actions={actions}
      emptyLabel="No team members found"
    />
  );
}

