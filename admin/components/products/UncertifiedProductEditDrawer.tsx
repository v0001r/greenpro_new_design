"use client";

import * as React from "react";
import { FiX } from "react-icons/fi";
import { Button } from "@/components/ui/Button";
import { SingleSelectDropdown } from "@/components/ui/filters/SingleSelectDropdown";
import type { UncertifiedProductRow } from "./UncertifiedProductsTable";

export type UncertifiedProductEditFormValues = {
  productName: string;
  productCategory: string;
  productDescription: string;
};

type UncertifiedProductEditDrawerProps = {
  open: boolean;
  product: UncertifiedProductRow | null;
  categoryOptions: { value: string; label: string }[];
  onClose: () => void;
  onSave: (values: UncertifiedProductEditFormValues) => void;
};

const labelClass = "block text-sm font-medium text-gray-700 dark:text-gray-300";
const inputClass =
  "h-10 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-[#3d6b4f] focus:ring-1 focus:ring-[#3d6b4f] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-emerald-500 dark:focus:ring-emerald-500";
const textareaClass =
  "min-h-[80px] w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-[#3d6b4f] focus:ring-1 focus:ring-[#3d6b4f] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-emerald-500 dark:focus:ring-emerald-500";

export function UncertifiedProductEditDrawer({
  open,
  product,
  categoryOptions,
  onClose,
  onSave,
}: UncertifiedProductEditDrawerProps) {
  const [productName, setProductName] = React.useState("");
  const [productCategory, setProductCategory] = React.useState("");
  const [productDescription, setProductDescription] = React.useState("");

  React.useEffect(() => {
    if (product && open) {
      setProductName(product.name ?? "");
      setProductCategory(product.category ?? "");
      setProductDescription(product.productDetails ?? "");
    }
  }, [product, open]);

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      productName,
      productCategory,
      productDescription,
    });
    onClose();
  };

  const handleReset = () => {
    if (product) {
      setProductName(product.name ?? "");
      setProductCategory(product.category ?? "");
      setProductDescription(product.productDetails ?? "");
    }
  };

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
        className={`absolute right-0 top-0 flex h-full w-full flex-col border-l border-gray-200 bg-white shadow-xl transition-transform duration-300 ease-in-out dark:border-gray-800 dark:bg-gray-900 sm:w-[560px] ${open ? "translate-x-0" : "translate-x-full"}`}
        role="dialog"
        aria-modal="true"
        aria-label="Edit Un-certified Product"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
            Edit Un-certified Product
          </h2>
          <Button variant="icon" aria-label="Close" onClick={onClose}>
            <FiX size={18} />
          </Button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-1 flex-col overflow-hidden"
        >
          <div className="flex-1 overflow-y-auto p-4 pt-0 space-y-4">
            <div className="space-y-1">
              <label htmlFor="uncert-product-name" className={labelClass}>
                Product Name:
              </label>
              <input
                id="uncert-product-name"
                type="text"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                className={inputClass}
                placeholder="Product Name"
              />
            </div>

            <div className="space-y-1">
              <SingleSelectDropdown
                label="Product Category:"
                value={productCategory}
                onChange={setProductCategory}
                options={[
                  { value: "", label: "Select category" },
                  ...categoryOptions,
                ]}
                searchable={true}
                searchPlaceholder="Search category"
                listScroll="scroll"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="uncert-product-description" className={labelClass}>
                Product Description:
              </label>
              <textarea
                id="uncert-product-description"
                value={productDescription}
                onChange={(e) => setProductDescription(e.target.value)}
                className={textareaClass}
                placeholder="Product Description"
                rows={4}
              />
            </div>
          </div>

          <div className="border-t border-gray-100 px-4 py-3 dark:border-gray-800">
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={handleReset}>
                Reset
              </Button>
              <Button type="submit" variant="primary">
                Save
              </Button>
            </div>
          </div>
        </form>
      </aside>
    </div>
  );
}
