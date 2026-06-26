import { Fragment, useState } from "react";
import {
  ChevronRight,
  FileText,
  Eye,
  Pencil,
  Trash2,
  Play,
} from "lucide-react";
import { StatusBadge } from "@/components/ui/status-badge";
import { TableIconButton } from "@/components/admin/table-icon-button";
import { cn } from "@/lib/utils";
import { motionClass } from "@/lib/motion-presets";
import { portalIos } from "@/lib/portal-ui-classes";

import type { UncertifiedManufacturer } from "@/lib/domain-data";

export type {
  UncertifiedEOI,
  UncertifiedURN,
  UncertifiedManufacturer,
} from "@/lib/domain-data";

const urnStatusVariant: Record<string, "warning" | "success" | "default"> = {
  Pending: "warning",
  Submitted: "success",
  Active: "success",
  Inactive: "default",
};

const eoiStatusVariant: Record<string, "warning" | "success" | "destructive" | "default"> = {
  Pending: "warning",
  Submitted: "success",
  Approved: "success",
  Rejected: "destructive",
};

function urnKey(manufacturerId: string, urn: string) {
  return `${manufacturerId}::${urn}`;
}

interface UncertifiedProductsAccordionProps {
  manufacturers: UncertifiedManufacturer[];
  onViewUrn?: (urn: string) => void;
  onViewEoi?: (urn: string, eoiId: string) => void;
  onEditEoi?: (urn: string, eoiId: string) => void;
  onDeleteEoi?: (urn: string, eoiId: string) => void;
}

export function UncertifiedProductsAccordion({
  manufacturers,
  onViewUrn,
  onViewEoi,
  onEditEoi,
  onDeleteEoi,
}: UncertifiedProductsAccordionProps) {
  const [openManufacturers, setOpenManufacturers] = useState<Set<string>>(() => {
    const first = manufacturers[0]?.id;
    return first ? new Set([first]) : new Set();
  });
  const [openUrns, setOpenUrns] = useState<Set<string>>(() => {
    const first = manufacturers[0];
    const firstUrn = first?.urns[0]?.urn;
    if (first && firstUrn) return new Set([urnKey(first.id, firstUrn)]);
    return new Set();
  });

  const toggleManufacturer = (id: string) => {
    setOpenManufacturers((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleUrn = (manufacturerId: string, urn: string) => {
    const key = urnKey(manufacturerId, urn);
    setOpenUrns((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  if (manufacturers.length === 0) {
    return (
      <div className={cn("px-5 py-14 text-center", portalIos.footnote)}>
        No products found matching your search.
      </div>
    );
  }

  return (
    <div className="space-y-2 px-4 pb-4 pt-1">
      {manufacturers.map((mfr) => {
        const mfrOpen = openManufacturers.has(mfr.id);
        const totalEois = mfr.urns.reduce((sum, u) => sum + u.eois.length, 0);

        return (
          <div key={mfr.id} className="ios-inset-group">
            <button
              type="button"
              onClick={() => toggleManufacturer(mfr.id)}
              className={cn(
                "flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors duration-150",
                mfrOpen ? "bg-black/[0.02]" : "hover:bg-black/[0.02]"
              )}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className={cn(
                    motionClass.chevron,
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-[#E5E5EA] text-[#8E8E93]",
                    mfrOpen && motionClass.chevronOpen
                  )}
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </span>
                <span className="truncate text-[15px] font-semibold text-[#1C1C1E]">
                  {mfr.name}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-3 text-[13px]">
                <span className={portalIos.secondary}>
                  URNs <span className="font-semibold text-[#1C1C1E]">{mfr.urns.length}</span>
                </span>
                <span className="rounded-md bg-[#E8F5E9] px-2 py-0.5 text-[11px] font-semibold text-[#15803D]">
                  {totalEois} EOIs
                </span>
              </div>
            </button>

            <div className={cn(motionClass.collapse, mfrOpen && motionClass.collapseOpen)}>
              <div className={motionClass.collapseInner}>
                <div className="collapse-fade border-t border-black/[0.06] bg-[#F2F2F7]/60 px-3 py-3">
                  <div className="overflow-x-auto rounded-[12px] bg-white ring-1 ring-black/[0.04]">
                    <table className="portal-table w-full min-w-[640px] border-collapse">
                      <thead>
                        <tr className="border-b border-black/[0.06] bg-[#FAFAFB]">
                          <th className="w-10" />
                          <th>URN</th>
                          <th className="text-center">TOTAL EOI</th>
                          <th>STATUS</th>
                          <th>CREATED</th>
                          <th className="text-center">ACTIONS</th>
                        </tr>
                      </thead>
                      <tbody>
                        {mfr.urns.map((urnRecord) => {
                          const key = urnKey(mfr.id, urnRecord.urn);
                          const urnOpen = openUrns.has(key);

                          return (
                            <Fragment key={key}>
                              <tr
                                className={cn(
                                  "portal-table-row cursor-pointer border-b border-black/[0.04]",
                                  urnOpen && "bg-[#F0FDF4]/50"
                                )}
                                onClick={() => toggleUrn(mfr.id, urnRecord.urn)}
                              >
                                <td className="text-center">
                                  <span
                                    className={cn(
                                      motionClass.chevron,
                                      "inline-flex text-[#15803D]",
                                      urnOpen && motionClass.chevronOpen
                                    )}
                                  >
                                    <ChevronRight className="h-4 w-4" />
                                  </span>
                                </td>
                                <td>
                                    <span className="font-mono text-[14px] font-medium text-[#15803D]">
                                      {urnRecord.urn}
                                    </span>
                                </td>
                                <td className="text-center">
                                    <span className="inline-flex min-w-[1.5rem] items-center justify-center rounded-md bg-[#E8F5E9] px-1.5 py-0.5 text-[11px] font-semibold text-[#15803D] tabular-nums">
                                      {urnRecord.eois.length}
                                    </span>
                                </td>
                                <td>
                                  <StatusBadge variant={urnStatusVariant[urnRecord.status]}>
                                    {urnRecord.status}
                                  </StatusBadge>
                                </td>
                                <td className="text-sm text-[#6B7280] whitespace-nowrap">
                                  {urnRecord.createdDate}
                                </td>
                                <td className="text-center" onClick={(e) => e.stopPropagation()}>
                                    <TableIconButton
                                      icon={Play}
                                      label="Open URN"
                                      className="bg-[#E5E5EA]/80 text-[#5856D6] hover:bg-[#D1D1D6]"
                                      onClick={() => onViewUrn?.(urnRecord.urn)}
                                    />
                                </td>
                              </tr>

                              {urnOpen && (
                                <tr>
                                  <td colSpan={6} className="p-0 border-b border-black/[0.04]">
                                    <div className="motion-fade-in mx-2 mb-2 mt-1 overflow-hidden rounded-[12px] bg-[#F2F2F7] ring-1 ring-black/[0.04]">
                                      <div className="flex items-center gap-2 border-b border-black/[0.05] bg-white/80 px-4 py-2.5">
                                        <FileText className="h-4 w-4 text-[#15803D]" />
                                        <span className="text-sm font-medium text-[#111827]">
                                          {urnRecord.eois.length} EOI
                                          {urnRecord.eois.length === 1 ? "" : "s"} under this URN
                                        </span>
                                      </div>
                                      <div className="overflow-x-auto">
                                        <table className="portal-table w-full min-w-[720px] border-collapse">
                                          <thead>
                                            <tr className="border-b border-black/[0.06] bg-white/90">
                                              <th>EOI NO.</th>
                                              <th>CLIENT</th>
                                              <th>PRODUCT / CATEGORY</th>
                                              <th>DATE</th>
                                              <th>STATUS</th>
                                              <th className="text-center">ACTIONS</th>
                                            </tr>
                                          </thead>
                                          <tbody>
                                            {urnRecord.eois.map((eoi) => (
                                              <tr
                                                key={eoi.id}
                                                className="portal-table-row border-b border-black/[0.04] last:border-0 bg-white"
                                              >
                                                <td>
                                                  <div className="text-sm font-mono font-semibold text-[#111827]">
                                                    {eoi.eoiNumber}
                                                  </div>
                                                  <div className="mt-0.5 text-[11px] text-[#9CA3AF]">
                                                    {mfr.name}
                                                  </div>
                                                </td>
                                                <td className="text-sm text-[#111827]">
                                                  {eoi.clientName}
                                                </td>
                                                <td>
                                                  <div className="text-sm font-medium text-[#111827]">
                                                    {eoi.product}
                                                  </div>
                                                  <div className="text-xs text-[#6B7280]">
                                                    {eoi.category}
                                                  </div>
                                                  <div className="mt-1 font-mono text-[11px] text-[#15803D]">
                                                    {urnRecord.urn}
                                                  </div>
                                                </td>
                                                <td className="text-sm text-[#6B7280] whitespace-nowrap">
                                                  {eoi.date}
                                                </td>
                                                <td>
                                                  <StatusBadge
                                                    variant={eoiStatusVariant[eoi.status]}
                                                  >
                                                    {eoi.status}
                                                  </StatusBadge>
                                                </td>
                                                <td>
                                                  <div
                                                    className="flex items-center justify-center gap-1.5"
                                                    onClick={(e) => e.stopPropagation()}
                                                  >
                                                        <TableIconButton
                                                          icon={Eye}
                                                          label="View product"
                                                          className="bg-[#E5E5EA]/80 text-[#007AFF] hover:bg-[#D1D1D6]"
                                                          onClick={() =>
                                                            onViewEoi?.(urnRecord.urn, eoi.id)
                                                          }
                                                        />
                                                        <TableIconButton
                                                          icon={Pencil}
                                                          label="Edit product"
                                                          className="bg-[#E8F5E9] text-[#15803D] hover:bg-[#DCFCE7]"
                                                          onClick={() =>
                                                            onEditEoi?.(urnRecord.urn, eoi.id)
                                                          }
                                                        />
                                                        <TableIconButton
                                                          icon={Trash2}
                                                          label="Delete product"
                                                          className="bg-[#FFEBEE] text-[#FF3B30] hover:bg-[#FFCDD2]"
                                                          onClick={() =>
                                                            onDeleteEoi?.(urnRecord.urn, eoi.id)
                                                          }
                                                        />
                                                  </div>
                                                </td>
                                              </tr>
                                            ))}
                                          </tbody>
                                        </table>
                                      </div>
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </Fragment>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
