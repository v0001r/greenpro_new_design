"use client";

import type { ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { FieldError, FieldHelp, FieldLabel } from "@/components/summit/SectionCard";
import {
  SUMMIT_TITLE_MAX_LENGTH,
  SUMMIT_TITLE_MAX_MSG,
  SUMMIT_TITLE_MIN_MSG,
  clampSummitTextInput,
  summitBoundedTextShowsMaxError,
  summitBoundedTextShowsMinError,
} from "@/lib/summitFormValidation";

type SummitBoundedTextFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  fieldError?: string;
  onClearFieldError?: () => void;
  required?: boolean;
  requiredMessage?: string;
  help?: ReactNode;
  disabled?: boolean;
  autoComplete?: string;
  className?: string;
};

export function SummitBoundedTextField({
  label,
  value,
  onChange,
  fieldError,
  onClearFieldError,
  required = false,
  requiredMessage = "This field is required.",
  help,
  disabled = false,
  autoComplete,
  className,
}: SummitBoundedTextFieldProps) {
  const showRequiredError = Boolean(required && fieldError === requiredMessage);
  const showMinError =
    fieldError === SUMMIT_TITLE_MIN_MSG || summitBoundedTextShowsMinError(value);
  const showMaxError =
    fieldError === SUMMIT_TITLE_MAX_MSG || summitBoundedTextShowsMaxError(value);
  const showOtherError = Boolean(
    fieldError && !showRequiredError && !showMinError && !showMaxError
  );
  const showHelp =
    Boolean(help) && !showRequiredError && !showMinError && !showMaxError && !showOtherError;

  return (
    <div>
      <FieldLabel required={required}>{label}</FieldLabel>
      <Input
        value={value}
        onChange={(e) => {
          onClearFieldError?.();
          onChange(clampSummitTextInput(e.target.value));
        }}
        disabled={disabled}
        maxLength={SUMMIT_TITLE_MAX_LENGTH}
        autoComplete={autoComplete}
        aria-invalid={fieldError || showMinError || showMaxError ? true : undefined}
        className={className}
      />
      {showRequiredError ? <FieldError>{fieldError}</FieldError> : null}
      {showMinError ? <FieldError>{SUMMIT_TITLE_MIN_MSG}</FieldError> : null}
      {showMaxError ? <FieldError>{SUMMIT_TITLE_MAX_MSG}</FieldError> : null}
      {showOtherError ? <FieldError>{fieldError}</FieldError> : null}
      {showHelp ? <FieldHelp>{help}</FieldHelp> : null}
    </div>
  );
}
