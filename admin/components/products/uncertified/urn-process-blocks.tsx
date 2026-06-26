"use client";

import { useState, useRef, type ReactNode } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  FileText,
  ChevronRight,
  ChevronDown,
  Upload,
  Trash2,
  File,
  Plus,
  Eye,
  CreditCard,
  Package,
  Zap,
  Droplets,
  Factory,
  Recycle,
  Leaf,
  Award,
  Lightbulb,
  MapPin,
  MessageSquare,
  Save,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { urnDetailsTheme } from "@/components/products/urn-details/urnDetailsTheme";
import { UrnInput, UrnLabel, UrnTextarea } from "./urnProcessPrimitives";
import { cn } from "@/lib/cn";
import type { DocumentStreamQuery } from "@/lib/documentStream";
import { DocumentVersionHistory } from "@/components/products/uncertified/DocumentVersionHistory";
import { resolveUploadFileUrl } from "@/lib/uploadFileUrl";
import {
  STANDARD_DOCUMENT_ACCEPT_STRING,
  STANDARD_DOCUMENT_UPLOAD_HINT,
  STANDARD_DOCUMENT_USER_MESSAGE,
  filterStandardDocumentFiles,
} from "@/lib/standardDocumentUpload";

/** Subtle motion without hiding content on first paint (avoids clipped / invisible panels). */
export const fadeIn = (delay = 0) => ({
  initial: { opacity: 1, y: 0 },
  animate: { opacity: 1, y: 0 },
  transition: { delay, duration: 0.2 },
});

export type UrnProcessTab = {
  value: string;
  label: string;
  icon: LucideIcon;
};

export const allTabs: UrnProcessTab[] = [
  { value: "quick-view", label: "Quick View", icon: Eye },
  { value: "payment", label: "Payment", icon: CreditCard },
  { value: "product-design", label: "Product Design", icon: Package },
  { value: "product-performance", label: "Product Performance", icon: Zap },
  { value: "raw-materials", label: "Raw Materials", icon: Droplets },
  { value: "manufacturing-process", label: "Manufacturing Process", icon: Factory },
  { value: "waste-management", label: "Waste Management", icon: Recycle },
  { value: "life-cycle-approach", label: "Life Cycle Approach", icon: Leaf },
  { value: "product-stewardship", label: "Product Stewardship", icon: Award },
  { value: "innovation", label: "Innovation", icon: Lightbulb },
  { value: "site-visits", label: "Site Visits", icon: MapPin },
];

export {
  getWorkflowStepsByUrnStatus,
  milestoneIndexForUrnStatus,
  urnWorkflowMilestones,
} from "@/lib/urnWorkflowSteps";

const TOOLBAR = ["Edit", "B", "U", "I", "Font", "A", "=", "=", "=", "List", "Table", "Link", "Img", "Vid", "</>", "?"];

export function SaveContinueFooter({
  onSave,
  onSaveAndContinue,
  onBack,
  showBack = true,
}: {
  onSave: () => void;
  onSaveAndContinue: () => void;
  onBack?: () => void;
  showBack?: boolean;
}) {
  const hasBack = showBack && onBack;
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className={cn(
        "urn-shadow-card mt-6 flex items-center rounded-xl border border-black/[0.05] bg-white p-4 dark:border-gray-800 dark:bg-gray-900",
        hasBack ? "justify-between" : "justify-end"
      )}
    >
      <div className="flex items-center gap-3">
        {hasBack ? (
          <Button variant="outline" size="sm" onClick={onBack} className="gap-2">
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
        ) : null}
      </div>
      <div className="flex items-center gap-3">
        <Button
          variant="outline"
          size="sm"
          onClick={onSave}
          className="gap-2 border-[#15803d]/30 text-[#15803d] hover:bg-[#15803d]/5 dark:border-emerald-800 dark:text-emerald-300"
        >
          <Save className="h-4 w-4" /> Save Draft
        </Button>
        <Button variant="primary" size="sm" onClick={onSaveAndContinue} className="gap-2 shadow-md">
          Save & Continue <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </motion.div>
  );
}

export function FinalReviewSection({ credits = "", maxCredits = "" }: { credits?: string; maxCredits?: string }) {
  return (
    <div className="space-y-5 rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
      <h3 className={urnDetailsTheme.sectionTitle}>Final Review Section:</h3>
      <div className="space-y-1.5">
        <UrnLabel>Final Review</UrnLabel>
        <div className="min-h-[100px] rounded-lg border border-green-200 bg-green-50/30 dark:border-green-900 dark:bg-green-950/20">
          <div className="flex flex-wrap items-center gap-1 border-b border-green-200 px-3 py-2 dark:border-green-900">
            {TOOLBAR.map((t, i) => (
              <span
                key={i}
                className="cursor-pointer select-none rounded px-1.5 py-0.5 text-xs text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
              >
                {t}
              </span>
            ))}
          </div>
          <div className="min-h-[60px] p-3" />
        </div>
      </div>
      <div className="space-y-1.5">
        <UrnLabel className="text-amber-700 dark:text-amber-400">Technical Advise</UrnLabel>
        <div className="min-h-[100px] rounded-lg border border-amber-200 bg-amber-50/30 dark:border-amber-900 dark:bg-amber-950/20">
          <div className="flex flex-wrap items-center gap-1 border-b border-amber-200 px-3 py-2 dark:border-amber-900">
            {TOOLBAR.map((t, i) => (
              <span
                key={i}
                className="cursor-pointer select-none rounded px-1.5 py-0.5 text-xs text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
              >
                {t}
              </span>
            ))}
          </div>
          <div className="min-h-[60px] p-3" />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-1.5">
          <UrnLabel>Credits</UrnLabel>
          <UrnInput placeholder="Enter Numbers only" defaultValue={credits} className="bg-gray-50/50 dark:bg-gray-950/50" />
        </div>
        <div className="space-y-1.5">
          <UrnLabel>Maximum Credits</UrnLabel>
          <UrnInput placeholder="Enter Numbers only" defaultValue={maxCredits} className="bg-gray-50/50 dark:bg-gray-950/50" />
        </div>
      </div>
    </div>
  );
}

export function SectionHeader({
  title,
  expanded,
  onToggle,
  icon: Icon = FileText,
}: {
  title: string;
  expanded: boolean;
  onToggle: () => void;
  icon?: LucideIcon;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={urnDetailsTheme.sectionHeaderShell}
    >
      <div className="flex min-w-0 items-center gap-3">
        <span className={urnDetailsTheme.sectionHeaderIcon}>
          <Icon className="h-4 w-4" />
        </span>
        <span className={urnDetailsTheme.sectionHeaderTitle}>{title}</span>
      </div>
      <ChevronDown
        className={cn(
          "h-4 w-4 shrink-0 text-gray-500 transition-transform dark:text-gray-400",
          expanded ? "rotate-0" : "-rotate-90"
        )}
        aria-hidden
      />
    </button>
  );
}

/** Wrapper for expanded accordion section body */
export function SectionBody({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn(urnDetailsTheme.accordionBody, "mt-0 rounded-none border-0 bg-transparent p-0", className)}>
      {children}
    </div>
  );
}

/** Shared outer spacing for certification process tabs (vendor-aligned). */
export const urnProcessTabCardClass = "space-y-5";

export function DocumentUploadSection({
  title = "Upload: Supporting Documents",
  description = "",
  maxSize = "5MB",
}: {
  title?: string;
  description?: string;
  maxSize?: string;
}) {
  const [files, setFiles] = useState<{ name: string; size: string; type: string; date: string }[]>([]);
  const [pickValidationError, setPickValidationError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = e.target.files;
    if (!selectedFiles) return;
    const { allowed, rejected } = filterStandardDocumentFiles(Array.from(selectedFiles));
    if (rejected.length > 0) {
      setPickValidationError(STANDARD_DOCUMENT_USER_MESSAGE);
    } else {
      setPickValidationError(null);
    }
    const newFiles = allowed.map((f) => ({
      name: f.name,
      size: (f.size / 1024 / 1024).toFixed(2) + " MB",
      type: f.type.split("/")[1]?.toUpperCase() || "FILE",
      date: new Date().toLocaleDateString("en-IN"),
    }));
    if (newFiles.length > 0) {
      setFiles((prev) => [...prev, ...newFiles]);
    }
    e.target.value = "";
  };

  const removeFile = (index: number) => setFiles((prev) => prev.filter((_, i) => i !== index));

  return (
    <div className="space-y-3">
      {title ? <h4 className={urnDetailsTheme.subheading}>{title}</h4> : null}
      {description ? <p className={urnDetailsTheme.bodyMuted}>{description}</p> : null}
      <div
        role="button"
        tabIndex={0}
        onClick={() => fileInputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") fileInputRef.current?.click();
        }}
        className="group cursor-pointer rounded-xl border-2 border-dashed border-emerald-200 p-6 text-center transition-all hover:border-emerald-400 hover:bg-emerald-50/50 dark:border-emerald-900 dark:hover:border-emerald-700"
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={STANDARD_DOCUMENT_ACCEPT_STRING}
          className="hidden"
          onChange={handleFileSelect}
        />
        <div className="flex flex-col items-center gap-2">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 group-hover:bg-emerald-200 dark:bg-emerald-950">
            <Upload className="h-5 w-5 text-[#28a745]" />
          </div>
          <p className="text-sm font-medium text-gray-900 dark:text-gray-100">Click to upload or drag and drop</p>
          <p className="text-xs text-gray-500 dark:text-gray-400">{STANDARD_DOCUMENT_UPLOAD_HINT} (Max {maxSize})</p>
        </div>
      </div>
      {pickValidationError ? (
        <p className="text-xs text-red-500" role="alert">
          {pickValidationError}
        </p>
      ) : null}
      {files.length > 0 ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="overflow-hidden rounded-lg border border-gray-200 dark:border-gray-800">
          <table className="w-full">
            <thead>
              <tr className="bg-emerald-50/50 dark:bg-emerald-950/30">
                <th className="p-3 text-left text-xs font-semibold text-[#2d5a45]">#</th>
                <th className="p-3 text-left text-xs font-semibold text-[#2d5a45]">Document Name</th>
                <th className="p-3 text-left text-xs font-semibold text-[#2d5a45]">Type</th>
                <th className="p-3 text-left text-xs font-semibold text-[#2d5a45]">Size</th>
                <th className="p-3 text-left text-xs font-semibold text-[#2d5a45]">Date</th>
                <th className="p-3 text-center text-xs font-semibold text-[#2d5a45]">Action</th>
              </tr>
            </thead>
            <tbody>
              {files.map((f, i) => (
                <tr key={`${f.name}-${i}`} className="border-t border-gray-100 dark:border-gray-800">
                  <td className="p-3 text-sm text-gray-500">{i + 1}</td>
                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      <File className="h-4 w-4 text-emerald-600" />
                      <span className="text-sm font-medium text-gray-900 dark:text-gray-100">{f.name}</span>
                    </div>
                  </td>
                  <td className="p-3">
                    <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
                      {f.type}
                    </span>
                  </td>
                  <td className="p-3 text-sm text-gray-500">{f.size}</td>
                  <td className="p-3 text-sm text-gray-500">{f.date}</td>
                  <td className="p-3 text-center">
                    <button type="button" onClick={() => removeFile(i)} className="p-1 text-red-400 hover:text-red-600">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </motion.div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-gray-200 dark:border-gray-800">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-950/50">
                <th className="w-1/3 p-3 text-left text-xs font-semibold text-gray-500">Document</th>
                <th className="w-1/3 p-3 text-left text-xs font-semibold text-gray-500">Original Name</th>
                <th className="w-1/3 p-3 text-left text-xs font-semibold text-gray-500">Uploaded Name</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-gray-100 dark:border-gray-800">
                <td className="p-3 text-sm text-gray-500" colSpan={3}>
                  <div className="flex items-center justify-center gap-2 py-4">
                    <Upload className="h-4 w-4 text-gray-400" />
                    <span>No documents uploaded yet</span>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export type ReadOnlyUrnDocumentRow = {
  previewUrl: string;
  originalName: string;
  storedName: string;
  /** Present when rows are merged from multiple form subsections (dedupe / display). */
  subsectionKey?: string;
  /** When set, shows optional version badge + History (read-only). */
  streamQuery?: DocumentStreamQuery | null;
};

export type ReadOnlyUrnAllDocumentsRow = ReadOnlyUrnDocumentRow & {
  sectionLabel: string;
  subsectionLabel: string;
  eoiNo: string;
};

function isProbablyImageFile(name: string, url: string): boolean {
  const n = name.toLowerCase();
  const u = url.toLowerCase();
  return /\.(png|jpe?g|gif|webp)$/i.test(n) || /\.(png|jpe?g|gif|webp)(\?|$)/i.test(u);
}

function DocPreviewCell({ previewUrl, originalName }: { previewUrl: string; originalName: string }) {
  const [broken, setBroken] = useState(false);
  if (!previewUrl) {
    return <span className="text-sm text-gray-400">—</span>;
  }
  const showImg = isProbablyImageFile(originalName, previewUrl) && !broken;
  if (showImg) {
    return (
      <a href={previewUrl} target="_blank" rel="noopener noreferrer" className="inline-block">
        <img
          src={previewUrl}
          alt=""
          className="max-h-20 max-w-[120px] rounded border border-gray-200 object-contain dark:border-gray-700"
          onError={() => setBroken(true)}
        />
      </a>
    );
  }
  return (
    <a
      href={previewUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex max-w-full items-start gap-2 text-sm font-medium text-[#28a745] hover:underline dark:text-emerald-400"
    >
      <File className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
      <span className="min-w-0 break-words [overflow-wrap:anywhere]">{originalName || "File"}</span>
    </a>
  );
}

/** Scrollable all-tabs document list for Quick View (section + subsection + file metadata). */
export function ReadOnlyUrnAllDocumentsTable({
  rows,
  emptyLabel = "No documents uploaded yet",
  hideNameMetadata = false,
}: {
  rows: ReadOnlyUrnAllDocumentsRow[];
  emptyLabel?: string;
  hideNameMetadata?: boolean;
}) {
  const showHistory = rows.some((r) => r.streamQuery);
  const colSpan = 3 + (hideNameMetadata ? 0 : 2) + (showHistory ? 1 : 0);

  return (
    <div className="overflow-hidden rounded-lg border border-gray-200 dark:border-gray-800">
      <table className="w-full table-fixed">
        <thead className="sticky top-0 z-[1] bg-gray-50 dark:bg-gray-950/95">
          <tr>
            <th className="w-[18%] p-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400">
              Section
            </th>
            <th className="w-[18%] p-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400">
              Subsection
            </th>
            <th className="w-[28%] p-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400">
              Document
            </th>
            {!hideNameMetadata ? (
              <>
                <th className="w-[16%] min-w-0 p-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400">
                  Original Name
                </th>
                <th className="w-[16%] min-w-0 p-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400">
                  Uploaded Name
                </th>
              </>
            ) : null}
            {showHistory ? (
              <th className="w-[18%] p-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400">
                History
              </th>
            ) : null}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr className="border-t border-gray-100 dark:border-gray-800">
              <td className="p-6 text-center text-sm text-gray-500 dark:text-gray-400" colSpan={colSpan}>
                {emptyLabel}
              </td>
            </tr>
          ) : (
            rows.map((r, i) => (
              <tr key={`${r.sectionLabel}-${r.subsectionLabel}-${r.storedName}-${i}`} className="border-t border-gray-100 dark:border-gray-800">
                <td className="p-3 align-top text-xs font-medium text-[#2d5a45] dark:text-emerald-400">
                  {r.sectionLabel}
                </td>
                <td className="p-3 align-top text-xs text-gray-600 dark:text-gray-300">{r.subsectionLabel}</td>
                <td className="min-w-0 p-3 align-top">
                  <DocPreviewCell previewUrl={r.previewUrl} originalName={r.originalName} />
                </td>
                {!hideNameMetadata ? (
                  <>
                    <td className="min-w-0 p-3 align-top text-sm text-gray-800 break-words [overflow-wrap:anywhere] dark:text-gray-200">
                      {r.originalName}
                    </td>
                    <td className="min-w-0 p-3 align-top text-sm font-medium break-words [overflow-wrap:anywhere] text-gray-900 dark:text-gray-100">
                      {r.storedName}
                    </td>
                  </>
                ) : null}
                {showHistory ? (
                  <td className="min-w-0 p-3 align-top">
                    {r.streamQuery ? (
                      <DocumentVersionHistory
                        streamQuery={r.streamQuery}
                        resolveFileUrl={resolveUploadFileUrl}
                        observeVisibility
                      />
                    ) : (
                      <span className="text-sm text-gray-400">—</span>
                    )}
                  </td>
                ) : null}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

/** Read-only document grid (Document / Original Name / Uploaded Name) for API `product_design_documents` etc. */
export function ReadOnlyUrnDocumentsTable({
  rows,
  emptyLabel = "No documents uploaded yet",
}: {
  rows: ReadOnlyUrnDocumentRow[];
  emptyLabel?: string;
}) {
  const showHistory = rows.some((r) => r.streamQuery);
  const colSpan = showHistory ? 4 : 3;

  return (
    <div className="overflow-hidden rounded-lg border border-gray-200 dark:border-gray-800">
      <table className="w-full table-fixed">
        <thead>
          <tr className="bg-gray-50 dark:bg-gray-950/50">
            <th className="w-[24%] p-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400">Document</th>
            <th className="min-w-0 w-[30%] p-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400">
              Original Name
            </th>
            <th className="min-w-0 w-[28%] p-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400">
              Uploaded Name
            </th>
            {showHistory ? (
              <th className="w-[18%] p-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400">
                History
              </th>
            ) : null}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr className="border-t border-gray-100 dark:border-gray-800">
              <td className="p-6 text-center text-sm text-gray-500 dark:text-gray-400" colSpan={colSpan}>
                {emptyLabel}
              </td>
            </tr>
          ) : (
            rows.map((r, i) => (
              <tr key={`${r.storedName}-${i}`} className="border-t border-gray-100 dark:border-gray-800">
                <td className="min-w-0 p-3 align-top">
                  <DocPreviewCell previewUrl={r.previewUrl} originalName={r.originalName} />
                </td>
                <td className="min-w-0 p-3 align-top text-sm break-words text-gray-800 [overflow-wrap:anywhere] dark:text-gray-200">
                  {r.originalName}
                </td>
                <td className="min-w-0 p-3 align-top text-sm font-medium break-words [overflow-wrap:anywhere] text-gray-900 dark:text-gray-100">
                  {r.storedName}
                </td>
                {showHistory ? (
                  <td className="min-w-0 p-3 align-top">
                    {r.streamQuery ? (
                      <DocumentVersionHistory
                        streamQuery={r.streamQuery}
                        resolveFileUrl={resolveUploadFileUrl}
                        observeVisibility
                      />
                    ) : (
                      <span className="text-sm text-gray-400">—</span>
                    )}
                  </td>
                ) : null}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export function EditableDataEntryTable({
  headers,
  initialRows,
}: {
  headers: string[];
  initialRows: (string | number)[][];
}) {
  const [rows, setRows] = useState(initialRows.map((r) => [...r]));

  const updateCell = (rowIdx: number, colIdx: number, value: string) => {
    setRows((prev) => {
      const updated = prev.map((r) => [...r]);
      updated[rowIdx][colIdx] = value;
      return updated;
    });
  };

  const addRow = () => {
    setRows((prev) => [...prev, Array(headers.length).fill("")]);
  };

  return (
    <div className="space-y-2">
      <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-800">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-emerald-50/50 dark:bg-emerald-950/30">
              {headers.map((h) => (
                <th key={h} className="whitespace-nowrap p-3 text-left text-xs font-semibold text-[#2d5a45]">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i} className="border-t border-gray-100 dark:border-gray-800">
                {row.map((cell, j) => (
                  <td key={j} className="p-1.5">
                    {j === 0 || j === 1 ? (
                      <span className="px-1.5 py-1 text-sm font-medium text-gray-900 dark:text-gray-100">{cell}</span>
                    ) : (
                      <UrnInput
                        type="text"
                        value={String(cell)}
                        onChange={(e) => updateCell(i, j, e.target.value)}
                        className="h-9 py-1.5 text-sm"
                        placeholder="Enter value"
                      />
                    )}
                  </td>
                ))}
              </tr>
            ))}
            <tr className="border-t bg-green-50/30 dark:bg-emerald-950/20">
              {headers.map((_, j) => (
                <td key={j} className="p-1.5">
                  {j < 2 ? (
                    <span className="px-1.5 py-1 text-xs font-medium italic text-[#2d5a45] dark:text-emerald-400">
                      {j === 0 ? "+" : "New entry..."}
                    </span>
                  ) : (
                    <UrnInput type="text" className="h-9 border-emerald-200 py-1.5 dark:border-emerald-800" placeholder="-" />
                  )}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <Button
        variant="outline"
        size="sm"
        onClick={addRow}
        className="gap-1.5 border-emerald-200 text-[#2d5a45] hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-300"
      >
        <Plus className="h-3.5 w-3.5" /> Add Row
      </Button>
    </div>
  );
}

/** Read-only Product Design Examples intro (matches vendor URN Examples accordion). */
export function ProductDesignExamplesIntroductionContent() {
  return (
    <div className="space-y-5 p-6 text-sm text-gray-700 dark:text-gray-300">
      <div>
        <h4 className="text-xl font-medium text-gray-900 dark:text-gray-100">1. Resource Allocation</h4>
        <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
          Provide the details of resources allocated for product design. The resources can be financial, man power (a
          separate department) or infrastructure.
        </p>
        <ul className="mt-2 list-disc space-y-1 pl-6 text-sm">
          <li>Product design team or department details with the structure</li>
          <li>Details of financial allocation and utilization for design improvement in the last three years</li>
        </ul>
      </div>

      <div>
        <h4 className="text-xl font-medium text-gray-900 dark:text-gray-100">2. Employees &amp; Stakeholder Engagement</h4>
        <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
          Provide the details of the Eco-vision to action as per the following for achieving excellence in design of the
          products that would result in environmental, health &amp; wellbeing benefits.
        </p>
        <ul className="mt-2 list-disc space-y-1 pl-6 text-sm">
          <li>Details of employees and stakeholders engagement program</li>
          <li>List down the measures implemented through the engagement programs</li>
        </ul>
      </div>
    </div>
  );
}

/** Read-only Product Design credit intro (matches vendor URN Product Design tab). */
export function ProductDesignIntroductionContent() {
  return (
    <div className="space-y-3 p-6 text-sm text-gray-700 dark:text-gray-300">
      <div className="space-y-1.5">
        <h4 className="text-base font-semibold text-[#2d5a45] dark:text-emerald-400">Intent:</h4>
        <p>
          To design the product holistically considering all the environmental attributes, so as to minimize
          associated impacts
        </p>
      </div>

      <div className="space-y-1.5">
        <h4 className="text-base font-semibold text-[#2d5a45] dark:text-emerald-400">Award of Points:</h4>
        <p>
          Provide the details of the Eco-vision to action as per the following for achieving excellence in design of
          the products that would result in environmental, health &amp; wellbeing benefits.
        </p>
        <ul className="list-disc space-y-2 pl-5 text-gray-600 dark:text-gray-400">
          <li>Eco-vision statement</li>
          <li>
            Strategies adopted, resource allocation, stake holder engagement, implemented measures &amp; impacts
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>At design stage</li>
              <li>At manufacturing stage</li>
            </ul>
          </li>
        </ul>
      </div>

      <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-800">
        <table className="w-full min-w-[640px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-950/50">
              <th className="w-36 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-400">
                Credits
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-400">
                Criteria
              </th>
              <th className="w-32 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-400">
                Credit Points
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            <tr>
              <td className="px-4 py-3 align-top text-gray-800 dark:text-gray-200">1</td>
              <td className="px-4 py-3 align-top text-gray-800 dark:text-gray-200">Product Design</td>
              <td className="px-4 py-3 align-top text-gray-800 dark:text-gray-200" />
            </tr>
            <tr className="bg-[#eaf6ee] dark:bg-emerald-950/30">
              <td className="px-4 py-3 align-top text-gray-800 dark:text-gray-200">Credit 1.1</td>
              <td className="px-4 py-3 align-top text-gray-800 dark:text-gray-200">Eco-vision statement</td>
              <td className="px-4 py-3 align-top text-gray-800 dark:text-gray-200">1</td>
            </tr>
            <tr>
              <td className="px-4 py-3 align-top text-gray-800 dark:text-gray-200" />
              <td className="px-4 py-3 align-top text-gray-800 dark:text-gray-200">
                Strategies adopted, resource allocation, stakeholder engagement, Implemented measures &amp; Impacts
              </td>
              <td className="px-4 py-3 align-top text-gray-800 dark:text-gray-200" />
            </tr>
            <tr>
              <td className="px-4 py-3 align-top text-gray-800 dark:text-gray-200" />
              <td className="px-4 py-3 align-top text-gray-800 dark:text-gray-200">- At design stage of the product</td>
              <td className="px-4 py-3 align-top text-gray-800 dark:text-gray-200">2</td>
            </tr>
            <tr>
              <td className="px-4 py-3 align-top text-gray-800 dark:text-gray-200" />
              <td className="px-4 py-3 align-top text-gray-800 dark:text-gray-200">
                - At manufacturing stage of the product
              </td>
              <td className="px-4 py-3 align-top text-gray-800 dark:text-gray-200">2</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="space-y-1.5">
        <h4 className="text-base font-semibold text-[#2d5a45] dark:text-emerald-400">Exemplary Performance:</h4>
        <p>This credit is not eligible for exemplary performance under Innovation Credit.</p>
      </div>
    </div>
  );
}

export function CreditCriteriaTable({
  creditNo,
  category,
  criteria,
}: {
  creditNo: string;
  category: string;
  criteria: { label: string; sub?: string; points?: number | string }[];
}) {
  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-800">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-gray-50 dark:bg-gray-950/50">
            <th className="w-20 p-3 text-left text-xs font-semibold text-gray-500">CREDITS</th>
            <th className="p-3 text-left text-xs font-semibold text-gray-500">CRITERIA</th>
            <th className="w-28 p-3 text-right text-xs font-semibold text-gray-500">CREDIT POINTS</th>
          </tr>
        </thead>
        <tbody>
          <tr className="border-t border-gray-100 dark:border-gray-800">
            <td className="p-3 text-sm font-medium" rowSpan={criteria.length + 1}>
              {creditNo}
            </td>
            <td className="p-3 text-sm font-semibold" colSpan={2}>
              {category}
            </td>
          </tr>
          {criteria.map((c, i) => (
            <tr key={i} className="border-t border-gray-100 dark:border-gray-800">
              <td className="p-3 text-sm text-gray-600 dark:text-gray-300">
                {c.sub ? (
                  <span className="font-medium text-gray-900 dark:text-gray-100">
                    {c.sub}
                    <br />
                  </span>
                ) : null}
                {c.label}
              </td>
              <td className="p-3 text-right text-sm font-medium">{c.points ?? ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
