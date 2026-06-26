"use client";

import * as React from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { CategoryImageCell } from "@/components/admin/CategoryImageCell";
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
import { cn } from "@/lib/cn";
import { isSummitStatusActive, type SummitListItem, type SummitStatus } from "@/lib/summit.types";

export type SummitsSortKey = "title" | "year" | "date" | "location" | "status";
export type SummitsSortDir = "asc" | "desc";

export type SummitsTableRow = SummitListItem & {
  statusActive: boolean;
};

export function SummitsCategoryTable({
  rows,
  startIndex = 0,
  sortKey,
  sortDir,
  onSort,
  onView,
  onEdit,
  onDelete,
  onToggleStatus,
  formatSummitDate,
}: {
  rows: SummitsTableRow[];
  startIndex?: number;
  sortKey: SummitsSortKey;
  sortDir: SummitsSortDir;
  onSort: (key: SummitsSortKey) => void;
  onView?: (row: SummitsTableRow) => void;
  onEdit?: (row: SummitsTableRow) => void;
  onDelete?: (row: SummitsTableRow) => void;
  onToggleStatus?: (row: SummitsTableRow) => void;
  formatSummitDate: (value: string) => string;
  imageFallbackSrc?: string;
}) {
  const titleSortActive = sortKey === "title";

  return (
    <PortalTableWrap minWidth="960px">
      <PortalTableHead>
        <PortalTableTh className="w-14">#</PortalTableTh>
        <PortalTableTh className="w-20">Image</PortalTableTh>
        <PortalTableTh className="min-w-[220px]">
          <button
            type="button"
            onClick={() => onSort("title")}
            className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#1C1C1E] transition-colors hover:text-[#15803D] dark:text-gray-100 dark:hover:text-emerald-400"
          >
            Summit name
            {!titleSortActive ? <ArrowUpDown className="h-3.5 w-3.5" /> : null}
            {titleSortActive && sortDir === "asc" ? (
              <ArrowUp className="h-3.5 w-3.5 text-[#15803D]" />
            ) : null}
            {titleSortActive && sortDir === "desc" ? (
              <ArrowDown className="h-3.5 w-3.5 text-[#15803D]" />
            ) : null}
          </button>
        </PortalTableTh>
        <PortalTableTh align="center" className="w-20" onClick={() => onSort("year")}>
          Year
        </PortalTableTh>
        <PortalTableTh align="center" className="min-w-[160px]" onClick={() => onSort("date")}>
          Date
        </PortalTableTh>
        <PortalTableTh className="min-w-[160px]" onClick={() => onSort("location")}>
          Location
        </PortalTableTh>
        <PortalTableTh align="center" className="w-24" onClick={() => onSort("status")}>
          Status
        </PortalTableTh>
        <PortalTableTh align="center">Actions</PortalTableTh>
      </PortalTableHead>
      <tbody>
        {rows.length === 0 ? (
          <PortalTableEmptyRow colSpan={8} message="No summits found matching your search." />
        ) : (
          rows.map((row, index) => (
            <PortalTableRow key={row.id}>
              <PortalTableIndexCell index={startIndex + index} />
              <PortalTableCell>
                <CategoryImageCell
                  name={row.title || "Summit"}
                  imageUrl={row.coverImageUrl}
                />
              </PortalTableCell>
              <PortalTableCell className="max-w-md font-medium text-[#1C1C1E] dark:text-gray-100">
                <span className="block whitespace-normal break-words leading-snug">
                  {row.title || "Untitled summit"}
                </span>
              </PortalTableCell>
              <PortalTableCell align="center" className="text-[#8E8E93] dark:text-gray-400">
                {row.year || "—"}
              </PortalTableCell>
              <PortalTableCell
                align="center"
                className="whitespace-nowrap text-[#8E8E93] dark:text-gray-400"
              >
                {formatSummitDate(row.date)}
              </PortalTableCell>
              <PortalTableCell className={cn("max-w-md text-[#8E8E93] line-clamp-2 dark:text-gray-400")}>
                {row.location || "—"}
              </PortalTableCell>
              <PortalStatusCell>
                {onToggleStatus ? (
                  <CategoryStatusSwitch
                    checked={row.statusActive}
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

export function summitStatusToActive(status: SummitStatus): boolean {
  return isSummitStatusActive(status);
}
