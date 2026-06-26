"use client";

import * as React from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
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

export type SubscriberStatus = "active" | "inactive";

export type SubscriberRow = {
  id: string;
  email: string;
  subscribeFor: string;
  createdDate: string;
  status: SubscriberStatus;
};

type SortKey = "email" | "subscribeFor" | "createdDate" | null;
type SortDir = "asc" | "desc";

function toDmy(value: string) {
  const v = String(value ?? "").trim();
  if (!v) return "—";
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : new Date(v).toISOString().slice(0, 10);
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return v;
  return `${m[3]}-${m[2]}-${m[1]}`;
}

type SubscribersCategoryTableProps = {
  subscribers: SubscriberRow[];
  startIndex?: number;
  sortKey?: SortKey;
  sortDir?: SortDir;
  onSortChange?: (next: { key: SortKey; dir: SortDir }) => void;
};

const mutedTextClass = "text-[#8E8E93] dark:text-gray-400";

export function SubscribersCategoryTable({
  subscribers,
  startIndex = 0,
  sortKey = null,
  sortDir = "asc",
  onSortChange,
}: SubscribersCategoryTableProps) {
  const toggleSort = (key: Exclude<SortKey, null>) => {
    if (!onSortChange) return;
    if (sortKey === key) {
      onSortChange({ key, dir: sortDir === "asc" ? "desc" : "asc" });
      return;
    }
    onSortChange({ key, dir: "asc" });
  };

  const emailSortActive = sortKey === "email";

  return (
    <PortalTableWrap minWidth="800px">
      <PortalTableHead>
        <PortalTableTh className="w-14">#</PortalTableTh>
        <PortalTableTh className="min-w-[240px]">
          <button
            type="button"
            onClick={() => toggleSort("email")}
            className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#1C1C1E] transition-colors hover:text-[#15803D] dark:text-gray-100 dark:hover:text-emerald-400"
          >
            Email
            {!emailSortActive ? <ArrowUpDown className="h-3.5 w-3.5" /> : null}
            {emailSortActive && sortDir === "asc" ? (
              <ArrowUp className="h-3.5 w-3.5 text-[#15803D]" />
            ) : null}
            {emailSortActive && sortDir === "desc" ? (
              <ArrowDown className="h-3.5 w-3.5 text-[#15803D]" />
            ) : null}
          </button>
        </PortalTableTh>
        <PortalTableTh className="min-w-[200px]" onClick={() => toggleSort("subscribeFor")}>
          Subscribed For
        </PortalTableTh>
        <PortalTableTh className="min-w-[140px] whitespace-nowrap" onClick={() => toggleSort("createdDate")}>
          Created Date
        </PortalTableTh>
      </PortalTableHead>
      <tbody>
        {subscribers.length === 0 ? (
          <PortalTableEmptyRow colSpan={4} message="No subscribers found matching your search." />
        ) : (
          subscribers.map((row, index) => (
            <PortalTableRow key={row.id}>
              <PortalTableIndexCell index={startIndex + index} />
              <PortalTableCell className="max-w-md font-medium text-[#1C1C1E] dark:text-gray-100">
                <span className="block whitespace-normal break-all leading-snug" title={row.email}>
                  {row.email}
                </span>
              </PortalTableCell>
              <PortalTableCell className={cn("max-w-md", mutedTextClass)}>
                <span className="block whitespace-normal break-words leading-snug" title={row.subscribeFor}>
                  {row.subscribeFor || "—"}
                </span>
              </PortalTableCell>
              <PortalTableCell className={`whitespace-nowrap ${mutedTextClass}`}>
                {toDmy(row.createdDate)}
              </PortalTableCell>
            </PortalTableRow>
          ))
        )}
      </tbody>
    </PortalTableWrap>
  );
}
