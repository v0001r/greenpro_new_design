"use client";

import * as React from "react";
import { FiX } from "react-icons/fi";
import { Button } from "@/components/ui/Button";
import RichTextEditor from "@/components/ui/RichTextEditor";
import {
  getNonWhitespaceCount,
  getPassportFieldError,
  PASSPORT_NON_WHITESPACE_MAX,
} from "@/lib/passportValidation";

export type CertifiedPassportUploadProduct = {
  id: string;
  urn: string;
  eoiNumber: string;
  name: string;
};

export type CertifiedPassportUploadValues = {
  passport: string;
};

type CertifiedPassportUploadDrawerProps = {
  open: boolean;
  product: CertifiedPassportUploadProduct | null;
  initialPassport?: string;
  loadingInitialPassport?: boolean;
  saving?: boolean;
  onClose: () => void;
  onSave: (values: CertifiedPassportUploadValues) => void | Promise<void>;
};

const labelClass = "block text-sm font-medium text-gray-700 dark:text-gray-300";
const readonlyClass =
  "h-10 w-full rounded-lg border border-gray-200 bg-gray-100 px-3 py-2 text-sm text-gray-700 dark:border-gray-700 dark:bg-gray-800/60 dark:text-gray-200";
const fieldErrorTextClass = "mt-1 text-sm text-red-600 dark:text-red-400";

const PASSPORT_TOOLBAR_HIDDEN = ["table", "link"] as const;

export function CertifiedPassportUploadDrawer({
  open,
  product,
  initialPassport = "",
  loadingInitialPassport = false,
  saving = false,
  onClose,
  onSave,
}: CertifiedPassportUploadDrawerProps) {
  const [passport, setPassport] = React.useState("");
  const [passportError, setPassportError] = React.useState("");
  const [passportTouched, setPassportTouched] = React.useState(false);
  const [submitAttempted, setSubmitAttempted] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    setPassport(String(initialPassport ?? ""));
    setPassportError("");
    setPassportTouched(false);
    setSubmitAttempted(false);
  }, [open, product?.id, initialPassport]);

  React.useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const handlePassportChange = React.useCallback((next: string) => {
    setPassport(next);
    setPassportTouched(true);
    const error = getPassportFieldError(next);
    setPassportError(error ?? "");
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitAttempted(true);
    const error = getPassportFieldError(passport);
    if (error) {
      setPassportError(error);
      return;
    }
    void onSave({ passport });
  };

  const nonWhitespaceCount = getNonWhitespaceCount(passport);
  const showPassportError = Boolean(passportError && (passportTouched || submitAttempted));

  return (
    <div
      className={`fixed inset-0 z-50 ${open ? "pointer-events-auto" : "pointer-events-none"}`}
      aria-hidden={!open}
    >
      <div
        className={`absolute inset-0 bg-black/50 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`}
        onClick={() => {
          if (!saving) onClose();
        }}
      />
      <aside
        className={`absolute right-0 top-0 flex h-full w-full flex-col border-l border-gray-200 bg-white shadow-xl transition-transform duration-300 ease-in-out dark:border-gray-800 dark:bg-gray-900 sm:w-[560px] ${open ? "translate-x-0" : "translate-x-full"}`}
        role="dialog"
        aria-modal="true"
        aria-label="Passport Upload"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200">Passport Upload</h2>
          <Button variant="icon" aria-label="Close" onClick={onClose} disabled={saving}>
            <FiX size={18} />
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 space-y-4 overflow-y-auto p-4 pt-0">
            <div className="space-y-1">
              <label className={labelClass}>URN NO:</label>
              <div className={readonlyClass}>{product?.urn || "-"}</div>
            </div>
            <div className="space-y-1">
              <label className={labelClass}>EOI NO:</label>
              <div className={readonlyClass}>{product?.eoiNumber || "-"}</div>
            </div>
            <div className="space-y-1">
              <label className={labelClass}>PRODUCT NAME:</label>
              <div className={readonlyClass}>{product?.name || "-"}</div>
            </div>

            <div className="space-y-1">
              <label htmlFor="certified-passport-editor" className={labelClass}>
                Passport
              </label>
              {loadingInitialPassport ? (
                <div className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-500 dark:border-gray-700 dark:bg-gray-800/60 dark:text-gray-400">
                  Loading existing passport details...
                </div>
              ) : (
                <div
                  id="certified-passport-editor"
                  aria-invalid={showPassportError}
                  aria-describedby={showPassportError ? "certified-passport-error" : undefined}
                >
                  <RichTextEditor
                    value={passport}
                    onChange={handlePassportChange}
                    placeholder="Enter passport details..."
                    showCodeViewToggle={false}
                    pasteAsPlainText
                    hiddenToolbarActions={[...PASSPORT_TOOLBAR_HIDDEN]}
                    className={saving ? "pointer-events-none opacity-70" : ""}
                  />
                </div>
              )}
              <p
                className={`text-xs ${
                  nonWhitespaceCount > PASSPORT_NON_WHITESPACE_MAX
                    ? "text-red-600 dark:text-red-400"
                    : "text-gray-500 dark:text-gray-400"
                }`}
              >
                {nonWhitespaceCount} / {PASSPORT_NON_WHITESPACE_MAX} (excluding spaces)
              </p>
              {showPassportError ? (
                <p id="certified-passport-error" className={fieldErrorTextClass} role="alert">
                  {passportError}
                </p>
              ) : null}
            </div>
          </div>

          <div className="border-t border-gray-100 px-4 py-3 dark:border-gray-800">
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={saving || loadingInitialPassport}>
                {saving ? "Saving..." : "Save Passport"}
              </Button>
            </div>
          </div>
        </form>
      </aside>
    </div>
  );
}
