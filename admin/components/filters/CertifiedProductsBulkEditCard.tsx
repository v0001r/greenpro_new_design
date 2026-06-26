"use client";

import { useState } from "react";
import { FiEdit2 } from "react-icons/fi";
import { SingleSelectDropdown } from "@/components/ui/filters/SingleSelectDropdown";
import { adminFilterButtonClassName, filterButtonActiveClassName } from "@/lib/filterButtonStyles";

type Option = { value: string; label: string };

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categoryOptions: Option[];
  productOptions: Option[];
  /** When false, only the card is rendered (button is rendered elsewhere, e.g. in filters bar). */
  showButton?: boolean;
  /** When filters open, parent should close this card. */
  onOpen?: () => void;
};

const CATEGORY_PLACEHOLDER = "Select your product category";
const PRODUCTS_PLACEHOLDER = "Select products";

export default function CertifiedProductsBulkEditCard({
  open,
  onOpenChange,
  categoryOptions,
  productOptions,
  showButton = true,
  onOpen,
}: Props) {
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedProduct, setSelectedProduct] = useState("");

  const categoryOpts = [
    { value: "", label: CATEGORY_PLACEHOLDER },
    ...categoryOptions,
  ];
  const productsOpts = [
    { value: "", label: PRODUCTS_PLACEHOLDER },
    ...productOptions,
  ];

  return (
    <div className="space-y-3">
      {showButton && (
        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              onOpenChange(!open);
              if (!open) onOpen?.();
            }}
            className={open ? filterButtonActiveClassName : adminFilterButtonClassName}
          >
            <FiEdit2 size={20} />
            Bulk Edit Actions
          </button>
        </div>
      )}

      {open && (
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="mb-3">
            <h2 className="text-base font-semibold text-slate-800 dark:text-gray-200">
              Bulk Edit Actions
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <SingleSelectDropdown
                label="Product Category"
                value={selectedCategory}
                onChange={setSelectedCategory}
                options={categoryOpts}
                searchable
                searchPlaceholder="Search category"
                listScroll="scroll"
              />
            </div>
            <div className="space-y-1">
              <SingleSelectDropdown
                label="Products"
                value={selectedProduct}
                onChange={setSelectedProduct}
                options={productsOpts}
                searchable
                searchPlaceholder="Search products..."
                listScroll="scroll"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
