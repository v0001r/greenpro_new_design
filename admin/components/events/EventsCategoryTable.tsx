"use client";

import * as React from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { CategoryImageCell } from "@/components/admin/CategoryImageCell";
import { PortalActionCell, PortalRowActions } from "@/components/portal/portal-actions";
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

export type EventsSortKey = "name" | "eventDateTime" | "location";
export type EventsSortDir = "asc" | "desc";

export type EventsRow = {
  id: string;
  imageUrl?: string | null;
  name: string;
  eventDateTime: string;
  location: string;
};

export function EventsCategoryTable<T extends EventsRow>({
  rows,
  startIndex = 0,
  sortKey,
  sortDir,
  onSort,
  onView,
  onEdit,
  onDelete,
  formatEventDateTime,
}: {
  rows: T[];
  startIndex?: number;
  sortKey: EventsSortKey;
  sortDir: EventsSortDir;
  onSort: (key: EventsSortKey) => void;
  onView?: (row: T) => void;
  onEdit?: (row: T) => void;
  onDelete?: (row: T) => void;
  formatEventDateTime: (value: string) => string;
  imageFallbackSrc?: string;
}) {
  const nameSortActive = sortKey === "name";

  return (
    <PortalTableWrap minWidth="800px">
      <PortalTableHead>
        <PortalTableTh className="w-14">#</PortalTableTh>
        <PortalTableTh className="w-20">Image</PortalTableTh>
        <PortalTableTh className="min-w-[220px]">
          <button
            type="button"
            onClick={() => onSort("name")}
            className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#1C1C1E] transition-colors hover:text-[#15803D] dark:text-gray-100 dark:hover:text-emerald-400"
          >
            Event name
            {!nameSortActive ? <ArrowUpDown className="h-3.5 w-3.5" /> : null}
            {nameSortActive && sortDir === "asc" ? (
              <ArrowUp className="h-3.5 w-3.5 text-[#15803D]" />
            ) : null}
            {nameSortActive && sortDir === "desc" ? (
              <ArrowDown className="h-3.5 w-3.5 text-[#15803D]" />
            ) : null}
          </button>
        </PortalTableTh>
        <PortalTableTh align="center" className="min-w-[180px]" onClick={() => onSort("eventDateTime")}>
          Date &amp; time
        </PortalTableTh>
        <PortalTableTh className="min-w-[180px]" onClick={() => onSort("location")}>
          Location
        </PortalTableTh>
        <PortalTableTh align="center">Actions</PortalTableTh>
      </PortalTableHead>
      <tbody>
        {rows.length === 0 ? (
          <PortalTableEmptyRow colSpan={6} message="No events found matching your search." />
        ) : (
          rows.map((row, index) => (
            <PortalTableRow key={row.id}>
              <PortalTableIndexCell index={startIndex + index} />
              <PortalTableCell>
                <CategoryImageCell name={row.name} imageUrl={row.imageUrl} />
              </PortalTableCell>
              <PortalTableCell className="max-w-md font-medium text-[#1C1C1E] dark:text-gray-100">
                <span className="block whitespace-normal break-words leading-snug">{row.name}</span>
              </PortalTableCell>
              <PortalTableCell
                align="center"
                className="whitespace-nowrap text-[#8E8E93] dark:text-gray-400"
              >
                {formatEventDateTime(row.eventDateTime)}
              </PortalTableCell>
              <PortalTableCell className={cn("max-w-md text-[#8E8E93] line-clamp-2 dark:text-gray-400")}>
                {row.location || "—"}
              </PortalTableCell>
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
