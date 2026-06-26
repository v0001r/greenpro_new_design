"use client";

import * as React from "react";
import { FiPlus, FiTrash2, FiX } from "react-icons/fi";
import { Button } from "@/components/ui/Button";
import { Tooltip } from "@/components/ui/Tooltip";
import { SingleSelectDropdown } from "@/components/ui/filters/SingleSelectDropdown";

export type ManufacturingUnitRow = {
  id: string;
  plantName: string;
  plantAddress: string;
};

export type AddProductFormValues = {
  urnNumber: string;
  productName: string;
  productDescription: string;
  vendor: string;
  manufacturer: string;
  category: string;
  manufacturingUnits: ManufacturingUnitRow[];
  agreeTerms: boolean;
};

type AddProductDrawerProps = {
  open: boolean;
  onClose: () => void;
  onSave: (values: AddProductFormValues) => void;
  vendorOptions: { value: string; label: string }[];
  categoryOptions: { value: string; label: string }[];
};

const labelClass = "block text-sm font-medium text-gray-700 dark:text-gray-300";
const inputClass =
  "h-10 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-[#3d6b4f] focus:ring-1 focus:ring-[#3d6b4f] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-emerald-500 dark:focus:ring-emerald-500";
const textareaClass =
  "min-h-[80px] w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-[#3d6b4f] focus:ring-1 focus:ring-[#3d6b4f] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-emerald-500 dark:focus:ring-emerald-500";

function generateId() {
  return Math.random().toString(36).slice(2, 11);
}

const initialRow: () => ManufacturingUnitRow = () => ({
  id: generateId(),
  plantName: "",
  plantAddress: "",
});

export function AddProductDrawer({
  open,
  onClose,
  onSave,
  vendorOptions,
  categoryOptions,
}: AddProductDrawerProps) {
  const [urnNumber, setUrnNumber] = React.useState("");
  const [productName, setProductName] = React.useState("");
  const [productDescription, setProductDescription] = React.useState("");
  const [vendor, setVendor] = React.useState("");
  const [manufacturer, setManufacturer] = React.useState("");
  const [category, setCategory] = React.useState("");
  const [manufacturingUnits, setManufacturingUnits] = React.useState<ManufacturingUnitRow[]>(() => [
    initialRow(),
  ]);
  const [agreeTerms, setAgreeTerms] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    setUrnNumber("");
    setProductName("");
    setProductDescription("");
    setVendor("");
    setManufacturer("");
    setCategory("");
    setManufacturingUnits([initialRow()]);
    setAgreeTerms(false);
  }, [open]);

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

  const handleAddRow = () => {
    setManufacturingUnits((prev) => [...prev, initialRow()]);
  };

  const handleRemoveRow = (id: string) => {
    setManufacturingUnits((prev) => prev.filter((r) => r.id !== id));
  };

  const handleUnitChange = (id: string, field: "plantName" | "plantAddress", value: string) => {
    setManufacturingUnits((prev) =>
      prev.map((r) => (r.id === id ? { ...r, [field]: value } : r))
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      urnNumber,
      productName,
      productDescription,
      vendor,
      manufacturer,
      category,
      manufacturingUnits,
      agreeTerms,
    });
    onClose();
  };

  const vendorOpts = [{ value: "", label: "Select vendor" }, ...vendorOptions];
  const categoryOpts = [{ value: "", label: "Select your product category" }, ...categoryOptions];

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
        className={`absolute right-0 top-0 flex h-full w-full flex-col border-l border-gray-200 bg-white shadow-xl transition-transform duration-300 ease-in-out dark:border-gray-800 dark:bg-gray-900 sm:w-[680px] ${open ? "translate-x-0" : "translate-x-full"}`}
        role="dialog"
        aria-modal="true"
        aria-label="Add Product"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
            Add Product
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
              <label htmlFor="urn-number" className={labelClass}>
                URN Number
              </label>
              <input
                id="urn-number"
                type="text"
                value={urnNumber}
                onChange={(e) => setUrnNumber(e.target.value)}
                className={inputClass}
                placeholder="URN Number"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="product-name" className={labelClass}>
                Product Name
              </label>
              <input
                id="product-name"
                type="text"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                className={inputClass}
                placeholder="Product Name"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="product-description" className={labelClass}>
                Product Description
              </label>
              <textarea
                id="product-description"
                value={productDescription}
                onChange={(e) => setProductDescription(e.target.value)}
                className={textareaClass}
                placeholder="Enter product description"
                rows={3}
              />
            </div>

            <div className="space-y-1">
              <SingleSelectDropdown
                label="Vendor"
                value={vendor}
                onChange={setVendor}
                options={vendorOpts}
                searchable
                searchPlaceholder="Search vendor..."
                listScroll="scroll"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="manufacturer" className={labelClass}>
                Manufacturer
              </label>
              <input
                id="manufacturer"
                type="text"
                value={manufacturer}
                onChange={(e) => setManufacturer(e.target.value)}
                className={inputClass}
                placeholder="Manufacturer"
              />
            </div>

            <div className="space-y-1">
              <SingleSelectDropdown
                label="Category"
                value={category}
                onChange={setCategory}
                options={categoryOpts}
                searchable
                searchPlaceholder="Search category"
                listScroll="scroll"
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Manufacturing Unit Details
                </h3>
                <button
                  type="button"
                  onClick={handleAddRow}
                  className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-[#32363b] transition-colors hover:bg-gray-50 dark:border-gray-400 dark:bg-white dark:text-[#32363b] dark:hover:bg-gray-50"
                >
                  <FiPlus size={14} />
                  Add Row
                </button>
              </div>

              <div className="space-y-3">
                {manufacturingUnits.map((row) => (
                  <div
                    key={row.id}
                    className="flex flex-wrap gap-3 rounded-lg border border-gray-200 p-3 dark:border-gray-700"
                  >
                    <div className="min-w-0 flex-1 space-y-1 sm:min-w-[180px]">
                      <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
                        Plant Name
                      </label>
                      <input
                        type="text"
                        value={row.plantName}
                        onChange={(e) =>
                          handleUnitChange(row.id, "plantName", e.target.value)
                        }
                        className={inputClass}
                        placeholder="Enter plant name"
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1 sm:min-w-[180px]">
                      <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
                        Plant Address
                      </label>
                      <input
                        type="text"
                        value={row.plantAddress}
                        onChange={(e) =>
                          handleUnitChange(row.id, "plantAddress", e.target.value)
                        }
                        className={inputClass}
                        placeholder="Enter plant address"
                      />
                    </div>
                    <div className="flex shrink-0 items-end">
                      <Tooltip content="Remove row">
                        <button
                          type="button"
                          onClick={() => handleRemoveRow(row.id)}
                          disabled={manufacturingUnits.length <= 1}
                          className="cursor-pointer rounded-md p-2 text-gray-700 transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-40 dark:text-gray-400"
                          aria-label="Remove row"
                        >
                          <FiTrash2 size={18} />
                        </button>
                      </Tooltip>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-start gap-2">
              <input
                id="agree-terms"
                type="checkbox"
                checked={agreeTerms}
                onChange={(e) => setAgreeTerms(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-gray-300 text-[#3d6b4f] focus:ring-[#3d6b4f] dark:border-gray-600 dark:bg-gray-800 dark:focus:ring-emerald-500"
              />
              <label htmlFor="agree-terms" className="text-sm text-gray-700 dark:text-gray-300">
                I agree to the terms and conditions
              </label>
            </div>
          </div>

          <div className="border-t border-gray-100 px-4 py-3 dark:border-gray-800">
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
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
