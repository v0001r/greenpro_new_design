"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { FiTag, FiX } from "react-icons/fi";
import type { UncertifiedEoi } from "@/lib/adminProductsList";
import { Button } from "@/components/ui/Button";
import { LockedFormField } from "@/components/ui/LockedFormField";
import { SingleSelectDropdown } from "@/components/ui/filters/SingleSelectDropdown";
import { adminPrimaryButtonClassName, adminSecondaryButtonClassName } from "@/lib/adminBrandStyles";
import {
  PRODUCT_DESCRIPTION_MAX_LENGTH,
} from "@/lib/productDescriptionValidation";
import {
  PRODUCT_NAME_MAX_LENGTH,
} from "@/lib/productNameValidation";

const labelClass = "mb-1 block text-xs font-semibold uppercase text-gray-500 dark:text-gray-400";
const inputClass =
  "h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm outline-none transition-colors disabled:opacity-60 focus:border-[#28a745] focus:ring-1 focus:ring-[#28a745] dark:border-gray-700 dark:bg-gray-950 dark:focus:border-emerald-500 dark:focus:ring-emerald-500";
const textareaClass =
  "min-h-[96px] w-full resize-y rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none transition-colors disabled:opacity-60 focus:border-[#28a745] focus:ring-1 focus:ring-[#28a745] dark:border-gray-700 dark:bg-gray-950 dark:focus:border-emerald-500 dark:focus:ring-emerald-500";
const inputErrorClass =
  "border-red-300 focus:border-red-400 focus:ring-1 focus:ring-red-200 dark:border-red-800";

export type AdminProductsEoiEditDrawerProps = {
  eoi: (UncertifiedEoi & { urn: string }) | null;
  productName: string;
  productDetails: string;
  productCategoryId: string;
  productNameError: string | null;
  productDetailsError: string | null;
  productCategoryError: string | null;
  categoryOptions: { value: string; label: string }[];
  categoryOptionsLoading: boolean;
  categoryFieldDisabled?: boolean;
  categoryChangeBlockReason?: string | null;
  saving: boolean;
  onClose: () => void;
  onSave: () => void;
  onProductNameChange: (value: string) => void;
  onProductDetailsChange: (value: string) => void;
  onProductCategoryChange: (value: string) => void;
  onProductNameBlur: () => void;
  onProductDetailsBlur: () => void;
};

export default function AdminProductsEoiEditDrawer({
  eoi,
  productName,
  productDetails,
  productCategoryId,
  productNameError,
  productDetailsError,
  productCategoryError,
  categoryOptions,
  categoryOptionsLoading,
  categoryFieldDisabled = false,
  categoryChangeBlockReason = null,
  saving,
  onClose,
  onSave,
  onProductNameChange,
  onProductDetailsChange,
  onProductCategoryChange,
  onProductNameBlur,
  onProductDetailsBlur,
}: AdminProductsEoiEditDrawerProps) {
  const [mounted, setMounted] = useState(false);
  const open = !!eoi;

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) onClose();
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
  }, [open, onClose, saving]);

  if (!eoi) return null;
  if (!mounted || typeof document === "undefined") return null;

  const categoryDisplayLabel =
    categoryOptions.find((o) => o.value === productCategoryId)?.label?.trim() ||
    (eoi.category && eoi.category !== "-" ? eoi.category : "") ||
    "—";

  const drawer = (
    <div className="pointer-events-auto fixed inset-0 z-[100]" aria-hidden={false}>
      <div
        className="absolute inset-0 bg-black/50 transition-opacity duration-300 dark:bg-black/60"
        onClick={() => {
          if (saving) return;
          onClose();
        }}
        aria-hidden
      />

      <aside
        className="absolute right-0 top-0 flex h-[100dvh] w-full translate-x-0 flex-col border-l border-gray-200 bg-white shadow-xl transition-transform duration-300 ease-in-out dark:border-gray-800 dark:bg-gray-900 sm:w-[600px]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-eoi-edit-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between px-4 py-3">
          <h2 id="admin-eoi-edit-title" className="text-lg font-semibold text-gray-800 dark:text-gray-200">
            Edit EOI
          </h2>
          <Button type="button" variant="icon" aria-label="Close" onClick={onClose} disabled={saving}>
            <FiX size={18} />
          </Button>
        </div>

        <form
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
          onSubmit={(e) => {
            e.preventDefault();
            onSave();
          }}
        >
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 pt-0">
            <div>
              <label htmlFor="edit-eoi-product-name" className={labelClass}>
                Product Name <span className="text-red-500">*</span>
              </label>
              <input
                id="edit-eoi-product-name"
                value={productName}
                onChange={(e) => onProductNameChange(e.target.value)}
                onBlur={onProductNameBlur}
                disabled={saving}
                maxLength={PRODUCT_NAME_MAX_LENGTH}
                autoComplete="off"
                className={`${inputClass} ${productNameError ? inputErrorClass : ""}`}
              />
              {productNameError ? (
                <p className="mt-1 text-sm font-medium text-red-600 dark:text-red-400">{productNameError}</p>
              ) : null}
            </div>

            {categoryFieldDisabled ? (
              <>
                <LockedFormField
                  id="edit-eoi-product-category"
                  label="Product Category"
                  value={categoryDisplayLabel}
                  required
                  labelIcon={<FiTag size={16} />}
                  labelClassName={labelClass}
                  title={categoryChangeBlockReason ?? undefined}
                  hint={categoryChangeBlockReason ?? undefined}
                />
                {productCategoryError ? (
                  <p className="mt-1 text-sm font-medium text-red-600 dark:text-red-400">{productCategoryError}</p>
                ) : null}
              </>
            ) : (
              <SingleSelectDropdown
                label="Product Category"
                required
                value={productCategoryId}
                onChange={(v) => onProductCategoryChange(v)}
                options={[
                  {
                    value: "",
                    label: categoryOptionsLoading ? "Loading categories…" : "Select category",
                  },
                  ...categoryOptions,
                ]}
                searchable
                searchPlaceholder="Search category"
                listScroll="scroll"
                variant="form"
                disabled={saving || categoryOptionsLoading}
                labelClassName={labelClass}
                errorMessage={productCategoryError ?? undefined}
                errorClassName="font-medium"
              />
            )}

            <div>
              <label htmlFor="edit-eoi-product-description" className={labelClass}>
                Product Description <span className="text-red-500">*</span>
              </label>
              <textarea
                id="edit-eoi-product-description"
                value={productDetails}
                onChange={(e) => onProductDetailsChange(e.target.value)}
                onBlur={onProductDetailsBlur}
                disabled={saving}
                maxLength={PRODUCT_DESCRIPTION_MAX_LENGTH}
                rows={4}
                className={`${textareaClass} ${productDetailsError ? inputErrorClass : ""}`}
              />
              {productDetailsError ? (
                <p className="mt-1 text-sm font-medium text-red-600 dark:text-red-400">
                  {productDetailsError}
                </p>
              ) : null}
            </div>
          </div>

          <div className="shrink-0 border-t border-gray-100 px-4 py-3 dark:border-gray-800">
            <div className="flex justify-end gap-2">
              <button
                type="button"
                className={adminSecondaryButtonClassName}
                onClick={onClose}
                disabled={saving}
              >
                Cancel
              </button>
              <button type="submit" className={adminPrimaryButtonClassName} disabled={saving}>
                {saving ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        </form>
      </aside>
    </div>
  );

  return createPortal(drawer, document.body);
}
