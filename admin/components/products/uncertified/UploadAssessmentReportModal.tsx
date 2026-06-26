"use client";

import * as React from "react";
import { FiUploadCloud } from "react-icons/fi";
import { FileText } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { useModalActionLock } from "@/hooks/useModalActionLock";
import {
  getUrnAssessmentReportFileError,
} from "@/lib/urnAssessmentReport";

const labelClass = "block text-sm font-medium text-gray-700 dark:text-gray-300";
const fieldErrorTextClass = "mt-1 text-sm text-red-600 dark:text-red-400";

function RequiredMark() {
  return <span className="ml-1 text-red-500">*</span>;
}

export type UploadAssessmentReportModalProps = {
  open: boolean;
  isLoading?: boolean;
  onCancel: () => void | Promise<void>;
  onSubmit: (file: File) => void | Promise<void>;
  title?: string;
};

export function UploadAssessmentReportModal({
  open,
  isLoading = false,
  onCancel,
  onSubmit,
  title = "Upload Assessment Report",
}: UploadAssessmentReportModalProps) {
  const { busy, runLocked } = useModalActionLock(open, isLoading);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [file, setFile] = React.useState<File | null>(null);
  const [fileError, setFileError] = React.useState("");

  React.useEffect(() => {
    if (!open) return;
    setFile(null);
    setFileError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, [open]);

  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) void runLocked(onCancel);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, busy, onCancel, runLocked]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (busy) return;
    const next = e.target.files?.[0] ?? null;
    if (!next) return;

    const typeError = getUrnAssessmentReportFileError(next);
    if (typeError) {
      setFile(null);
      setFileError(typeError);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setFile(next);
    setFileError("");
  };

  const handleClearFile = () => {
    setFile(null);
    setFileError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = () => {
    if (busy) return;
    if (!file) {
      setFileError("File is required.");
      return;
    }
    const typeError = getUrnAssessmentReportFileError(file);
    if (typeError) {
      setFileError(typeError);
      return;
    }
    void runLocked(() => onSubmit(file));
  };

  const handleCancel = () => {
    void runLocked(onCancel);
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[210] flex items-center justify-center bg-black/50 p-3"
      role="presentation"
      data-admin-lock-exempt
      onClick={() => {
        if (busy) return;
        handleCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="upload-assessment-report-title"
        className="w-full max-w-md rounded-xl border border-gray-200 bg-white p-4 shadow-xl sm:p-5 dark:border-gray-800 dark:bg-gray-900"
        onClick={(e) => e.stopPropagation()}
      >
        <h2
          id="upload-assessment-report-title"
          className="text-lg font-bold tracking-tight text-gray-900 dark:text-gray-100"
        >
          {title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-gray-600 dark:text-gray-300">
          Upload a document for the vendor to download from Quick View. ZIP archives and folders are not allowed.
        </p>

        <div className="mt-4 space-y-2 min-w-0">
          <label className={labelClass}>
            File upload
            <RequiredMark />
          </label>
          <div className="space-y-2">
            <div
              className={cn(
                "relative h-30 w-full rounded-md border-2 border-dashed border-[#5b9bd5] bg-[#f2f2f2] transition-colors hover:bg-[#ececec] dark:bg-gray-900/60 dark:hover:bg-gray-900",
                fileError && "border-red-400 dark:border-red-700"
              )}
              onClick={() => {
                if (isLoading) return;
                fileInputRef.current?.click();
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (isLoading) return;
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              aria-label={file ? `Selected file: ${file.name}` : "Upload assessment report file"}
            >
              <div className="relative z-10 flex h-full w-full flex-col items-center justify-center px-4 text-center">
                {file ? (
                  <>
                    <FileText className="h-8 w-8 text-[#1976d2]" aria-hidden />
                    <p className="mt-2 max-w-full truncate text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {file.name}
                    </p>
                  </>
                ) : (
                  <>
                    <FiUploadCloud size={32} className="text-[#1976d2]" />
                    <p className="mt-1 text-base font-semibold text-[#1976d2]">Upload</p>
                  </>
                )}
              </div>
              {file ? (
                <div className="absolute inset-x-0 top-1 z-20 flex justify-end gap-3 pr-3">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleClearFile();
                    }}
                    className="text-xs font-medium text-red-600 underline underline-offset-2 transition-colors hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                  >
                    Remove
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={(e) => {
                      e.stopPropagation();
                      fileInputRef.current?.click();
                    }}
                    className="text-xs font-medium text-[#1976d2] underline underline-offset-2 transition-colors hover:text-[#145fb1] dark:text-blue-400 dark:hover:text-blue-300"
                  >
                    Replace
                  </button>
                </div>
              ) : null}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              className="sr-only"
              onChange={handleFileChange}
              disabled={busy}
            />
          </div>
          {fileError ? (
            <p className={fieldErrorTextClass} role="alert">
              {fileError}
            </p>
          ) : null}
        </div>

        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={handleCancel} disabled={busy}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="primary"
            disabled={busy || !file}
            onClick={handleSubmit}
          >
            {busy ? "Uploading..." : "Upload"}
          </Button>
        </div>
      </div>
    </div>
  );
}
