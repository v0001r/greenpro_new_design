"use client";

import type { ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { FieldError, FieldHelp, FieldLabel } from "@/components/summit/SectionCard";
import {
  SUMMIT_PDF_TITLE_MAX_LENGTH,
  SUMMIT_PDF_TITLE_MAX_MSG,
  SUMMIT_PDF_TITLE_MIN_LENGTH,
  SUMMIT_PDF_TITLE_MIN_MSG,
  clampSummitPdfTitleInput,
} from "@/lib/summitFormValidation";

type SummitPdfTitleFieldProps = {
  value: string;
  onChange: (value: string) => void;
  fieldError?: string;
  onClearFieldError?: () => void;
  disabled?: boolean;
  help?: ReactNode;
};

function showsMinError(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed.length < SUMMIT_PDF_TITLE_MIN_LENGTH;
}

function showsMaxError(value: string): boolean {
  return value.length >= SUMMIT_PDF_TITLE_MAX_LENGTH;
}

export function SummitPdfTitleField({
  value,
  onChange,
  fieldError,
  onClearFieldError,
  disabled = false,
  help = "Shown on the download button and used as the download file name.",
}: SummitPdfTitleFieldProps) {
  const showRequiredError = fieldError === "PDF title is required.";
  const showMinError = fieldError === SUMMIT_PDF_TITLE_MIN_MSG || showsMinError(value);
  const showMaxError = fieldError === SUMMIT_PDF_TITLE_MAX_MSG || showsMaxError(value);
  const showOtherError = Boolean(
    fieldError && !showRequiredError && !showMinError && !showMaxError
  );
  const showHelp =
    Boolean(help) && !showRequiredError && !showMinError && !showMaxError && !showOtherError;

  return (
    <div>
      <FieldLabel required>PDF Title</FieldLabel>
      <Input
        value={value}
        placeholder="Enter PDF title"
        onChange={(e) => {
          onClearFieldError?.();
          onChange(clampSummitPdfTitleInput(e.target.value));
        }}
        disabled={disabled}
        maxLength={SUMMIT_PDF_TITLE_MAX_LENGTH}
        autoComplete="off"
        aria-invalid={fieldError || showMinError || showMaxError ? true : undefined}
      />
      {showRequiredError ? <FieldError>{fieldError}</FieldError> : null}
      {showMinError ? <FieldError>{SUMMIT_PDF_TITLE_MIN_MSG}</FieldError> : null}
      {showMaxError ? <FieldError>{SUMMIT_PDF_TITLE_MAX_MSG}</FieldError> : null}
      {showOtherError ? <FieldError>{fieldError}</FieldError> : null}
      {showHelp ? <FieldHelp>{help}</FieldHelp> : null}
    </div>
  );
}
