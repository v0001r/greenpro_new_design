"use client";

import * as React from "react";
import { FiX } from "react-icons/fi";
import { Button } from "@/components/ui/Button";
import { useImageCropFlow } from "@/hooks/useImageCropFlow";
import { ADMIN_IMAGE_CROP_PRESETS } from "@/lib/adminImageCropPresets";
import {
  CATEGORY_IMAGE_DIMENSION_LABEL,
  validateCategoryImageFile,
} from "@/lib/categoryImageValidation";

export type RenewProductEditFormValues = {
  productName: string;
  validTillDate: string;
  productDescription: string;
  image: File | null;
};

export type RenewProductForEdit = {
  id: string;
  name: string;
  validTillDate?: string;
  productDetails?: string[];
};

type RenewProductEditDrawerProps = {
  open: boolean;
  product: RenewProductForEdit | null;
  onClose: () => void;
  onSave: (values: RenewProductEditFormValues) => void;
};

const labelClass = "block text-sm font-medium text-gray-700 dark:text-gray-300";
const inputClass =
  "h-10 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-[#3d6b4f] focus:ring-1 focus:ring-[#3d6b4f] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-emerald-500 dark:focus:ring-emerald-500";
const textareaClass =
  "min-h-[96px] w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-[#3d6b4f] focus:ring-1 focus:ring-[#3d6b4f] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-emerald-500 dark:focus:ring-emerald-500";

function toInputDate(val: string | undefined): string {
  if (!val) return "";
  // accept "04-09-2025" as dd-mm-yyyy
  if (/^\d{2}-\d{2}-\d{4}$/.test(val)) {
    const [dd, mm, yyyy] = val.split("-");
    return `${yyyy}-${mm}-${dd}`;
  }
  const d = new Date(val);
  return isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
}

function fromInputDate(val: string): string {
  if (!val) return "";
  // convert yyyy-mm-dd to dd-mm-yyyy
  const [yyyy, mm, dd] = val.split("-");
  if (!yyyy || !mm || !dd) return val;
  return `${dd}-${mm}-${yyyy}`;
}

function toDescriptionText(lines: string[] | undefined): string {
  if (!lines?.length) return "";
  return lines
    .filter((l) => l && l.trim() && l.trim() !== "—")
    .map((l, i) => `${i + 1}. ${l.replace(/^\s*\d+\.\s*/, "").trim()}`)
    .join("\n");
}

export function RenewProductEditDrawer({
  open,
  product,
  onClose,
  onSave,
}: RenewProductEditDrawerProps) {
  const { requestCrop, cropModal } = useImageCropFlow(ADMIN_IMAGE_CROP_PRESETS.category);
  const [productName, setProductName] = React.useState("");
  const [imageError, setImageError] = React.useState("");
  const [validTillDate, setValidTillDate] = React.useState("");
  const [productDescription, setProductDescription] = React.useState("");
  const [image, setImage] = React.useState<File | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (product && open) {
      setProductName(product.name ?? "");
      setValidTillDate(toInputDate(product.validTillDate) || "");
      setProductDescription(toDescriptionText(product.productDetails));
      setImage(null);
      setImageError("");
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }, [product, open]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0] ?? null;
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (!picked) {
      setImage(null);
      setImageError("");
      return;
    }
    if (!picked.type?.startsWith("image/")) {
      setImage(null);
      setImageError("Only images are allowed.");
      return;
    }
    const cropped = await requestCrop(picked);
    if (!cropped) return;
    const err = await validateCategoryImageFile(cropped);
    if (err) {
      setImage(null);
      setImageError(err);
      return;
    }
    setImage(cropped);
    setImageError("");
  };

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
      validTillDate: fromInputDate(validTillDate),
      productDescription,
      image,
    });
    onClose();
  };

  const handleReset = () => {
    if (!product) return;
    setProductName(product.name ?? "");
    setValidTillDate(toInputDate(product.validTillDate) || "");
    setProductDescription(toDescriptionText(product.productDetails));
    setImage(null);
    setImageError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <>
    {cropModal}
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
        aria-label="Edit Renew Product"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
            Edit Renew Product
          </h2>
          <Button variant="icon" aria-label="Close" onClick={onClose}>
            <FiX size={18} />
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-4 pt-0 space-y-4">
            <div className="space-y-1">
              <label htmlFor="renew-product-name" className={labelClass}>
                Product Name:
              </label>
              <input
                id="renew-product-name"
                type="text"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                className={inputClass}
                placeholder="Product Name"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="renew-valid-till" className={labelClass}>
                Valid Till Date:
              </label>
              <input
                id="renew-valid-till"
                type="date"
                value={validTillDate}
                onChange={(e) => setValidTillDate(e.target.value)}
                className={inputClass}
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="renew-product-desc" className={labelClass}>
                Product Description:
              </label>
              <textarea
                id="renew-product-desc"
                value={productDescription}
                onChange={(e) => setProductDescription(e.target.value)}
                className={textareaClass}
                placeholder="Enter product description"
                rows={5}
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="renew-product-image" className={labelClass}>
                Image (crop to {CATEGORY_IMAGE_DIMENSION_LABEL}):
              </label>
              <div className="flex h-10 min-w-0 items-center overflow-hidden rounded-lg border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-950 focus-within:ring-1 focus-within:ring-gray-300 dark:focus-within:ring-gray-600">
                <span
                  className={`min-w-0 flex-1 truncate px-3 text-sm ${
                    image?.name ? "text-gray-900 dark:text-gray-100" : "text-gray-500 dark:text-gray-400"
                  }`}
                >
                  {image?.name ?? "No file chosen"}
                </span>
                <label
                  htmlFor="renew-product-image"
                  className="mt-0.5 cursor-pointer shrink-0 border-l border-gray-200 bg-gray-100 px-5 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-200 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
                >
                  Choose File
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  id="renew-product-image"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </div>
              {imageError ? (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">{imageError}</p>
              ) : null}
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
    </>
  );
}

