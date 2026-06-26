"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { FiDownload, FiHome } from "react-icons/fi";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/Button";
import { SingleSelectDropdown } from "@/components/ui/filters/SingleSelectDropdown";

type ExportMode = "categoryOnly" | "manufacturerAndCategory";

const CATEGORY_OPTIONS = [
  { value: "", label: "Select" },
  { value: "solar", label: "Solar" },
  { value: "wind", label: "Wind" },
  { value: "lighting", label: "Lighting" },
  { value: "water", label: "Water" },
];

const MANUFACTURER_OPTIONS = [
  { value: "", label: "Select" },
  { value: "green-tech-industries", label: "Green Tech Industries" },
  { value: "eco-power-solutions", label: "Eco Power Solutions" },
  { value: "sustainable-energy-ltd", label: "Sustainable Energy Ltd" },
  { value: "clean-water-tech", label: "Clean Water Tech" },
];

function cardClassName() {
  return "rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900";
}

function labelRowClassName() {
  return "grid gap-3 sm:grid-cols-2";
}

async function openPdf({
  title,
  mode,
  categoryLabel,
  manufacturerLabel,
}: {
  title: string;
  mode: ExportMode;
  categoryLabel: string;
  manufacturerLabel?: string;
}) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF();

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(title, 14, 18);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.text(`Export Type: ${mode === "categoryOnly" ? "By Category" : "By Manufacturer + Category"}`, 14, 28);
  doc.text(`Category: ${categoryLabel}`, 14, 36);
  if (manufacturerLabel) doc.text(`Manufacturer: ${manufacturerLabel}`, 14, 44);
  doc.text(`Generated On: ${new Date().toLocaleString()}`, 14, manufacturerLabel ? 52 : 44);

  doc.setDrawColor(200);
  doc.line(14, manufacturerLabel ? 58 : 50, 196, manufacturerLabel ? 58 : 50);

  doc.setFontSize(10);
  doc.setTextColor(90);
  doc.text(
    "Note: This is a sample export PDF (UI-only). Wire this to backend data when API is ready.",
    14,
    manufacturerLabel ? 66 : 58
  );

  const blob = doc.output("blob");
  const url = URL.createObjectURL(blob);
  window.open(url, "_blank", "noopener,noreferrer");
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export default function ProductExportsPage() {
  const [categoryOnly, setCategoryOnly] = useState("");
  const [manufacturer, setManufacturer] = useState("");
  const [category, setCategory] = useState("");

  const categoryOnlyLabel = useMemo(
    () => CATEGORY_OPTIONS.find((o) => o.value === categoryOnly)?.label ?? "",
    [categoryOnly]
  );
  const categoryLabel = useMemo(
    () => CATEGORY_OPTIONS.find((o) => o.value === category)?.label ?? "",
    [category]
  );
  const manufacturerLabel = useMemo(
    () => MANUFACTURER_OPTIONS.find((o) => o.value === manufacturer)?.label ?? "",
    [manufacturer]
  );

  return (
    <div className="min-w-0 space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
          <h1 className="text-2xl font-semibold text-[#2d5a45] dark:text-emerald-400">
            Product Exports
          </h1>
          <span className="hidden text-gray-400 sm:inline">|</span>
          <nav className="flex items-center gap-1.5 text-base text-gray-500" aria-label="Breadcrumb">
            <Link
              href="/dashboard"
              className="text-gray-500 transition-colors hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
            >
              <FiHome size={16} />
            </Link>
            <span className="text-gray-400">&gt;</span>
            <span className="font-medium text-[#3d6b4f] dark:text-emerald-400">
              Product Exports
            </span>
          </nav>
        </div>
      </div>

      <div className="grid gap-4">
        <div className={cardClassName()}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-gray-800 dark:text-gray-200">
                Export by Category
              </h2>
              <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
                Select a category and export to PDF.
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-4">
            <div className="max-w-[420px]">
              <SingleSelectDropdown
                label="Category"
                value={categoryOnly}
                onChange={setCategoryOnly}
                options={CATEGORY_OPTIONS}
                searchable
                listScroll="short"
              />
            </div>

            <div className="flex justify-end">
              <Button
                variant="filter"
                className="gap-2"
                onClick={async () => {
                  if (!categoryOnly) {
                    toast.error("Please select a category.");
                    return;
                  }
                  await openPdf({
                    title: "Product Export",
                    mode: "categoryOnly",
                    categoryLabel: categoryOnlyLabel,
                  });
                }}
              >
                <FiDownload size={18} />
                Export
              </Button>
            </div>
          </div>
        </div>

        <div className={cardClassName()}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-gray-800 dark:text-gray-200">
                Export by Manufacturer & Category
              </h2>
              <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
                Select both fields and export to PDF.
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-4">
            <div className={labelRowClassName()}>
              <SingleSelectDropdown
                label="Manufacturer"
                value={manufacturer}
                onChange={setManufacturer}
                options={MANUFACTURER_OPTIONS}
                searchable
                listScroll="scroll"
              />
              <SingleSelectDropdown
                label="Category"
                value={category}
                onChange={setCategory}
                options={CATEGORY_OPTIONS}
                searchable
                listScroll="scroll"
              />
            </div>

            <div className="flex justify-end">
              <Button
                variant="filter"
                className="gap-2"
                onClick={async () => {
                  if (!manufacturer || !category) {
                    toast.error("Please select both manufacturer and category.");
                    return;
                  }
                  await openPdf({
                    title: "Product Export",
                    mode: "manufacturerAndCategory",
                    categoryLabel: categoryLabel,
                    manufacturerLabel,
                  });
                }}
              >
                <FiDownload size={18} />
                Export
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

