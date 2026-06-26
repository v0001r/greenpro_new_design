"use client";

import { CategoryImageCell } from "@/components/admin/CategoryImageCell";
import { CategoryStatusSwitch } from "@/components/admin/CategoryStatusSwitch";
import { PortalActionCell, PortalRowActions, PortalStatusCell } from "@/components/portal/portal-actions";
import { PortalTableEmptyRow } from "@/components/portal/portal-table-empty";
import {
  PortalTableCell,
  PortalTableHead,
  PortalTableTh,
  PortalTableWrap,
  portalTableNameTextClass,
} from "@/components/portal/portal-table";
import { getPublicApiBaseUrl } from "@/lib/api";
import { isManufacturerVendorActive, type ManufacturerRecord } from "@/lib/manufacturerApi";

function initialsFromName(name: string) {
  const parts = String(name ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return "";
  const init =
    parts.length === 1
      ? parts[0].slice(0, 3)
      : `${parts[0][0] ?? ""}${parts[1][0] ?? ""}${parts[2]?.[0] ?? ""}`;
  return init.toUpperCase().slice(0, 5);
}

function resolveManufacturerImageUrl(rawPath: string | undefined): string | null {
  const value = String(rawPath ?? "").trim();
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) return value;
  const base = getPublicApiBaseUrl().replace(/\/+$/, "");
  if (!base) return null;
  if (value.startsWith("/")) return `${base}${value}`;
  if (value.startsWith("uploads/")) return `${base}/${value}`;
  return `${base}/uploads/${value}`;
}

function getManufacturerInitial(m: ManufacturerRecord): string {
  return (
    (m.manufacturerInitial && String(m.manufacturerInitial).trim()) ||
    initialsFromName(m.manufacturerName)
  );
}

export function ManufacturersTable({
  manufacturers,
  startIndex = 0,
  onToggleStatus,
  onEdit,
  onDelete,
  showDelete = true,
  emptyMessage = "No manufacturers found matching your search.",
}: {
  manufacturers: ManufacturerRecord[];
  startIndex?: number;
  onToggleStatus?: (m: ManufacturerRecord) => void;
  onEdit?: (m: ManufacturerRecord) => void;
  onDelete?: (m: ManufacturerRecord) => void;
  showDelete?: boolean;
  emptyMessage?: string;
}) {
  return (
    <PortalTableWrap minWidth="900px">
      <PortalTableHead>
        <PortalTableTh className="w-14">#</PortalTableTh>
        <PortalTableTh className="w-20">Image</PortalTableTh>
        <PortalTableTh>Manufacturer ID</PortalTableTh>
        <PortalTableTh>Name</PortalTableTh>
        <PortalTableTh className="w-28">Initial</PortalTableTh>
        <PortalTableTh align="center">Status</PortalTableTh>
        <PortalTableTh align="center">Actions</PortalTableTh>
      </PortalTableHead>
      <tbody>
        {manufacturers.length === 0 ? (
          <PortalTableEmptyRow colSpan={7} message={emptyMessage} />
        ) : (
          manufacturers.map((m, idx) => {
            const initial = getManufacturerInitial(m);
            const active = isManufacturerVendorActive(m);
            const manufacturerImageUrl = resolveManufacturerImageUrl(m.manufacturerImage);
            const avatarLetters = (initial || m.manufacturerName || "?").slice(0, 2).toUpperCase();

            return (
              <tr
                key={m._id}
                className="category-table-row group isolate border-b border-black/[0.04] last:border-0 dark:border-gray-800"
              >
                <PortalTableCell className="text-[13px] font-semibold tabular-nums text-[#1C1C1E] dark:text-gray-100">
                  {String(startIndex + idx + 1).padStart(2, "0")}
                </PortalTableCell>
                <PortalTableCell>
                  <CategoryImageCell
                    name={m.manufacturerName}
                    imageUrl={manufacturerImageUrl}
                    initialsOverride={avatarLetters}
                    size="md"
                  />
                </PortalTableCell>
                <PortalTableCell>
                  <span className="font-mono text-sm font-medium text-[#111827] dark:text-gray-100">
                    {m.gpInternalId?.trim() ? (
                      m.gpInternalId
                    ) : (
                      <span className="italic text-[#9CA3AF]">Pending</span>
                    )}
                  </span>
                </PortalTableCell>
                <PortalTableCell className="min-w-[140px] max-w-md text-sm font-semibold text-[#111827] dark:text-gray-100">
                  <span className={portalTableNameTextClass}>{m.manufacturerName}</span>
                </PortalTableCell>
                <PortalTableCell>
                  <span className="inline-flex h-7 items-center justify-center rounded-md border border-black/[0.06] bg-[#FAFAFA] px-2.5 font-mono text-xs font-semibold text-[#6B7280] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
                    {initial || "—"}
                  </span>
                </PortalTableCell>
                <PortalStatusCell>
                  {onToggleStatus ? (
                    <CategoryStatusSwitch
                      checked={active}
                      onCheckedChange={() => onToggleStatus(m)}
                    />
                  ) : (
                    <span className="text-sm text-[#8E8E93]">-</span>
                  )}
                </PortalStatusCell>
                <PortalActionCell>
                  <PortalRowActions
                    showView={false}
                    showEdit={!!onEdit}
                    showDelete={showDelete && !!onDelete}
                    onEdit={() => onEdit?.(m)}
                    onDelete={() => onDelete?.(m)}
                  />
                </PortalActionCell>
              </tr>
            );
          })
        )}
      </tbody>
    </PortalTableWrap>
  );
}
