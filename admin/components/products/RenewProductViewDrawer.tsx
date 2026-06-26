"use client";

import * as React from "react";
import { FiX } from "react-icons/fi";
import { Button } from "@/components/ui/Button";

export type RenewProductView = {
  id: string;
  productName: string;
  eoiNo: string;
  addedOn: string;
  manufacturingUnits: string;
  urnNumber: string;
  category: string;
  productStatus: string;
  productDetails: string[];
  vendorName: string;
  vendorEmail: string;
  vendorPhone: string;
  appliedEois: string;
  gstNo: string;
  vendorStatus: string;
  company: string;
  designation: string;
};

type RenewProductViewDrawerProps = {
  open: boolean;
  product: RenewProductView | null;
  onClose: () => void;
};

const labelClass = "block text-sm font-medium text-gray-700 dark:text-gray-300";
const valueClass =
  "mt-0.5 flex min-h-10 items-center rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-800/50 dark:text-gray-100";

function isEmpty(val: React.ReactNode): boolean {
  if (val == null) return true;
  if (typeof val === "string") return val.trim() === "";
  return false;
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  const displayValue = isEmpty(value) ? "—" : value;
  return (
    <div className="space-y-0.5">
      <div className={labelClass}>{label}</div>
      <div className={valueClass}>{displayValue}</div>
    </div>
  );
}

function FieldMultiline({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  const displayValue = isEmpty(value) ? "—" : value;
  return (
    <div className="space-y-0.5">
      <div className={labelClass}>{label}</div>
      <div className={`${valueClass} items-start`}>{displayValue}</div>
    </div>
  );
}

export function RenewProductViewDrawer({
  open,
  product,
  onClose,
}: RenewProductViewDrawerProps) {
  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  React.useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <div
      className={`fixed inset-0 z-50 ${open ? "pointer-events-auto" : "pointer-events-none"}`}
      aria-hidden={!open}
    >
      <div
        className={`absolute inset-0 bg-black/50 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`}
        onClick={onClose}
      />
      <aside
        className={`absolute right-0 top-0 flex h-full w-full flex-col border-l border-gray-200 bg-white shadow-xl transition-transform duration-300 ease-in-out dark:border-gray-800 dark:bg-gray-900 sm:w-[620px] ${open ? "translate-x-0" : "translate-x-full"}`}
        role="dialog"
        aria-modal="true"
        aria-label="View Renew Product"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
            View Product
          </h2>
          <Button variant="icon" aria-label="Close" onClick={onClose}>
            <FiX size={18} />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 pt-0 space-y-6">
          {product && (
            <>
              <section>
                <h3 className="mb-4 text-base font-semibold text-gray-800 dark:text-gray-200">
                  About the Product
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Product Name" value={product.productName} />
                  <Field label="EOI NO." value={product.eoiNo} />
                  <Field label="Added on" value={product.addedOn} />
                  <Field label="Manufacturing Units" value={product.manufacturingUnits} />
                  <Field label="URN Number" value={product.urnNumber} />
                  <Field label="Category" value={product.category} />
                  <Field label="Product Status" value={product.productStatus} />
                  <FieldMultiline
                    label="Product Details"
                    value={
                      product.productDetails?.length ? (
                        <ol className="list-decimal pl-4 space-y-1">
                          {product.productDetails.map((line) => (
                            <li key={line} className="text-sm">
                              {line}
                            </li>
                          ))}
                        </ol>
                      ) : (
                        "—"
                      )
                    }
                  />
                </div>
              </section>

              <section>
                <h3 className="mb-4 text-base font-semibold text-gray-800 dark:text-gray-200">
                  About the Vendor
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Name" value={product.vendorName} />
                  <Field label="Email" value={product.vendorEmail} />
                  <Field label="Phone" value={product.vendorPhone} />
                  <Field label="Applied EOIs" value={product.appliedEois} />
                  <Field label="GST No." value={product.gstNo} />
                  <Field label="Vendor Status" value={product.vendorStatus} />
                  <Field label="Company" value={product.company} />
                  <Field label="Designation" value={product.designation} />
                </div>
              </section>
            </>
          )}
        </div>

        <div className="border-t border-gray-100 px-4 py-3 dark:border-gray-800">
          <div className="flex justify-end">
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      </aside>
    </div>
  );
}

