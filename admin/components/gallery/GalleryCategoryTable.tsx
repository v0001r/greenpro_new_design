"use client";

import * as React from "react";
import { FiChevronDown, FiChevronUp } from "react-icons/fi";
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

export type GalleryRow = {
  id: string;
  title: string;
  createdOn: string;
  galleryType: string;
  status: "active" | "inactive";
  imageUrl: string | null;
  imageUrls: string[];
};

type SortKey = "title" | null;
type SortDir = "asc" | "desc";

function formatDateToDdMmYyyy(value: string): string {
  const raw = String(value ?? "").trim();
  if (!raw || raw === "—") return "—";

  const ymd = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (ymd) {
    const [, yyyy, mm, dd] = ymd;
    return `${dd}-${mm}-${yyyy}`;
  }

  const dmy = raw.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (dmy) return raw;

  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = String(d.getFullYear());
  return `${dd}-${mm}-${yyyy}`;
}

type GalleryCategoryTableProps = {
  rows: GalleryRow[];
  startIndex?: number;
  sortKey?: SortKey;
  sortDir?: SortDir;
  onSortChange?: (next: { key: SortKey; dir: SortDir }) => void;
  onView?: (row: GalleryRow) => void;
  onEdit?: (row: GalleryRow) => void;
  onDelete?: (row: GalleryRow) => void;
  onToggleStatus?: (row: GalleryRow) => void;
  actionsDisabled?: boolean;
};

const mutedTextClass = "text-[#8E8E93] dark:text-gray-400";

export function GalleryCategoryTable({
  rows,
  startIndex = 0,
  sortKey = null,
  sortDir = "asc",
  onSortChange,
  onView,
  onEdit,
  onDelete,
  onToggleStatus,
  actionsDisabled = false,
}: GalleryCategoryTableProps) {
  const toggleSort = () => {
    if (!onSortChange) return;
    if (sortKey === "title") {
      onSortChange({ key: "title", dir: sortDir === "asc" ? "desc" : "asc" });
      return;
    }
    onSortChange({ key: "title", dir: "asc" });
  };

  const SortChevron = () => (
    <span className="inline-flex shrink-0 text-gray-500 dark:text-gray-400" aria-hidden>
      {sortKey === "title" && sortDir === "asc" ? <FiChevronUp size={16} /> : <FiChevronDown size={16} />}
    </span>
  );

  const SortableHeader = ({ label }: { label: string }) => (
    <span className="inline-flex items-center gap-1.5">
      <span>{label}</span>
      <SortChevron />
    </span>
  );

  return (
    <PortalTableWrap minWidth="900px">
      <PortalTableHead>
        <PortalTableTh className="w-14">#</PortalTableTh>
        <PortalTableTh className="w-20">Image</PortalTableTh>
        <PortalTableTh className="min-w-[220px]" onClick={toggleSort}>
          <SortableHeader label="Title" />
        </PortalTableTh>
        <PortalTableTh className="min-w-[160px]">Gallery Type</PortalTableTh>
        <PortalTableTh className="min-w-[140px] whitespace-nowrap">Date</PortalTableTh>
        <PortalTableTh align="center">Status</PortalTableTh>
        <PortalTableTh align="center">Actions</PortalTableTh>
      </PortalTableHead>
      <tbody>
        {rows.length === 0 ? (
          <PortalTableEmptyRow colSpan={7} message="No gallery records found." />
        ) : (
          rows.map((row, index) => (
            <PortalTableRow key={row.id}>
              <PortalTableIndexCell index={startIndex + index} />
              <PortalTableCell>
                <CategoryImageCell name={row.title || "Gallery"} imageUrl={row.imageUrl} />
              </PortalTableCell>
              <PortalTableCell className="max-w-md font-semibold text-[#1C1C1E] dark:text-gray-100">
                <span className="block min-w-0 whitespace-normal break-words leading-snug">{row.title}</span>
              </PortalTableCell>
              <PortalTableCell className={cn("max-w-md", mutedTextClass)}>
                <span className="block whitespace-normal break-words leading-snug">
                  {row.galleryType || "—"}
                </span>
              </PortalTableCell>
              <PortalTableCell className={`whitespace-nowrap ${mutedTextClass}`}>
                {formatDateToDdMmYyyy(row.createdOn)}
              </PortalTableCell>
              <PortalStatusCell>
                {onToggleStatus ? (
                  <CategoryStatusSwitch
                    checked={row.status === "active"}
                    onCheckedChange={() => onToggleStatus(row)}
                  />
                ) : (
                  <span className="text-sm text-[#8E8E93]">-</span>
                )}
              </PortalStatusCell>
              <PortalActionCell>
                <PortalRowActions
                  disabled={actionsDisabled}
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
