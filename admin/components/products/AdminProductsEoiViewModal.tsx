"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { FiX } from "react-icons/fi";
import type { UncertifiedEoi, UncertifiedEoiStatus, UncertifiedUrnStatus } from "@/lib/adminProductsList";
import { Button } from "@/components/ui/Button";
import { api } from "@/lib/api";
import { adminProductDetailsByUrnPath } from "@/lib/uncertifiedProductWorkflow";
import { extractEoiDrawerDetails } from "@/lib/urnProductDetailsNormalize";

function StatusPill({ status }: { status: UncertifiedUrnStatus | UncertifiedEoiStatus }) {
  const cls =
    status === "Active" || status === "Approved" || status === "Submitted" || status === "Certified"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
      : status === "Pending"
        ? "bg-amber-50 text-amber-700 border-amber-200"
        : "bg-gray-100 text-gray-600 border-gray-300";
  return (
    <span className={`inline-flex rounded-full border px-2.5 py-1 text-[14px] font-medium ${cls}`}>
      {status}
    </span>
  );
}

const labelClass = "block text-sm font-medium text-gray-700 dark:text-gray-300";
const valueClass =
  "mt-0.5 flex min-h-10 items-center rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-800/50 dark:text-gray-100";
const valueMultilineClass =
  "mt-0.5 min-h-10 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-800/50 dark:text-gray-100 whitespace-pre-wrap";

function isPlaceholderField(value: string | undefined): boolean {
  const v = (value ?? "").trim();
  return !v || v === "-" || v === "—";
}

function isEmpty(val: ReactNode): boolean {
  if (val == null) return true;
  if (typeof val === "string") return isPlaceholderField(val);
  return false;
}

function Field({ label, value }: { label: string; value: ReactNode }) {
  const displayValue = isEmpty(value) ? "—" : value;
  return (
    <div className="space-y-0.5">
      <div className={labelClass}>{label}</div>
      <div className={valueClass}>{displayValue}</div>
    </div>
  );
}

function FieldMultiline({ label, value }: { label: string; value: ReactNode }) {
  const displayValue = isEmpty(value) ? "—" : value;
  return (
    <div className="col-span-2 space-y-0.5">
      <div className={labelClass}>{label}</div>
      <div className={valueMultilineClass}>{displayValue}</div>
    </div>
  );
}

type DetailFromApi = {
  contact: {
    phone: string;
    email: string;
    location: string;
    state: string;
    city: string;
  };
  manufacturerName: string;
  productName: string;
  productDetails: string;
  category: string;
  sector: string;
  clientName: string;
  date: string;
};

function productDetailsByUrnPath(urnNo: string): string {
  return `/products/details/${encodeURIComponent(urnNo.trim())}`;
}

function displayContactField(
  loading: boolean,
  fromDetail: string | undefined,
  fromList: string,
): ReactNode {
  if (loading) return "…";
  const d = (fromDetail ?? "").trim();
  if (!isPlaceholderField(d)) return d;
  const l = (fromList ?? "").trim();
  return isPlaceholderField(l) ? undefined : l;
}

function displayManufacturerField(
  loading: boolean,
  fromDetail: string | undefined,
  fromHierarchy: string | undefined,
): ReactNode {
  const d = (fromDetail ?? "").trim();
  if (!isPlaceholderField(d)) return d;
  const h = (fromHierarchy ?? "").trim();
  if (!isPlaceholderField(h)) return h;
  if (loading) return "…";
  return undefined;
}

function displayDetailField(
  loading: boolean,
  fromDetail: string | undefined,
  fromList: string | undefined,
): ReactNode {
  if (loading) return "…";
  const d = (fromDetail ?? "").trim();
  if (!isPlaceholderField(d)) return d;
  const l = (fromList ?? "").trim();
  return isPlaceholderField(l) ? undefined : l;
}

function drawerDetailsHaveData(details: DetailFromApi): boolean {
  return Boolean(
    details.contact.phone ||
      details.contact.email ||
      details.contact.location ||
      details.contact.state ||
      details.contact.city ||
      details.manufacturerName ||
      details.productName ||
      details.productDetails ||
      details.category ||
      details.sector ||
      details.clientName ||
      details.date
  );
}

type AdminProductsEoiViewModalProps = {
  eoi: (UncertifiedEoi & { urn: string; manufacturerName?: string }) | null;
  onClose: () => void;
  showStatus?: boolean;
};

export default function AdminProductsEoiViewModal({
  eoi,
  onClose,
  showStatus = true,
}: AdminProductsEoiViewModalProps) {
  const [mounted, setMounted] = useState(false);
  const [detailFromApi, setDetailFromApi] = useState<DetailFromApi | null>(null);
  const [detailContactLoading, setDetailContactLoading] = useState(false);
  const open = !!eoi;

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!eoi) {
      setDetailFromApi(null);
      setDetailContactLoading(false);
      return;
    }
    const urn = String(eoi.urn ?? "").trim();
    if (!urn || urn === "-") {
      setDetailFromApi(null);
      setDetailContactLoading(false);
      return;
    }

    let cancelled = false;
    setDetailFromApi(null);
    setDetailContactLoading(true);

    const paths = [
      adminProductDetailsByUrnPath(urn),
      `/admin/products/details/${encodeURIComponent(urn)}`,
      productDetailsByUrnPath(urn),
      `/api/products/details/${encodeURIComponent(urn)}`,
    ];

    void (async () => {
      let last: DetailFromApi | null = null;
      for (const path of paths) {
        try {
          const { data } = await api.get<unknown>(path, { params: { _ts: Date.now() } });
          const drawer = extractEoiDrawerDetails(data, eoi.eoiNumber);
          const payload: DetailFromApi = {
            contact: drawer.contact,
            manufacturerName: drawer.manufacturerName,
            productName: drawer.productName,
            productDetails: drawer.productDetails,
            category: drawer.category,
            sector: drawer.sector,
            clientName: drawer.clientName,
            date: drawer.date,
          };
          last = payload;
          if (drawerDetailsHaveData(payload)) break;
        } catch {
          /* try next path */
        }
      }
      if (!cancelled) {
        setDetailFromApi(last);
        setDetailContactLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [eoi?.urn, eoi?.eoiNumber]);

  useEffect(() => {
    if (!open) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);

    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const mainEl = document.querySelector("main") as HTMLElement | null;
    const prevMainOverflowY = mainEl?.style.overflowY ?? "";

    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    if (mainEl) mainEl.style.overflowY = "hidden";

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      if (mainEl) mainEl.style.overflowY = prevMainOverflowY;
    };
  }, [open, onClose]);

  if (!eoi) return null;
  if (!mounted || typeof document === "undefined") return null;

  const drawer = (
    <div className="fixed inset-0 z-[100] pointer-events-auto" aria-hidden={false}>
      <div
        className="absolute inset-0 bg-black/50 transition-opacity duration-300 dark:bg-black/60"
        onClick={onClose}
        aria-hidden
      />

      <aside
        className="absolute right-0 top-0 flex h-[100dvh] w-full flex-col border-l border-gray-200 bg-white shadow-xl transition-transform duration-300 ease-in-out dark:border-gray-800 dark:bg-gray-900 sm:w-[600px] translate-x-0"
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-eoi-details-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between px-4 py-3">
          <h2 id="admin-eoi-details-title" className="text-lg font-semibold text-gray-800 dark:text-gray-200">
            EOI Details
          </h2>
          <Button type="button" variant="icon" aria-label="Close" onClick={onClose}>
            <FiX size={18} />
          </Button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-4 pt-0">
          {detailContactLoading ? (
            <p className="mb-3 text-sm text-gray-500 dark:text-gray-400">Loading EOI details…</p>
          ) : null}
          <section>
            <div className="grid grid-cols-2 gap-4">
              <Field label="EOI Number" value={eoi.eoiNumber} />
              <Field label="URN Number" value={eoi.urn} />
              <Field
                label="Phone"
                value={displayContactField(detailContactLoading, detailFromApi?.contact.phone, eoi.phone)}
              />
              <Field
                label="Email"
                value={displayContactField(detailContactLoading, detailFromApi?.contact.email, eoi.email)}
              />
              <FieldMultiline
                label="Location"
                value={displayContactField(
                  detailContactLoading,
                  detailFromApi?.contact.location,
                  eoi.location,
                )}
              />
              <Field
                label="State"
                value={displayContactField(detailContactLoading, detailFromApi?.contact.state, eoi.state)}
              />
              <Field
                label="City"
                value={displayContactField(detailContactLoading, detailFromApi?.contact.city, eoi.city)}
              />
              <div className="col-span-2">
                <FieldMultiline
                  label="Product Name"
                  value={displayDetailField(detailContactLoading, detailFromApi?.productName, eoi.productName)}
                />
              </div>
              <FieldMultiline
                label="Product Description"
                value={displayDetailField(
                  detailContactLoading,
                  detailFromApi?.productDetails,
                  eoi.productDetails,
                )}
              />
              <Field
                label="Category"
                value={displayDetailField(detailContactLoading, detailFromApi?.category, eoi.category)}
              />
              <Field
                label="Sector"
                value={displayDetailField(detailContactLoading, detailFromApi?.sector, eoi.sector)}
              />
              <Field
                label="Client"
                value={displayDetailField(detailContactLoading, detailFromApi?.clientName, eoi.clientName)}
              />
              <Field
                label="Manufacturer"
                value={displayManufacturerField(
                  detailContactLoading,
                  detailFromApi?.manufacturerName,
                  eoi.manufacturerName,
                )}
              />
              <Field
                label="Created Date"
                value={displayDetailField(detailContactLoading, detailFromApi?.date, eoi.date)}
              />
              {showStatus ? <Field label="Status" value={<StatusPill status={eoi.status} />} /> : null}
            </div>
          </section>
        </div>

        <div className="shrink-0 border-t border-gray-100 px-4 py-3 dark:border-gray-800">
          <div className="flex justify-end">
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      </aside>
    </div>
  );

  return createPortal(drawer, document.body);
}
