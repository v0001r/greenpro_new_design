"use client";

import * as React from "react";
import {
  FiEye,
  FiEdit2,
  FiCheck,
  FiX,
} from "react-icons/fi";
import { CategoryStatusSwitch } from "@/components/admin/CategoryStatusSwitch";
import { Tooltip } from "@/components/ui/Tooltip";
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

export type VerifiedVendorSortKey =
  | "index"
  | "name"
  | "designation"
  | "company"
  | "email"
  | "registrationDate"
  | "status"
  | null;
export type VerifiedVendorSortDir = "asc" | "desc";

export type VerifiedVendorRow = {
  id: string;
  name: string;
  designation: string;
  company: string;
  email: string;
  phone?: string;
  gstNo?: string;
  totalEOIs?: number;
  registrationDate: string;
  status: boolean;
};

type VerifiedVendorsTableProps = {
  vendors: VerifiedVendorRow[];
  sortKey: VerifiedVendorSortKey;
  sortDir: VerifiedVendorSortDir;
  onSortChange: (next: { key: VerifiedVendorSortKey; dir: VerifiedVendorSortDir }) => void;
  onToggleStatus: (vendor: VerifiedVendorRow) => void;
  onView?: (vendor: VerifiedVendorRow) => void;
  onStartEdit?: (vendor: VerifiedVendorRow) => void;
  onSaveEdit?: (vendor: VerifiedVendorRow) => void;
  onCancelEdit?: () => void;
  editingVendorId?: string | null;
  startIndex?: number;
};

export function VerifiedVendorsTable({
  vendors,
  sortKey,
  sortDir,
  onSortChange,
  onToggleStatus,
  onView,
  onStartEdit,
  onSaveEdit,
  onCancelEdit,
  editingVendorId = null,
  startIndex = 0,
}: VerifiedVendorsTableProps) {
  const editingVendor = vendors.find((v) => v.id === editingVendorId);
  const [draft, setDraft] = React.useState<VerifiedVendorRow | null>(null);

  React.useEffect(() => {
    if (editingVendor) {
      setDraft({ ...editingVendor });
    } else {
      setDraft(null);
    }
  }, [editingVendor]);

  const handleSave = () => {
    if (draft) {
      onSaveEdit?.(draft);
    }
  };

  const handleCancel = () => {
    onCancelEdit?.();
  };

  type Row = VerifiedVendorRow & { _sno: number };

  const rows: Row[] = vendors.map((v, idx) => ({
    ...v,
    _sno: startIndex + idx + 1,
  }));

  const sortColumn: keyof Row | null =
    sortKey === "index"
      ? "_sno"
      : sortKey === "name"
        ? "name"
        : sortKey === "designation"
          ? "designation"
          : sortKey === "company"
            ? "company"
            : sortKey === "email"
              ? "email"
              : sortKey === "registrationDate"
                ? "registrationDate"
                : sortKey === "status"
                  ? "status"
                  : null;

  const sortDirection: SortDirection = sortKey ? sortDir : null;

  const inputCls =
    "h-9 min-w-0 flex-1 rounded-lg border border-gray-200 bg-white px-2 text-sm text-gray-900 outline-none focus:border-[#28a745] focus:ring-2 focus:ring-[#28a745]/20 dark:border-white/10 dark:bg-black dark:text-gray-100";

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
      widthClassName: "w-[160px]",
      sortable: true,
      render: (val) => (
        <span className={`${portalTableNameTextClass} font-medium text-gray-900 dark:text-gray-100`}>
          {String(val ?? "")}
        </span>
      ),
    },
    {
      header: "Designation",
      accessor: "designation",
      widthClassName: "w-[150px]",
      sortable: true,
      render: (val) => (
        <span className="block truncate">
          {String(val ?? "")}
        </span>
      ),
    },
    {
      header: "Company",
      accessor: "company",
      widthClassName: "w-[190px]",
      sortable: true,
      render: (val) => (
        <span className="block truncate">
          {String(val ?? "")}
        </span>
      ),
    },
    {
      header: "Email",
      accessor: "email",
      widthClassName: "w-[240px]",
      sortable: true,
      render: (val, row) => {
        const isEditing = row.id === editingVendorId;
        if (isEditing && draft) {
          return (
            <div className="flex min-w-0 items-center gap-1.5">
              <input
                type="text"
                value={draft.email}
                onChange={(e) =>
                  setDraft((prev) => (prev ? { ...prev, email: e.target.value } : null))
                }
                className={inputCls}
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSave();
                  if (e.key === "Escape") handleCancel();
                }}
              />
              <div className="flex shrink-0 items-center gap-1">
                <Tooltip content="Save" side="bottom">
                  <button
                    type="button"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#28a745] hover:bg-black/5 dark:hover:bg-white/10"
                    onClick={handleSave}
                    aria-label="Save"
                  >
                    <FiCheck size={16} />
                  </button>
                </Tooltip>
                <Tooltip content="Cancel" side="bottom">
                  <button
                    type="button"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-md text-red-500 hover:bg-black/5 dark:hover:bg-white/10"
                    onClick={handleCancel}
                    aria-label="Cancel"
                  >
                    <FiX size={16} />
                  </button>
                </Tooltip>
              </div>
            </div>
          );
        }

        return (
          <span className="block truncate">
            {String(val ?? "")}
          </span>
        );
      },
    },
    {
      header: "Registration Date",
      accessor: "registrationDate",
      widthClassName: "w-[150px]",
      sortable: true,
      align: "center",
      render: (val) => (
        <span
          className="block whitespace-normal break-words"
        >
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
    ...(onStartEdit
      ? [
          {
            label: "Edit",
            onClick: (row: Row) => onStartEdit?.(row),
            icon: <FiEdit2 className="h-4 w-4 text-gray-600 dark:text-gray-300" />,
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

        const key: VerifiedVendorSortKey =
          column === "_sno"
            ? "index"
            : (column as Exclude<VerifiedVendorSortKey, "index" | null>);
        onSortChange({ key, dir: direction });
      }}
      actions={actions}
    />
  );
}
