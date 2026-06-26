"use client";

import * as React from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Eye, Pencil } from "lucide-react";
import { CategoryStatusSwitch } from "@/components/ui/CategoryStatusSwitch";
import { StatusPill } from "@/components/portal-shell";
import { cn } from "@/lib/cn";
import { ds } from "@/lib/design-system/tokens";
import { motion } from "@/lib/motion";

export type VendorTeamMemberRow = {
  id: string;
  name: string;
  email: string;
  mobile: string;
  status: boolean;
  currentStatus: number;
};

type SortKey = "name" | "email" | "mobile" | null;
type SortDir = "asc" | "desc";

type VendorTeamMembersTableProps = {
  members: VendorTeamMemberRow[];
  onToggleStatus?: (member: VendorTeamMemberRow) => void;
  onView?: (member: VendorTeamMemberRow) => void;
  onEdit?: (member: VendorTeamMemberRow) => void;
  startIndex?: number;
  sortKey?: SortKey;
  sortDir?: SortDir;
  onSortChange?: (next: { key: SortKey; dir: SortDir }) => void;
  emptyMessage?: string;
};

function memberStatusTone(
  row: VendorTeamMemberRow
): "success" | "neutral" | "destructive" {
  if (row.currentStatus === 2) return "destructive";
  return row.status ? "success" : "neutral";
}

function memberStatusLabel(row: VendorTeamMemberRow): string {
  if (row.currentStatus === 2) return "Deleted";
  return row.status ? "Active" : "Inactive";
}

export function VendorTeamMembersTable({
  members,
  onToggleStatus,
  onView,
  onEdit,
  startIndex = 0,
  sortKey = null,
  sortDir = "asc",
  onSortChange,
  emptyMessage = "No team members found matching your search.",
}: VendorTeamMembersTableProps) {
  const toggleSort = (key: Exclude<SortKey, null>) => {
    if (!onSortChange) return;
    if (sortKey === key) {
      onSortChange({ key, dir: sortDir === "asc" ? "desc" : "asc" });
      return;
    }
    onSortChange({ key, dir: "asc" });
  };

  const sortButtonClass =
    "inline-flex items-center gap-1 text-inherit transition-colors hover:text-primary";

  const renderSortIcon = (key: Exclude<SortKey, null>) => {
    if (sortKey !== key) return <ArrowUpDown className="h-3.5 w-3.5 opacity-50" />;
    if (sortDir === "asc") return <ArrowUp className="h-3.5 w-3.5 text-primary" />;
    return <ArrowDown className="h-3.5 w-3.5 text-primary" />;
  };

  return (
    <div className={ds.table.scroll}>
      <table className={ds.table.table} style={{ minWidth: "800px" }}>
        <thead>
          <tr className={ds.table.headerRow}>
            <th className={cn(ds.table.head, "w-14")}>#</th>
            <th className={cn(ds.table.head, "min-w-[180px]")}>
              <button type="button" onClick={() => toggleSort("name")} className={sortButtonClass}>
                Name
                {renderSortIcon("name")}
              </button>
            </th>
            <th className={cn(ds.table.head, "min-w-[220px]")}>
              <button type="button" onClick={() => toggleSort("email")} className={sortButtonClass}>
                Email
                {renderSortIcon("email")}
              </button>
            </th>
            <th className={cn(ds.table.headCenter, "min-w-[140px]")}>
              <button type="button" onClick={() => toggleSort("mobile")} className={sortButtonClass}>
                Mobile
                {renderSortIcon("mobile")}
              </button>
            </th>
            <th className={cn(ds.table.headCenter, "w-36")}>Status</th>
            <th className={ds.table.headRight}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {members.length === 0 ? (
            <tr>
              <td colSpan={6} className={ds.table.empty}>
                {emptyMessage}
              </td>
            </tr>
          ) : (
            members.map((row, index) => (
              <tr key={row.id} className={motion.tableRow}>
                <td className={cn(ds.table.cell, "w-14 tabular-nums text-muted-foreground")}>
                  {String(startIndex + index + 1).padStart(2, "0")}
                </td>
                <td className={cn(ds.table.cell, "max-w-md font-medium")}>
                  <span className="block whitespace-normal break-words leading-snug" title={row.name}>
                    {row.name}
                  </span>
                </td>
                <td className={ds.table.cellMuted}>
                  <span className="block truncate" title={row.email}>
                    {row.email || "—"}
                  </span>
                </td>
                <td className={cn(ds.table.cellMuted, "text-center whitespace-nowrap")}>
                  {row.mobile || "—"}
                </td>
                <td className={cn(ds.table.cell, "text-center")}>
                  <div className="inline-flex flex-col items-center gap-1.5 sm:flex-row sm:justify-center sm:gap-2.5">
                    {onToggleStatus ? (
                      <CategoryStatusSwitch
                        checked={row.status}
                        disabled={row.currentStatus === 2}
                        onCheckedChange={() => onToggleStatus(row)}
                      />
                    ) : null}
                    <StatusPill tone={memberStatusTone(row)}>{memberStatusLabel(row)}</StatusPill>
                  </div>
                </td>
                <td className={cn(ds.table.cell, "text-right")}>
                  <div className="flex justify-end gap-1">
                    {onView ? (
                      <button
                        type="button"
                        onClick={() => onView(row)}
                        className={cn(motion.iconBtn, "h-8 w-8")}
                        title="View"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span className="sr-only">View</span>
                      </button>
                    ) : null}
                    {onEdit ? (
                      <button
                        type="button"
                        onClick={() => onEdit(row)}
                        className={cn(motion.iconBtn, "h-8 w-8")}
                        title="Edit"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span className="sr-only">Edit</span>
                      </button>
                    ) : null}
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
