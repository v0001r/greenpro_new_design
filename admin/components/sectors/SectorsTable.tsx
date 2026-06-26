"use client";

import * as React from "react";
import { CategoryStatusSwitch } from "@/components/admin/CategoryStatusSwitch";
import { ClampedReadMoreCell } from "@/components/ui/ClampedReadMoreCell";
import { PortalActionCell, PortalRowActions, PortalStatusCell } from "@/components/portal/portal-actions";
import { PortalTableEmptyRow } from "@/components/portal/portal-table-empty";
import {
  PortalTableCell,
  PortalTableHead,
  PortalTableTh,
  PortalTableWrap,
} from "@/components/portal/portal-table";

export type SectorRow = {
  id: string;
  sectorId: number;
  name: string;
  description?: string;
  status: boolean;
};

export type SectorsSortKey = "index" | "name" | "status" | null;
export type SectorsSortDir = "asc" | "desc";

type SectorsTableProps = {
  sectors: SectorRow[];
  onToggleStatus?: (row: SectorRow) => void;
  onDelete?: (row: SectorRow) => void;
  onEdit?: (row: SectorRow) => void;
  startIndex?: number;
};

export function SectorsTable({
  sectors,
  onToggleStatus,
  onDelete,
  onEdit,
  startIndex = 0,
}: SectorsTableProps) {
  const [readMore, setReadMore] = React.useState<{
    title: string;
    description: string;
  } | null>(null);

  React.useEffect(() => {
    if (!readMore) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setReadMore(null);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [readMore]);

  return (
    <>
      {readMore ? (
        <div className="fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setReadMore(null)}
            aria-hidden
          />
          <div className="absolute inset-0 flex items-center justify-center p-4">
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Sector description"
              className="w-full max-w-md rounded-[16px] border border-black/[0.06] bg-white shadow-[0_12px_48px_rgba(0,0,0,0.14)] dark:border-gray-800 dark:bg-gray-900"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3 border-b border-gray-100 px-4 py-3 dark:border-gray-800">
                <div className="min-w-0 flex-1 pr-2">
                  <h3 className="break-words text-base font-semibold text-gray-900 [overflow-wrap:anywhere] dark:text-gray-100">
                    {readMore.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">Description</p>
                </div>
                <button
                  type="button"
                  onClick={() => setReadMore(null)}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-200"
                  aria-label="Close"
                >
                  ×
                </button>
              </div>
              <div className="max-h-[70vh] overflow-y-auto px-4 py-3">
                <p className="whitespace-pre-wrap break-words text-[14px] leading-relaxed text-[#1C1C1E] dark:text-gray-100">
                  {readMore.description}
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <PortalTableWrap minWidth="760px">
        <PortalTableHead>
          <PortalTableTh className="w-14">#</PortalTableTh>
          <PortalTableTh>Name</PortalTableTh>
          <PortalTableTh className="min-w-[220px]">Description</PortalTableTh>
          <PortalTableTh align="center">Status</PortalTableTh>
          <PortalTableTh align="center">Actions</PortalTableTh>
        </PortalTableHead>
        <tbody>
          {sectors.length === 0 ? (
            <PortalTableEmptyRow colSpan={5} message="No sectors found matching your search." />
          ) : (
            sectors.map((row, index) => (
              <tr
                key={row.id}
                className="category-table-row group isolate border-b border-black/[0.04] last:border-0 dark:border-gray-800"
              >
                <PortalTableCell className="text-[13px] font-semibold tabular-nums text-[#1C1C1E] dark:text-gray-100">
                  {String(startIndex + index + 1).padStart(2, "0")}
                </PortalTableCell>
                <PortalTableCell className="font-semibold text-[#1C1C1E] dark:text-gray-100">
                  <span className="block whitespace-normal break-words">{row.name}</span>
                </PortalTableCell>
                <PortalTableCell className="min-w-0 max-w-md align-top">
                  <ClampedReadMoreCell
                    text={String(row.description ?? "")}
                    textClassName="text-[14px] leading-snug text-[#8E8E93] dark:text-gray-400"
                    lineClamp={2}
                    onReadMore={() =>
                      setReadMore({
                        title: row.name,
                        description: String(row.description ?? "").trim(),
                      })
                    }
                  />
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
                    showView={false}
                    showEdit={!!onEdit}
                    showDelete={!!onDelete}
                    onEdit={() => onEdit?.(row)}
                    onDelete={() => onDelete?.(row)}
                  />
                </PortalActionCell>
              </tr>
            ))
          )}
        </tbody>
      </PortalTableWrap>
    </>
  );
}
