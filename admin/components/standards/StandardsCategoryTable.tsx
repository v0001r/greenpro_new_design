"use client";

import * as React from "react";
import { FileText } from "lucide-react";
import { CategoryStatusSwitch } from "@/components/admin/CategoryStatusSwitch";
import { TableIconButton } from "@/components/admin/TableIconButton";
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

export type StandardsSortKey = "index" | "name" | "resourceStandardType" | "status";
export type StandardsSortDir = "asc" | "desc";

export type StandardsRow = {
  id: string;
  name: string;
  description?: string;
  resourceStandardType: string;
  status: boolean;
  pdfFilename?: string | null;
  _sno: number;
};

function standardTypeBadgeClass(type: string): string {
  const t = type.toLowerCase();
  if (t.includes("reference") || t.includes("manual") || t.includes("guideline")) {
    return "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400";
  }
  return "bg-[#DCFCE7] text-[#15803D] dark:bg-emerald-950/40 dark:text-emerald-400";
}

export function StandardsCategoryTable<T extends StandardsRow>({
  rows,
  startIndex = 0,
  onViewFile,
  onToggleStatus,
  onEdit,
  onDelete,
}: {
  rows: T[];
  startIndex?: number;
  onViewFile: (row: T) => void;
  onToggleStatus?: (row: T) => void;
  onEdit?: (row: T) => void;
  onDelete?: (row: T) => void;
}) {
  return (
    <PortalTableWrap minWidth="900px">
      <PortalTableHead>
        <PortalTableTh className="w-14">#</PortalTableTh>
        <PortalTableTh>Standard Name</PortalTableTh>
        <PortalTableTh>Resource Standard Type</PortalTableTh>
        <PortalTableTh align="center">File</PortalTableTh>
        <PortalTableTh align="center">Status</PortalTableTh>
        <PortalTableTh align="center">Actions</PortalTableTh>
      </PortalTableHead>
      <tbody>
        {rows.length === 0 ? (
          <PortalTableEmptyRow colSpan={6} message="No standards found matching your search." />
        ) : (
          rows.map((row, index) => (
            <PortalTableRow key={row.id}>
              <PortalTableIndexCell index={startIndex + index} />
              <PortalTableCell className="font-semibold text-[#1C1C1E] dark:text-gray-100">
                <span className="block whitespace-normal break-words">{row.name}</span>
              </PortalTableCell>
              <PortalTableCell>
                <span
                  className={cn(
                    "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium",
                    standardTypeBadgeClass(row.resourceStandardType)
                  )}
                >
                  {row.resourceStandardType}
                </span>
              </PortalTableCell>
              <PortalTableCell align="center">
                {row.pdfFilename ? (
                  <TableIconButton
                    icon={FileText}
                    label="View file"
                    className="border-[#15803D]/25 bg-[#DCFCE7] text-[#15803D] hover:border-[#15803D]/40 hover:bg-[#BBF7D0] dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400"
                    onClick={() => onViewFile(row)}
                  />
                ) : (
                  <span className="text-xs text-[#8E8E93]">—</span>
                )}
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
                  showView={!!row.pdfFilename}
                  showEdit={!!onEdit}
                  showDelete={!!onDelete}
                  onView={row.pdfFilename ? () => onViewFile(row) : undefined}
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
