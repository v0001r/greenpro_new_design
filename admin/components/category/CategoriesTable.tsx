"use client";

import * as React from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { CategoryImageCell } from "@/components/admin/CategoryImageCell";
import { CategoryStatusSwitch } from "@/components/admin/CategoryStatusSwitch";
import { ClampedReadMoreCell } from "@/components/ui/ClampedReadMoreCell";
import { PortalActionCell, PortalRowActions, PortalStatusCell } from "@/components/portal/portal-actions";
import { PortalTableEmptyRow } from "@/components/portal/portal-table-empty";
import {
  PortalTableCell,
  PortalTableHead,
  PortalTableIndexCell,
  PortalTableRow,
  PortalTableTh,
  PortalTableWrap,
  portalTableNameTextClass,
} from "@/components/portal/portal-table";
import { cn } from "@/lib/cn";
import { portalIos } from "@/lib/portalUiClasses";

export type CategoryRow = {
  id: string;
  categoryId: number;
  name: string;
  imageUrl?: string | null;
  rawMaterialForms: string[];
  status: boolean;
  sector?: string;
  description?: string;
  productCount?: number;
  vendorCount?: number;
  createdAt?: number;
};

type SortDir = "asc" | "desc" | null;

type CategoriesTableProps = {
  categories: CategoryRow[];
  onToggleStatus?: (row: CategoryRow, next: boolean) => void | Promise<void>;
  onEdit?: (row: CategoryRow) => void;
  onView?: (row: CategoryRow) => void;
  onDelete?: (row: CategoryRow) => void;
  startIndex?: number;
  sortDir?: SortDir;
  onSortChange?: (dir: SortDir) => void;
};

export function CategoriesTable({
  categories,
  onToggleStatus,
  onEdit,
  onView,
  onDelete,
  startIndex = 0,
  sortDir = null,
  onSortChange,
}: CategoriesTableProps) {
  const [readMore, setReadMore] = React.useState<{
    title: string;
    rawMaterialForms: string;
  } | null>(null);

  React.useEffect(() => {
    if (!readMore) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setReadMore(null);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [readMore]);

  const toggleSort = () => {
    if (!onSortChange) return;
    onSortChange(sortDir === null ? "asc" : sortDir === "asc" ? "desc" : null);
  };

  const mutedTextClass = "text-[#8E8E93] dark:text-gray-400";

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
              aria-label="Raw material forms"
              className="w-full max-w-lg rounded-[16px] border border-black/[0.06] bg-white shadow-[0_12px_48px_rgba(0,0,0,0.14)] dark:border-gray-800 dark:bg-gray-900"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3 border-b border-gray-100 px-4 py-3 dark:border-gray-800">
                <div className="min-w-0 flex-1 pr-2">
                  <h3 className="break-words text-base font-semibold text-gray-900 [overflow-wrap:anywhere] dark:text-gray-100">
                    {readMore.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">Raw material forms</p>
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
                  {readMore.rawMaterialForms}
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : null}

    <PortalTableWrap minWidth="800px">
      <PortalTableHead>
        <PortalTableTh className="w-14">#</PortalTableTh>
        <PortalTableTh className="w-20">Image</PortalTableTh>
        <PortalTableTh>
          <button
            type="button"
            onClick={toggleSort}
            className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#1C1C1E] transition-colors hover:text-[#15803D] dark:text-gray-100 dark:hover:text-emerald-400"
          >
            Category name
            {sortDir === null ? <ArrowUpDown className="h-3.5 w-3.5" /> : null}
            {sortDir === "asc" ? <ArrowUp className="h-3.5 w-3.5 text-[#15803D]" /> : null}
            {sortDir === "desc" ? <ArrowDown className="h-3.5 w-3.5 text-[#15803D]" /> : null}
          </button>
        </PortalTableTh>
        <PortalTableTh className="min-w-[220px] max-w-md">Raw material forms</PortalTableTh>
        <PortalTableTh align="center">Status</PortalTableTh>
        <PortalTableTh align="center">Actions</PortalTableTh>
      </PortalTableHead>
      <tbody>
        {categories.length === 0 ? (
          <PortalTableEmptyRow colSpan={6} message="No categories found matching your search." />
        ) : (
          categories.map((row, index) => (
            <PortalTableRow key={row.id}>
              <PortalTableIndexCell index={startIndex + index} />
              <PortalTableCell>
                <CategoryImageCell name={row.name} imageUrl={row.imageUrl} />
              </PortalTableCell>
              <PortalTableCell className="min-w-[140px] max-w-md font-medium text-[#1C1C1E] dark:text-gray-100">
                <span className={portalTableNameTextClass}>{row.name}</span>
              </PortalTableCell>
              <PortalTableCell className={cn("min-w-0 max-w-md align-top", mutedTextClass)}>
                <ClampedReadMoreCell
                  text={row.rawMaterialForms.join(", ")}
                  lineClamp={2}
                  textClassName={`text-[14px] leading-snug ${mutedTextClass}`}
                  emptyFallback={<span className={mutedTextClass}>—</span>}
                  onReadMore={() =>
                    setReadMore({
                      title: row.name,
                      rawMaterialForms: row.rawMaterialForms.join(", "),
                    })
                  }
                />
              </PortalTableCell>
              <PortalStatusCell>
                {onToggleStatus ? (
                  <CategoryStatusSwitch
                    checked={row.status}
                    onCheckedChange={() => onToggleStatus(row, !row.status)}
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
    </>
  );
}

export function CategoriesTableEmptyMessage() {
  return (
    <p className={cn("px-4 py-14 text-center", portalIos.footnote)}>No categories found matching your search.</p>
  );
}
