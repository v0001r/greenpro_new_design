"use client";

import { useEffect, useState, type ReactNode } from "react";
import * as ReactDOM from "react-dom";
import { FiX } from "react-icons/fi";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { formatUrnSiteVisitDate, type UrnSiteVisit } from "@/lib/urnSiteVisits";

function DrawerPortal({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return ReactDOM.createPortal(children, document.body);
}

const labelClass = "block text-sm font-medium text-gray-700 dark:text-gray-300";
const valueClass =
  "mt-0.5 flex min-h-10 items-center rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-800/50 dark:text-gray-100";
const valueWrapClass =
  "mt-0.5 min-h-10 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 whitespace-normal break-words [overflow-wrap:anywhere] dark:border-gray-700 dark:bg-gray-800/50 dark:text-gray-100";

function isEmpty(val: ReactNode): boolean {
  if (val == null) return true;
  if (typeof val === "string") return val.trim() === "";
  return false;
}

function Field({
  label,
  value,
  wrap = false,
}: {
  label: string;
  value: ReactNode;
  wrap?: boolean;
}) {
  const displayValue = isEmpty(value) ? "—" : value;
  return (
    <div className="space-y-0.5">
      <div className={labelClass}>{label}</div>
      <div className={wrap ? valueWrapClass : valueClass}>{displayValue}</div>
    </div>
  );
}

export type UrnSiteVisitViewDrawerProps = {
  open: boolean;
  visit: UrnSiteVisit | null;
  onClose: () => void;
};

export function UrnSiteVisitViewDrawer({ open, visit, onClose }: UrnSiteVisitViewDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const mainEl = document.getElementById("dashboard-main-scroll");
    const originalBody = document.body.style.overflow;
    const originalHtml = document.documentElement.style.overflow;
    const originalMain = mainEl?.style.overflow ?? "";
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    if (mainEl) mainEl.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalBody;
      document.documentElement.style.overflow = originalHtml;
      if (mainEl) mainEl.style.overflow = originalMain;
    };
  }, [open]);

  const address = visit
    ? [visit.addressLine1, visit.addressLine2].filter(Boolean).join(", ")
    : "";

  return (
    <DrawerPortal>
      <div
        className={cn("fixed inset-0 z-50", open ? "pointer-events-auto" : "pointer-events-none")}
        aria-hidden={!open}
      >
        <div
          className={cn(
            "absolute inset-0 bg-black/50 transition-opacity duration-300",
            open ? "opacity-100" : "opacity-0"
          )}
          onClick={onClose}
        />
        <aside
          className={cn(
            "absolute right-0 top-0 flex h-full w-full flex-col border-l border-gray-200 bg-white shadow-xl transition-transform duration-300 ease-in-out dark:border-gray-800 dark:bg-gray-900 sm:w-[640px]",
            open ? "translate-x-0" : "translate-x-full"
          )}
          role="dialog"
          aria-modal="true"
          aria-label="Site visit details"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3 dark:border-gray-800">
            <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200">Site visit details</h2>
            <Button variant="icon" aria-label="Close" onClick={onClose}>
              <FiX size={18} />
            </Button>
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            {visit ? (
              <div className="space-y-6">
                <section>
                  <h3 className="mb-4 text-base font-semibold text-gray-800 dark:text-gray-200">
                    Location
                  </h3>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field label="Plant name" value={visit.name} />
                    <Field label="City" value={visit.city} />
                    <Field label="State" value={visit.state} />
                    <Field label="Country" value={visit.country} />
                    <div className="sm:col-span-2">
                      <Field label="Address" value={address} />
                    </div>
                  </div>
                </section>

                <section>
                  <h3 className="mb-4 text-base font-semibold text-gray-800 dark:text-gray-200">
                    Audit
                  </h3>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field label="Audit type" value={visit.auditType} />
                    <Field
                      label="Audit scheduled on"
                      value={formatUrnSiteVisitDate(visit.auditConductedOn)}
                    />
                    <div className="sm:col-span-2">
                      <Field label="Conducted by" value={visit.conductedBy} wrap />
                    </div>
                  </div>
                </section>
              </div>
            ) : null}
          </div>

          <div className="border-t border-gray-100 px-4 py-4 dark:border-gray-800">
            <div className="flex justify-end">
              <Button type="button" variant="outline" onClick={onClose}>
                Close
              </Button>
            </div>
          </div>
        </aside>
      </div>
    </DrawerPortal>
  );
}
