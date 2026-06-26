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
} from "@/components/portal/portal-table";
import { type BannerImageSource } from "@/lib/bannerApi";
import { normalizeBannerDescriptionHtmlForDisplay } from "@/lib/bannerDescriptionHtml";

function htmlToText(html: string): string {
  const s = String(html ?? "");
  if (!s) return "";
  if (!/[<>]/.test(s)) return s;
  try {
    const doc = new DOMParser().parseFromString(s, "text/html");
    return (doc.body?.textContent ?? "").replace(/\s+/g, " ").trim();
  } catch {
    return s.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  }
}

export type BannerRow = {
  id: string;
  imageUrl: string;
  imageSource?: BannerImageSource;
  targetUrl: string;
  heading: string;
  description: string;
  sequenceNumber?: number;
  listNumber?: number;
  createdAt?: number;
  buttonText?: string;
  desktopImageUrl?: string;
  status: boolean;
};

type SortDir = "asc" | "desc" | null;

type BannersCategoryTableProps = {
  rows: BannerRow[];
  startIndex?: number;
  onView: (row: BannerRow) => void;
  onEdit?: (row: BannerRow) => void;
  onToggleStatus?: (row: BannerRow) => void;
  onDelete?: (row: BannerRow) => void;
  sortDir?: SortDir;
  onSortChange?: (dir: SortDir) => void;
};

export function BannersCategoryTable({
  rows,
  startIndex = 0,
  onView,
  onEdit,
  onToggleStatus,
  onDelete,
  sortDir = null,
  onSortChange,
}: BannersCategoryTableProps) {
  const [readMore, setReadMore] = React.useState<{
    title: string;
    descriptionHtml: string;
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
              aria-label="Banner description"
              className="w-full max-w-lg rounded-xl border border-gray-200 bg-white shadow-xl dark:border-gray-800 dark:bg-gray-900"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3 border-b border-gray-100 px-4 py-3 dark:border-gray-800">
                <div className="min-w-0">
                  <h3 className="break-words text-base font-semibold text-gray-900 [overflow-wrap:anywhere] dark:text-gray-100">
                    {readMore.title}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Banner Description</p>
                </div>
                <button
                  type="button"
                  onClick={() => setReadMore(null)}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-200"
                  aria-label="Close"
                >
                  ×
                </button>
              </div>
              <div className="max-h-[70vh] overflow-y-auto px-4 py-3">
                <div
                  className="prose prose-sm max-w-none break-words text-gray-700 dark:prose-invert dark:text-gray-200 [&_a]:font-semibold [&_a]:text-blue-600 [&_a]:no-underline hover:[&_a]:underline hover:[&_a]:text-blue-700 dark:[&_a]:text-blue-400 dark:hover:[&_a]:text-blue-300"
                  dangerouslySetInnerHTML={{
                    __html: normalizeBannerDescriptionHtmlForDisplay(readMore.descriptionHtml),
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      ) : null}
      <PortalTableWrap minWidth="980px">
        <PortalTableHead>
          <PortalTableTh className="w-14">#</PortalTableTh>
          <PortalTableTh className="w-20">Image</PortalTableTh>
          <PortalTableTh>
            <button
              type="button"
              onClick={toggleSort}
              className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#1C1C1E] transition-colors hover:text-[#15803D] dark:text-gray-100 dark:hover:text-emerald-400"
            >
              Heading
              {sortDir === null ? <ArrowUpDown className="h-3.5 w-3.5" /> : null}
              {sortDir === "asc" ? <ArrowUp className="h-3.5 w-3.5 text-[#15803D]" /> : null}
              {sortDir === "desc" ? <ArrowDown className="h-3.5 w-3.5 text-[#15803D]" /> : null}
            </button>
          </PortalTableTh>
          <PortalTableTh>Banner Description</PortalTableTh>
          <PortalTableTh align="center">Status</PortalTableTh>
          <PortalTableTh align="center">Actions</PortalTableTh>
        </PortalTableHead>
        <tbody>
          {rows.length === 0 ? (
            <PortalTableEmptyRow colSpan={6} message="No banners found." />
          ) : (
            rows.map((row, index) => (
              <PortalTableRow key={row.id}>
                <PortalTableIndexCell index={startIndex + index} />
                <PortalTableCell>
                  <CategoryImageCell
                    name={row.heading || "Banner"}
                    imageUrl={row.imageUrl}
                    size="md"
                  />
                </PortalTableCell>
                <PortalTableCell className="font-medium text-[#1C1C1E] dark:text-gray-100">
                  <span className="block whitespace-normal break-words">{row.heading}</span>
                </PortalTableCell>
                <PortalTableCell className="max-w-xs text-[#8E8E93] dark:text-gray-400">
                  <ClampedReadMoreCell
                    className="min-w-0 max-w-[520px] [&_button]:font-medium [&_button]:text-[#15803D] [&_button]:hover:underline dark:[&_button]:text-emerald-400"
                    text={htmlToText(row.description)}
                    textClassName="text-[14px] text-[#8E8E93] dark:text-gray-400"
                    onReadMore={() =>
                      setReadMore({
                        title: row.heading || "Banner",
                        descriptionHtml: String(row.description ?? ""),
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
                    showView
                    showEdit={!!onEdit}
                    showDelete={!!onDelete}
                    onView={() => onView(row)}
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
