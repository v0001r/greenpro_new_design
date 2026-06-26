"use client";

import { Check, Eye, X } from "lucide-react";
import { TableIconButton } from "@/components/admin/TableIconButton";
import { PortalActionCell } from "@/components/portal/portal-actions";
import { PortalTableEmptyRow } from "@/components/portal/portal-table-empty";
import {
  PortalTableCell,
  PortalTableHead,
  PortalTableIndexCell,
  PortalTableRow,
  PortalTableTh,
  PortalTableWrap,
  portalTableCellMutedClass,
  portalTableNameTextClass,
} from "@/components/portal/portal-table";
import { ClampedReadMoreCell } from "@/components/ui/ClampedReadMoreCell";
import { ProductNameDisplay } from "@/components/ui/ProductNameDisplay";
import type {
  ProductNameChangeRequestRow,
  RequestStatus,
} from "@/lib/productNameChangeRequests";

function statusClassName(status: RequestStatus): string {
  if (status === "approved") return "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300";
  if (status === "rejected") return "bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300";
  return "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200";
}

function formatStatusLabel(status: RequestStatus): string {
  if (status === "approved") return "Approved";
  if (status === "rejected") return "Rejected";
  return "Pending";
}

export type ProductNameChangeRequestsTableProps = {
  rows: ProductNameChangeRequestRow[];
  startIndex?: number;
  loading?: boolean;
  emptyMessage: string;
  busyId?: string | null;
  loadingEoiId?: string | null;
  onViewEoi?: (row: ProductNameChangeRequestRow) => void;
  onApprove?: (row: ProductNameChangeRequestRow) => void;
  onReject?: (row: ProductNameChangeRequestRow) => void;
  onReadReason?: (row: ProductNameChangeRequestRow) => void;
};

export function ProductNameChangeRequestsTable({
  rows,
  startIndex = 0,
  loading = false,
  emptyMessage,
  busyId = null,
  loadingEoiId = null,
  onViewEoi,
  onApprove,
  onReject,
  onReadReason,
}: ProductNameChangeRequestsTableProps) {
  return (
    <PortalTableWrap minWidth="1100px">
      <PortalTableHead>
        <PortalTableTh className="w-14">#</PortalTableTh>
        <PortalTableTh className="min-w-[120px]">URN</PortalTableTh>
        <PortalTableTh className="min-w-[100px]">EOI No</PortalTableTh>
        <PortalTableTh className="min-w-[160px]">Current Name</PortalTableTh>
        <PortalTableTh className="min-w-[160px]">Requested Name</PortalTableTh>
        <PortalTableTh className="min-w-[200px]">Reason</PortalTableTh>
        <PortalTableTh align="center" className="min-w-[100px]">
          Status
        </PortalTableTh>
        <PortalTableTh align="center">Actions</PortalTableTh>
      </PortalTableHead>
      <tbody>
        {loading ? (
          <PortalTableEmptyRow colSpan={8} message="Loading requests..." />
        ) : rows.length === 0 ? (
          <PortalTableEmptyRow colSpan={8} message={emptyMessage} />
        ) : (
          rows.map((row, index) => {
            const isPending = row.status === "pending";
            const isBusy = busyId === row.requestId;
            const isLoadingEoi = loadingEoiId === row.requestId;

            return (
              <PortalTableRow key={row.requestId}>
                <PortalTableIndexCell index={startIndex + index} />
                <PortalTableCell className={portalTableCellMutedClass}>
                  <span className={portalTableNameTextClass} title={row.urnNo || undefined}>
                    {row.urnNo || "—"}
                  </span>
                </PortalTableCell>
                <PortalTableCell className={portalTableCellMutedClass}>
                  <span className={portalTableNameTextClass} title={row.eoiNo || undefined}>
                    {row.eoiNo || "—"}
                  </span>
                </PortalTableCell>
                <PortalTableCell className="min-w-0 max-w-xs font-medium text-[#1C1C1E] dark:text-gray-100">
                  <ProductNameDisplay name={row.currentName || "—"} />
                </PortalTableCell>
                <PortalTableCell className="min-w-0 max-w-xs font-medium text-[#1C1C1E] dark:text-gray-100">
                  <ProductNameDisplay name={row.requestedName || "—"} />
                </PortalTableCell>
                <PortalTableCell className={`min-w-0 max-w-md ${portalTableCellMutedClass}`}>
                  <ClampedReadMoreCell
                    text={row.reason || ""}
                    lineClamp={3}
                    textClassName={`text-sm leading-snug ${portalTableCellMutedClass}`}
                    emptyFallback={<span className={portalTableCellMutedClass}>—</span>}
                    onReadMore={() => onReadReason?.(row)}
                  />
                </PortalTableCell>
                <PortalTableCell align="center">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusClassName(row.status)}`}
                  >
                    {formatStatusLabel(row.status)}
                  </span>
                </PortalTableCell>
                <PortalActionCell>
                  <div className="flex items-center justify-center gap-1">
                    {row.urnNo?.trim() && onViewEoi ? (
                      <TableIconButton
                        icon={Eye}
                        label="View EOI details"
                        disabled={isLoadingEoi}
                        className="bg-[#E5E5EA]/80 text-[#007AFF] hover:bg-[#D1D1D6] dark:bg-gray-800 dark:text-blue-400 dark:hover:bg-gray-700"
                        onClick={() => onViewEoi(row)}
                      />
                    ) : null}
                    {isPending && onApprove ? (
                      <TableIconButton
                        icon={Check}
                        label="Approve request"
                        disabled={isBusy}
                        className="bg-[#E8F5E9] text-[#15803D] hover:bg-[#DCFCE7] dark:bg-emerald-950/40 dark:text-emerald-400 dark:hover:bg-emerald-950/60"
                        onClick={() => onApprove(row)}
                      />
                    ) : null}
                    {isPending && onReject ? (
                      <TableIconButton
                        icon={X}
                        label="Reject request"
                        disabled={isBusy}
                        className="bg-[#FFEBEE] text-[#FF3B30] hover:bg-[#FFCDD2] dark:bg-red-950/40 dark:text-red-400 dark:hover:bg-red-950/60"
                        onClick={() => onReject(row)}
                      />
                    ) : null}
                    {!isPending && !row.urnNo?.trim() ? (
                      <span className={portalTableCellMutedClass}>—</span>
                    ) : null}
                  </div>
                </PortalActionCell>
              </PortalTableRow>
            );
          })
        )}
      </tbody>
    </PortalTableWrap>
  );
}
