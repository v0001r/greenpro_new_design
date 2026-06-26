"use client";

import * as React from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Send } from "lucide-react";
import { TableIconButton } from "@/components/admin/TableIconButton";
import { ClampedReadMoreCell } from "@/components/ui/ClampedReadMoreCell";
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
import type { ContactRow } from "@/components/contacts/ContactsTable";

function formatPhoneDisplay(value: unknown): string {
  return String(value ?? "").trim();
}

type SortKey = "name" | "email" | "phone" | null;
type SortDir = "asc" | "desc";

type ContactsCategoryTableProps = {
  rows: ContactRow[];
  startIndex?: number;
  onView?: (row: ContactRow) => void;
  onReply?: (row: ContactRow) => void;
  sortKey?: SortKey;
  sortDir?: SortDir;
  onSortChange?: (next: { key: SortKey; dir: SortDir }) => void;
};

const mutedTextClass = "text-[#8E8E93] dark:text-gray-400";

export function ContactsCategoryTable({
  rows,
  startIndex = 0,
  onView,
  onReply,
  sortKey = null,
  sortDir = "asc",
  onSortChange,
}: ContactsCategoryTableProps) {
  const [messagePopup, setMessagePopup] = React.useState<{
    open: boolean;
    title: string;
    message: string;
  }>({ open: false, title: "", message: "" });

  React.useEffect(() => {
    if (!messagePopup.open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMessagePopup({ open: false, title: "", message: "" });
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [messagePopup.open]);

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
    <>
      {messagePopup.open ? (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Full message"
          onClick={() => setMessagePopup({ open: false, title: "", message: "" })}
        >
          <div
            className="w-full max-w-2xl rounded-xl border border-gray-200 bg-white shadow-xl dark:border-gray-800 dark:bg-gray-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-4 py-3 dark:border-gray-800">
              <p className="truncate text-sm font-semibold text-[#1C1C1E] dark:text-gray-100">
                {messagePopup.title || "Message"}
              </p>
              <button
                type="button"
                className="inline-flex h-9 w-9 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-200"
                aria-label="Close"
                onClick={() => setMessagePopup({ open: false, title: "", message: "" })}
              >
                ×
              </button>
            </div>
            <div className="max-h-[70vh] overflow-y-auto p-4">
              <p className="whitespace-pre-wrap break-words text-sm text-[#1C1C1E] dark:text-gray-200">
                {messagePopup.message}
              </p>
            </div>
          </div>
        </div>
      ) : null}
      <PortalTableWrap minWidth="960px">
        <PortalTableHead>
          <PortalTableTh className="w-14">#</PortalTableTh>
          <PortalTableTh className="min-w-[160px]">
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
          <PortalTableTh className="min-w-[200px]" onClick={() => toggleSort("email")}>
            Email
          </PortalTableTh>
          <PortalTableTh align="center" className="min-w-[140px]" onClick={() => toggleSort("phone")}>
            Phone No
          </PortalTableTh>
          <PortalTableTh className="min-w-[280px]">Message</PortalTableTh>
          <PortalTableTh align="center">Actions</PortalTableTh>
        </PortalTableHead>
        <tbody>
          {rows.length === 0 ? (
            <PortalTableEmptyRow colSpan={6} message="No contacts match your search." />
          ) : (
            rows.map((row, index) => (
              <PortalTableRow key={row.id}>
                <PortalTableIndexCell index={startIndex + index} />
                <PortalTableCell className="max-w-md font-medium text-[#1C1C1E] dark:text-gray-100">
                  <span className="block whitespace-normal break-words leading-snug" title={row.name}>
                    {row.name}
                  </span>
                </PortalTableCell>
                <PortalTableCell className={mutedTextClass}>
                  <span className="block whitespace-normal break-all" title={row.email}>
                    {row.email || "—"}
                  </span>
                </PortalTableCell>
                <PortalTableCell align="center" className={`whitespace-nowrap ${mutedTextClass}`}>
                  {formatPhoneDisplay(row.phone) || "—"}
                </PortalTableCell>
                <PortalTableCell className={`min-w-0 max-w-lg ${mutedTextClass}`}>
                  <ClampedReadMoreCell
                    text={row.message}
                    lineClamp={3}
                    textClassName={`text-sm leading-snug ${mutedTextClass}`}
                    emptyFallback={<span className={mutedTextClass}>—</span>}
                    onReadMore={() =>
                      setMessagePopup({
                        open: true,
                        title: `${row.name} • Message`,
                        message: row.message,
                      })
                    }
                  />
                </PortalTableCell>
                <PortalActionCell>
                  <div className="flex items-center justify-center gap-1">
                    <PortalRowActions
                      showView={!!onView}
                      showEdit={false}
                      showDelete={false}
                      onView={onView ? () => onView(row) : undefined}
                    />
                    {onReply ? (
                      <TableIconButton
                        icon={Send}
                        label="Reply"
                        className="bg-[#E8F5E9] text-[#15803D] hover:bg-[#DCFCE7] dark:bg-emerald-950/40 dark:text-emerald-400 dark:hover:bg-emerald-950/60"
                        onClick={() => onReply(row)}
                      />
                    ) : null}
                  </div>
                </PortalActionCell>
              </PortalTableRow>
            ))
          )}
        </tbody>
      </PortalTableWrap>
    </>
  );
}
