"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import RichTextEditor from "@/components/ui/RichTextEditor";
import type { ToolbarAction } from "@/components/ui/RichTextToolbar";
import { UrnLabel } from "./urnProcessPrimitives";

const ADMIN_COMMENT_TOOLBAR_HIDDEN: ToolbarAction[] = ["table", "link"];

/** Same as banner description editor — strip pasted/embedded images from stored HTML. */
function stripImagesFromRichHtml(value: string): string {
  const raw = String(value ?? "");
  if (!raw || !raw.includes("<img")) return raw;
  try {
    const doc = new DOMParser().parseFromString(raw, "text/html");
    doc.querySelectorAll("img").forEach((img) => img.remove());
    return doc.body.innerHTML;
  } catch {
    return raw.replace(/<img\b[^>]*>/gi, "");
  }
}

const SCROLL_PANEL_CLASS = "max-h-80 overflow-y-auto overflow-x-auto";
const FIELD_ERROR_CLASS = "mt-1 text-sm font-medium text-red-600 dark:text-red-400";

function sanitizeNumericInput(value: string): string {
  return String(value ?? "").replace(/\D/g, "");
}

function validateCreditsFields(credits: string, maxCredits: string): {
  creditsError: string | null;
  maxCreditsError: string | null;
} {
  const creditsTrimmed = credits.trim();
  const maxCreditsTrimmed = maxCredits.trim();
  return {
    creditsError: creditsTrimmed ? null : "Credits is required",
    maxCreditsError: maxCreditsTrimmed ? null : "Maximum credits is required",
  };
}

export function AdminRichReviewSection({
  dataKey,
  initialCommentHtml = "",
  initialTechnicalHtml = "",
  onSubmit,
  submitting = false,
  readOnly = false,
  showTechnicalAdvisory = true,
  showCreditsFields = false,
  initialCredits = "",
  initialMaxCredits = "",
  primaryLabel = "Comment",
  secondaryLabel = "Technical Advise",
  submitLabel = "Submit",
  scrollLongCommentPanels = false,
  embedded = false,
  commentError = null,
  onCommentChange,
}: {
  /** Changes when loaded URN / comments change — resets local editor state from server. */
  dataKey: string;
  initialCommentHtml?: string;
  initialTechnicalHtml?: string;
  onSubmit?: (payload: {
    commentHtml: string;
    technicalHtml: string;
    credits: string;
    maxCredits: string;
  }) => void;
  submitting?: boolean;
  /** When true, show stored comments only (no editors or submit). */
  readOnly?: boolean;
  /** Show technical advisory editor only for eligible product status (e.g. productStatus=2). */
  showTechnicalAdvisory?: boolean;
  showCreditsFields?: boolean;
  initialCredits?: string;
  initialMaxCredits?: string;
  primaryLabel?: string;
  secondaryLabel?: string;
  submitLabel?: string;
  /** Cap comment/technical panel height and scroll (Manufacturing Process & Waste Management). */
  scrollLongCommentPanels?: boolean;
  /** Inside collapsible panel — no outer card chrome. */
  embedded?: boolean;
  /** Optional validation shown below the primary comment editor. */
  commentError?: string | null;
  /** Fired when primary comment changes (e.g. to clear external validation). */
  onCommentChange?: () => void;
}) {
  const scrollToCommentEditor = () => {
    if (typeof window === "undefined") return;
    const node = document.querySelector('[aria-label="Admin comment editor"]');
    if (node instanceof HTMLElement) {
      node.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  const [commentHtml, setCommentHtml] = useState(initialCommentHtml);
  const [techHtml, setTechHtml] = useState(initialTechnicalHtml);
  const [credits, setCredits] = useState(sanitizeNumericInput(initialCredits));
  const [maxCredits, setMaxCredits] = useState(sanitizeNumericInput(initialMaxCredits));
  const [creditsError, setCreditsError] = useState<string | null>(null);
  const [maxCreditsError, setMaxCreditsError] = useState<string | null>(null);

  useEffect(() => {
    setCommentHtml(initialCommentHtml);
    setTechHtml(initialTechnicalHtml);
    setCredits(sanitizeNumericInput(initialCredits));
    setMaxCredits(sanitizeNumericInput(initialMaxCredits));
    setCreditsError(null);
    setMaxCreditsError(null);
  }, [dataKey, initialCommentHtml, initialTechnicalHtml, initialCredits, initialMaxCredits]);

  useEffect(() => {
    if (!commentError) return;
    const handle = window.setTimeout(() => {
      scrollToCommentEditor();
    }, 120);
    return () => window.clearTimeout(handle);
  }, [commentError]);

  const fallbackHtml = '<p class="text-sm text-gray-500 dark:text-gray-400">No content.</p>';

  const shellClass = embedded
    ? "space-y-4"
    : "space-y-5 rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900";

  if (readOnly) {
    const commentDisplay = initialCommentHtml?.trim() ? initialCommentHtml : fallbackHtml;
    return (
      <div className={shellClass}>
        {!embedded ? <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Admin comments</h3> : null}

        <div className="space-y-1.5">
          <UrnLabel className="text-[#2d5a45]">{primaryLabel}</UrnLabel>
          <div
            className={`rounded-lg border border-green-200 bg-green-50/30 p-4 dark:border-green-900 dark:bg-green-950/20 ${
              scrollLongCommentPanels ? SCROLL_PANEL_CLASS : ""
            }`}
          >
            <div
              className="article-rich-description min-h-[80px] text-sm text-gray-800 dark:text-gray-200"
              dangerouslySetInnerHTML={{ __html: commentDisplay }}
            />
          </div>
        </div>

        {showTechnicalAdvisory ? (
          <div className="space-y-1.5">
            <UrnLabel className="text-amber-600">{secondaryLabel}</UrnLabel>
            <div
              className={`rounded-lg border border-amber-200 bg-amber-50/30 p-4 dark:border-amber-900 dark:bg-amber-950/20 ${
                scrollLongCommentPanels ? SCROLL_PANEL_CLASS : ""
              }`}
            >
              <div
                className="article-rich-description min-h-[80px] text-sm text-gray-800 dark:text-gray-200"
                dangerouslySetInnerHTML={{
                  __html: initialTechnicalHtml?.trim() ? initialTechnicalHtml : fallbackHtml,
                }}
              />
            </div>
          </div>
        ) : null}
        {showCreditsFields ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <UrnLabel>Credits</UrnLabel>
              <div className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100">
                {credits || "—"}
              </div>
            </div>
            <div className="space-y-1.5">
              <UrnLabel>Max Credits</UrnLabel>
              <div className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100">
                {maxCredits || "—"}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className={shellClass}>
      {!embedded ? (
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Please enter Admin Comments:</h3>
      ) : null}

      <div className="space-y-1.5">
        <UrnLabel className="text-[#2d5a45]">{primaryLabel}</UrnLabel>
        <div
          className={`min-w-0 max-w-full rounded-lg border border-gray-300 bg-white p-1 dark:border-gray-700 dark:bg-gray-950 ${
            scrollLongCommentPanels ? SCROLL_PANEL_CLASS : "overflow-x-auto"
          }`}
          aria-label="Admin comment editor"
        >
          <RichTextEditor
            key={`${dataKey}-comment`}
            pasteAsPlainText
            showCodeViewToggle={false}
            hiddenToolbarActions={ADMIN_COMMENT_TOOLBAR_HIDDEN}
            value={commentHtml}
            onChange={(val) => {
              const next = stripImagesFromRichHtml(val ?? "");
              setCommentHtml(next);
              onCommentChange?.();
            }}
            placeholder="Enter comment..."
            className="w-full max-w-full"
          />
        </div>
        {commentError ? (
          <p className={FIELD_ERROR_CLASS} role="alert">
            {commentError}
          </p>
        ) : null}
      </div>

      {showTechnicalAdvisory ? (
        <div className="space-y-1.5">
          <UrnLabel className="text-amber-600">{secondaryLabel}</UrnLabel>
          <div
            className={`min-w-0 max-w-full rounded-lg border border-gray-300 bg-white p-1 dark:border-gray-700 dark:bg-gray-950 ${
              scrollLongCommentPanels ? SCROLL_PANEL_CLASS : "overflow-x-auto"
            }`}
            aria-label="Technical advisory editor"
          >
            <RichTextEditor
              key={`${dataKey}-tech`}
              pasteAsPlainText
              showCodeViewToggle={false}
              hiddenToolbarActions={ADMIN_COMMENT_TOOLBAR_HIDDEN}
              value={techHtml}
              onChange={(val) => {
                const next = stripImagesFromRichHtml(val ?? "");
                setTechHtml(next);
              }}
              placeholder="Enter technical advise..."
              className="w-full max-w-full"
            />
          </div>
        </div>
      ) : null}
      {showCreditsFields ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <UrnLabel>
              Credits <span className="text-red-600">*</span>
            </UrnLabel>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              value={credits}
              onChange={(e) => {
                const next = sanitizeNumericInput(e.target.value);
                setCredits(next);
                if (creditsError && next.trim()) setCreditsError(null);
              }}
              onPaste={(e) => {
                e.preventDefault();
                const pasted = sanitizeNumericInput(e.clipboardData.getData("text"));
                if (pasted) setCredits((prev) => sanitizeNumericInput(`${prev}${pasted}`));
              }}
              placeholder="Enter numbers only"
              aria-invalid={!!creditsError}
              className={`w-full rounded-lg border px-3 py-2 text-sm text-gray-900 outline-none focus:ring-1 dark:bg-gray-950 dark:text-gray-100 ${
                creditsError
                  ? "border-red-500 focus:border-red-500 focus:ring-red-500/30 dark:border-red-500"
                  : "border-gray-300 focus:border-[#28a745] focus:ring-[#28a745]/30 dark:border-gray-700"
              }`}
            />
            {creditsError ? (
              <p className={FIELD_ERROR_CLASS} role="alert">
                {creditsError}
              </p>
            ) : null}
          </div>
          <div className="space-y-1.5">
            <UrnLabel>
              Max Credits <span className="text-red-600">*</span>
            </UrnLabel>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              value={maxCredits}
              onChange={(e) => {
                const next = sanitizeNumericInput(e.target.value);
                setMaxCredits(next);
                if (maxCreditsError && next.trim()) setMaxCreditsError(null);
              }}
              onPaste={(e) => {
                e.preventDefault();
                const pasted = sanitizeNumericInput(e.clipboardData.getData("text"));
                if (pasted) setMaxCredits((prev) => sanitizeNumericInput(`${prev}${pasted}`));
              }}
              placeholder="Enter numbers only"
              aria-invalid={!!maxCreditsError}
              className={`w-full rounded-lg border px-3 py-2 text-sm text-gray-900 outline-none focus:ring-1 dark:bg-gray-950 dark:text-gray-100 ${
                maxCreditsError
                  ? "border-red-500 focus:border-red-500 focus:ring-red-500/30 dark:border-red-500"
                  : "border-gray-300 focus:border-[#28a745] focus:ring-[#28a745]/30 dark:border-gray-700"
              }`}
            />
            {maxCreditsError ? (
              <p className={FIELD_ERROR_CLASS} role="alert">
                {maxCreditsError}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      <div>
        <Button
          type="button"
          variant="primary"
          size="sm"
          className="bg-[#28a745] hover:bg-[#218838]"
          disabled={submitting}
          onClick={() => {
            if (showCreditsFields) {
              const validation = validateCreditsFields(credits, maxCredits);
              setCreditsError(validation.creditsError);
              setMaxCreditsError(validation.maxCreditsError);
              if (validation.creditsError || validation.maxCreditsError) return;
            }
            onSubmit?.({
              commentHtml,
              technicalHtml: techHtml,
              credits,
              maxCredits,
            });
          }}
        >
          {submitLabel}
        </Button>
      </div>
    </div>
  );
}
