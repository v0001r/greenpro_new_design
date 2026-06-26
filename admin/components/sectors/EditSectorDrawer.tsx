"use client";

import * as React from "react";
import axios from "axios";
import { FiX } from "react-icons/fi";
import { Button } from "@/components/ui/Button";
import { formatApiError } from "@/lib/formatApiError";
import { cn } from "@/lib/cn";
import { scrollToFirstFormError } from "@/lib/scrollToFirstInvalid";
import {
  getSectorNameLiveError,
  getSectorNamePatternErrorForSubmit,
  sanitizeSectorNameInput,
  SECTOR_DESCRIPTION_INPUT_MAX_LENGTH,
  SECTOR_DESCRIPTION_MAX_LENGTH,
  SECTOR_DESCRIPTION_MAX_LEN_MSG,
  SECTOR_NAME_INLINE_ERRORS,
  SECTOR_NAME_MAX_LENGTH,
  SECTOR_NAME_MAX_LEN_MSG,
} from "@/lib/sectorNameRules";
import type { SectorRow } from "@/components/sectors/SectorsTable";

export type EditSectorFormValues = {
  name: string;
  description: string;
  status: boolean;
};

type EditSectorDrawerProps = {
  open: boolean;
  onClose: () => void;
  sector: SectorRow | null;
  onSave: (id: string, values: EditSectorFormValues) => Promise<void>;
};

const labelClass = "block text-sm font-medium text-gray-700 dark:text-gray-300";
const inputClass =
  "h-10 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-[#28a745] focus:ring-1 focus:ring-[#28a745] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-[#28a745] dark:focus:ring-[#28a745]";
const textareaClass =
  "min-h-[88px] w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-[#28a745] focus:ring-1 focus:ring-[#28a745] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-[#28a745] dark:focus:ring-[#28a745]";
const fieldErrorTextClass = "mt-1 text-xs text-red-600 dark:text-red-400";

type FieldErrors = {
  name: string;
  description: string;
};

const EMPTY_FIELD_ERRORS: FieldErrors = {
  name: "",
  description: "",
};

function mapServerValidationToNameError(message: string): string | null {
  const msg = message.trim();
  if (!msg) return null;
  if (/already exists|already exist|duplicate/i.test(msg)) {
    return "Name already exists";
  }
  if (
    /name|sector|already exists|duplicate|required|letters|spaces|maximum|max/i.test(
      msg,
    )
  ) {
    return msg;
  }
  return null;
}

function RequiredMark() {
  return <span className="ml-1 text-red-500">*</span>;
}

export function EditSectorDrawer({
  open,
  onClose,
  sector,
  onSave,
}: EditSectorDrawerProps) {
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [fieldErrors, setFieldErrors] = React.useState<FieldErrors>(EMPTY_FIELD_ERRORS);
  const [submitError, setSubmitError] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const nameInputRef = React.useRef<HTMLInputElement | null>(null);
  const formRef = React.useRef<HTMLFormElement | null>(null);

  const handleNameInput = (
    e: React.FormEvent<HTMLInputElement> | React.ChangeEvent<HTMLInputElement>,
  ) => {
    const input = e.target as HTMLInputElement;
    const rawValue = input.value;
    const {
      value: sanitizedValue,
      hadNumbers,
      hadInvalidChars,
      hadExtraSpaces,
      hitMaxLength,
    } = sanitizeSectorNameInput(rawValue);
    if (hadNumbers || hadInvalidChars || hadExtraSpaces || sanitizedValue !== rawValue) {
      input.value = sanitizedValue;
    }

    const liveError = getSectorNameLiveError(sanitizedValue);
    const atMax =
      hitMaxLength || sanitizedValue.length >= SECTOR_NAME_MAX_LENGTH;

    setName(sanitizedValue);
    setFieldErrors((prev) => ({
      ...prev,
      name: hadNumbers
        ? SECTOR_NAME_INLINE_ERRORS.numbers
        : hadInvalidChars
          ? SECTOR_NAME_INLINE_ERRORS.letters
          : hadExtraSpaces
            ? SECTOR_NAME_INLINE_ERRORS.extraSpaces
            : atMax && !liveError
              ? SECTOR_NAME_MAX_LEN_MSG
              : liveError,
    }));
  };

  const resetFromSector = React.useCallback(
    (s: SectorRow | null) => {
      setName(s?.name ?? "");
      setDescription(s?.description ?? "");
      setFieldErrors(EMPTY_FIELD_ERRORS);
      setSubmitError("");
      setIsSubmitting(false);
      if (nameInputRef.current) {
        nameInputRef.current.value = s?.name ?? "";
      }
    },
    [],
  );

  const handleClose = React.useCallback(() => {
    if (isSubmitting) return;
    if (sector) {
      resetFromSector(sector);
    }
    onClose();
  }, [onClose, resetFromSector, sector, isSubmitting]);

  React.useEffect(() => {
    if (!open) return;
    resetFromSector(sector ?? null);
    const id = window.setTimeout(() => {
      nameInputRef.current?.focus();
    }, 50);
    return () => window.clearTimeout(id);
  }, [open, sector, resetFromSector]);

  React.useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sector) return;
    setSubmitError("");
    const nameFromDom = nameInputRef.current?.value ?? "";
    const resolvedName = (nameFromDom || name).trim();
    const next: FieldErrors = { ...EMPTY_FIELD_ERRORS };
    const nameError = getSectorNamePatternErrorForSubmit(resolvedName);
    if (nameError) {
      next.name = nameError;
    }
    if (description.length > SECTOR_DESCRIPTION_MAX_LENGTH) {
      next.description = SECTOR_DESCRIPTION_MAX_LEN_MSG;
    }

    setFieldErrors(next);
    if (next.name || next.description) {
      scrollToFirstFormError(formRef.current, [
        { hasError: !!next.name, selector: "#edit-sector-name" },
        { hasError: !!next.description, selector: "#edit-sector-description" },
      ]);
      return;
    }

    setIsSubmitting(true);
    try {
      await onSave(sector.id, {
        name: resolvedName,
        description: description.trim(),
        status: sector.status,
      });
      onClose();
    } catch (err) {
      const msg = axios.isAxiosError(err)
        ? formatApiError(err)
        : err instanceof Error
          ? err.message
          : "Failed to update sector";
      const mappedNameError = mapServerValidationToNameError(msg);
      if (mappedNameError) {
        setFieldErrors((prev) => ({ ...prev, name: mappedNameError }));
        scrollToFirstFormError(formRef.current, [
          { hasError: true, selector: "#edit-sector-name" },
        ]);
        setSubmitError("");
      } else {
        setSubmitError(msg);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className={`fixed inset-0 z-50 ${open ? "pointer-events-auto" : "pointer-events-none"}`}
      aria-hidden={!open}
    >
      <div
        className={`absolute inset-0 bg-black/50 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`}
        onClick={handleClose}
      />
      <aside
        className={`absolute right-0 top-0 flex h-[100dvh] min-h-0 w-full flex-col border-l border-gray-200 bg-white shadow-xl transition-transform duration-300 ease-in-out dark:border-gray-800 dark:bg-gray-900 sm:w-[560px] ${open ? "translate-x-0" : "translate-x-full"}`}
        role="dialog"
        aria-modal="true"
        aria-label="Edit Sector"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-gray-800">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
            Edit Sector
          </h2>
          <Button variant="icon" aria-label="Close" onClick={handleClose} disabled={isSubmitting}>
            <FiX size={18} />
          </Button>
        </div>

        <form
          ref={formRef}
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <div
            aria-busy={isSubmitting}
            className={cn(
              "min-h-0 flex-1 space-y-4 overflow-y-auto p-4 pb-24",
              isSubmitting && "pointer-events-none select-none opacity-[0.88]"
            )}
          >
            <div className="space-y-2">
              <label htmlFor="edit-sector-name" className={labelClass}>
                Sector Name
                <RequiredMark />
              </label>
              <input
                id="edit-sector-name"
                type="text"
                defaultValue={name}
                ref={nameInputRef}
                onInput={handleNameInput}
                onChange={handleNameInput}
                className={cn(
                  inputClass,
                  fieldErrors.name &&
                    "border-red-500 focus:border-red-500 focus:ring-red-500 dark:border-red-500",
                )}
                placeholder="Enter sector name"
                aria-invalid={!!fieldErrors.name}
                aria-describedby={fieldErrors.name ? "edit-sector-name-error" : undefined}
              />
              {fieldErrors.name ? (
                <p id="edit-sector-name-error" className={fieldErrorTextClass} role="alert">
                  {fieldErrors.name}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <label htmlFor="edit-sector-description" className={labelClass}>
                Description
              </label>
              <textarea
                id="edit-sector-description"
                value={description}
                onChange={(e) => {
                  const v = e.target.value.slice(0, SECTOR_DESCRIPTION_INPUT_MAX_LENGTH);
                  setDescription(v);
                  setFieldErrors((prev) => ({
                    ...prev,
                    description:
                      v.length > SECTOR_DESCRIPTION_MAX_LENGTH
                        ? SECTOR_DESCRIPTION_MAX_LEN_MSG
                        : "",
                  }));
                }}
                className={cn(
                  textareaClass,
                  fieldErrors.description &&
                    "border-red-500 focus:border-red-500 focus:ring-red-500 dark:border-red-500",
                )}
                placeholder="Add a short description about this sector (optional)"
                maxLength={SECTOR_DESCRIPTION_INPUT_MAX_LENGTH}
                aria-invalid={!!fieldErrors.description}
                aria-describedby={
                  fieldErrors.description
                    ? "edit-sector-description-error"
                    : "edit-sector-description-count"
                }
              />
              <p
                id="edit-sector-description-count"
                className={cn(
                  "text-xs tabular-nums",
                  description.length > SECTOR_DESCRIPTION_MAX_LENGTH
                    ? "font-medium text-red-600 dark:text-red-400"
                    : "text-gray-400 dark:text-gray-500",
                )}
              >
                {description.length}/{SECTOR_DESCRIPTION_MAX_LENGTH} characters
              </p>
              {fieldErrors.description ? (
                <p id="edit-sector-description-error" className={fieldErrorTextClass} role="alert">
                  {SECTOR_DESCRIPTION_MAX_LEN_MSG}
                </p>
              ) : null}
            </div>

          </div>

          {submitError ? (
            <div className="px-4">
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
                {submitError}
              </p>
            </div>
          ) : null}

          <div className="sticky bottom-0 z-10 border-t border-gray-200 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-900">
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={handleClose} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                disabled={isSubmitting || description.length > SECTOR_DESCRIPTION_MAX_LENGTH}
              >
                {isSubmitting ? "Saving..." : "Save"}
              </Button>
            </div>
          </div>
        </form>
      </aside>
    </div>
  );
}

