"use client";

import { useState } from "react";
import Link from "next/link";
import { FiHome } from "react-icons/fi";
import { Button } from "@/components/ui/Button";
import { FormInput } from "@/components/ui/FormInput";
import { FormSelect, type FormSelectOption } from "@/components/ui/FormSelect";

const MANUFACTURER_OPTIONS: FormSelectOption[] = [
  { value: "", label: "Select manufacturer" },
  { value: "green-tech", label: "Green Tech Industries" },
  { value: "eco-power", label: "Eco Power Solutions" },
  { value: "sustainable-energy", label: "Sustainable Energy Ltd" },
  { value: "clean-water", label: "Clean Water Tech" },
  { value: "biogreen", label: "BioGreen Manufacturing" },
];

export default function CertificateCorrectionPage() {
  const [eoiNo, setEoiNo] = useState("");
  const [newEoiNo, setNewEoiNo] = useState("");
  const [productName, setProductName] = useState("");
  const [manufacturer, setManufacturer] = useState("");
  const [validDate, setValidDate] = useState("");

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
  };

  return (
    <div className="min-w-0 space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
        <h1 className="text-xl font-semibold text-[#2d5a45] dark:text-emerald-700">
          Certificate Correction
        </h1>
        <span className="hidden text-gray-400 sm:inline">|</span>
        <nav
          className="flex items-center gap-1.5 text-sm text-gray-500"
          aria-label="Breadcrumb"
        >
          <Link
            href="/dashboard"
            className="text-gray-500 transition-colors hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
          >
            <FiHome size={16} />
          </Link>
          <span className="text-gray-400">&gt;</span>
          <Link
            href="/dashboard/products/certificate-correction"
            className="text-gray-500 transition-colors hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
          >
            Products
          </Link>
          <span className="text-gray-400">&gt;</span>
          <span className="font-medium text-[#3d6b4f] dark:text-emerald-500">
            Certificate Correction
          </span>
        </nav>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <h2 className="mb-5 text-lg font-semibold text-gray-800 dark:text-gray-200">
          Certificate Correction
        </h2>

        <form onSubmit={handleUpdate} className="space-y-4">
          <div className="grid gap-6 sm:grid-cols-2">
            <FormInput
              id="eoiNo"
              label="EOI No"
              type="text"
              value={eoiNo}
              onChange={(e) => setEoiNo(e.target.value)}
              placeholder="Enter EOI number"
            />

            <FormInput
              id="newEoiNo"
              label="New EOI No"
              type="text"
              value={newEoiNo}
              onChange={(e) => setNewEoiNo(e.target.value)}
              placeholder="Enter new EOI number"
            />

            <FormInput
              id="productName"
              label="Product Name"
              type="text"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              placeholder="Enter product name"
            />

            <FormSelect
              id="manufacturer"
              label="Manufacturer"
              value={manufacturer}
              onChange={setManufacturer}
              options={MANUFACTURER_OPTIONS}
              placeholder="Select manufacturer"
              searchable
              searchPlaceholder="Search Manufacturer"
            />

            <FormInput
              id="validDate"
              label="Valid Date"
              type="date"
              value={validDate}
              onChange={(e) => setValidDate(e.target.value)}
            />
          </div>
          <div className="mt-6 flex justify-end">
            <Button type="submit" variant="primary" size="lg">
              Update
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}