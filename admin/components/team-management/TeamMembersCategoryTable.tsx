"use client";

import * as React from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { CategoryStatusSwitch } from "@/components/admin/CategoryStatusSwitch";
import { PortalActionCell, PortalRowActions, PortalStatusCell } from "@/components/portal/portal-actions";
import { PortalTableEmptyRow } from "@/components/portal/portal-table-empty";
import {
  PortalTableCell,
  PortalTableHead,
  PortalTableIndexCell,
  PortalTableRow,
  PortalTableTh,
  PortalTableWrap,
} from "@/components/portal/portal-table";
import type { TeamMemberRow } from "@/components/team-management/TeamMembersTable";

type SortKey = "name" | "email" | "mobile" | "team" | null;
type SortDir = "asc" | "desc";

type TeamMembersCategoryTableProps = {
  members: TeamMemberRow[];
  onToggleStatus?: (member: TeamMemberRow) => void;
  onView?: (member: TeamMemberRow) => void;
  onEdit?: (member: TeamMemberRow) => void;
  onDelete?: (member: TeamMemberRow) => void;
  startIndex?: number;
  sortKey?: SortKey;
  sortDir?: SortDir;
  onSortChange?: (next: { key: SortKey; dir: SortDir }) => void;
};

export function TeamMembersCategoryTable({
  members,
  onToggleStatus,
  onView,
  onEdit,
  onDelete,
  startIndex = 0,
  sortKey = null,
  sortDir = "asc",
  onSortChange,
}: TeamMembersCategoryTableProps) {
  const toggleSort = (key: Exclude<SortKey, null>) => {
    if (!onSortChange) return;
    if (sortKey === key) {
      onSortChange({ key, dir: sortDir === "asc" ? "desc" : "asc" });
      return;
    }
    onSortChange({ key, dir: "asc" });
  };

  const nameSortActive = sortKey === "name";

  return (
    <PortalTableWrap minWidth="1000px">
      <PortalTableHead>
        <PortalTableTh className="w-14">#</PortalTableTh>
        <PortalTableTh className="min-w-[180px]">
          <button
            type="button"
            onClick={() => toggleSort("name")}
            className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#1C1C1E] transition-colors hover:text-[#15803D] dark:text-gray-100 dark:hover:text-emerald-400"
          >
            Name
            {!nameSortActive ? <ArrowUpDown className="h-3.5 w-3.5" /> : null}
            {nameSortActive && sortDir === "asc" ? (
              <ArrowUp className="h-3.5 w-3.5 text-[#15803D]" />
            ) : null}
            {nameSortActive && sortDir === "desc" ? (
              <ArrowDown className="h-3.5 w-3.5 text-[#15803D]" />
            ) : null}
          </button>
        </PortalTableTh>
        <PortalTableTh className="min-w-[160px]">Designation</PortalTableTh>
        <PortalTableTh className="min-w-[220px]" onClick={() => toggleSort("email")}>
          Email
        </PortalTableTh>
        <PortalTableTh align="center" className="min-w-[140px]" onClick={() => toggleSort("mobile")}>
          Mobile
        </PortalTableTh>
        <PortalTableTh className="min-w-[140px]" onClick={() => toggleSort("team")}>
          Team
        </PortalTableTh>
        <PortalTableTh align="center" className="w-24">
          Status
        </PortalTableTh>
        <PortalTableTh align="center">Actions</PortalTableTh>
      </PortalTableHead>
      <tbody>
        {members.length === 0 ? (
          <PortalTableEmptyRow colSpan={8} message="No team members found matching your search." />
        ) : (
          members.map((row, index) => (
            <PortalTableRow key={row.id}>
              <PortalTableIndexCell index={startIndex + index} />
              <PortalTableCell className="max-w-md font-medium text-[#1C1C1E] dark:text-gray-100">
                <span className="block min-w-0 whitespace-normal break-words leading-snug [overflow-wrap:anywhere]" title={row.name}>
                  {row.name}
                </span>
              </PortalTableCell>
              <PortalTableCell className="text-[#8E8E93] dark:text-gray-400">
                <span className="block truncate" title={row.designation}>
                  {row.designation || "—"}
                </span>
              </PortalTableCell>
              <PortalTableCell className="text-[#8E8E93] dark:text-gray-400">
                <span className="block truncate" title={row.email}>
                  {row.email || "—"}
                </span>
              </PortalTableCell>
              <PortalTableCell align="center" className="whitespace-nowrap text-[#8E8E93] dark:text-gray-400">
                {row.mobile || "—"}
              </PortalTableCell>
              <PortalTableCell className="text-[#8E8E93] dark:text-gray-400">
                <span className="block truncate" title={row.team ?? ""}>
                  {row.team ?? "—"}
                </span>
              </PortalTableCell>
              <PortalStatusCell>
                {onToggleStatus ? (
                  <CategoryStatusSwitch
                    checked={row.status}
                    onCheckedChange={() => onToggleStatus(row)}
                  />
                ) : (
                  <span className="text-sm text-[#8E8E93]">-</span>
                )}
              </PortalStatusCell>
              <PortalActionCell>
                <PortalRowActions
                  showView={!!onView}
                  showEdit={!!onEdit}
                  showDelete={!!onDelete}
                  onView={onView ? () => onView(row) : undefined}
                  onEdit={onEdit ? () => onEdit(row) : undefined}
                  onDelete={onDelete ? () => onDelete(row) : undefined}
                />
              </PortalActionCell>
            </PortalTableRow>
          ))
        )}
      </tbody>
    </PortalTableWrap>
  );
}
