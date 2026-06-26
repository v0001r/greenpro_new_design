"use client";

import * as React from "react";
import {
  FiFileText,
  FiUploadCloud,
  FiX,
} from "react-icons/fi";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/Button";
import { Switch } from "@/components/ui/Switch";
import {
  SingleSelectDropdown,
  type SingleSelectOption,
} from "@/components/ui/filters/SingleSelectDropdown";
import {
  MultiSelectFilter,
  type MultiSelectFilterOption,
} from "@/components/ui/filters/MultiSelectFilter";
import { useDashboardScrollLock } from "@/hooks/useDashboardScrollLock";
import { scrollToFirstFormError } from "@/lib/scrollToFirstInvalid";
import { validateStandardPdfFile, STANDARD_PDF_ACCEPT_STRING } from "@/lib/standardPdfValidation";
import {
  isStandardDuplicateNameError,
} from "@/lib/standardSaveErrors";
import {
  getStandardNameLiveError,
  getStandardNamePatternErrorForSubmit,
  sanitizeStandardNameInput,
  STANDARD_NAME_MAX_LENGTH,
  STANDARD_NAME_MAX_LEN_MSG,
} from "@/lib/standardNameRules";
import {
  openStandardFileById,
  openStandardFileViewUrl,
} from "@/lib/standardFileUrl";
import { toast } from "@/lib/toast";

export type AddStandardFormValues = {
  resourceStandardType: string;
  /** Selected sector ids (numeric id as string). */
  sectorIds: string[];
  /** Edit only: true when the user changed sector assignment (parent sends `sectors` on save). */
  sectorsChanged?: boolean;
  name: string;
  description: string;
  file: File | null;
  removeExistingFile?: boolean;
  status: boolean;
};

type AddStandardDraft = AddStandardFormValues & { fileLabel: string };
// Drafts keyed by "add" or "edit:<id>" to survive remounts/re-renders.
const standardDrafts = new Map<string, AddStandardDraft>();

type AddStandardDrawerProps = {
  open: boolean;
  onClose: () => void;
  onSave: (values: AddStandardFormValues) => void | Promise<void>;
  mode?: "add" | "edit";
  initialValues?: Partial<AddStandardFormValues>;
  /** Full URL to open/preview the current PDF when editing (no new file chosen yet). */
  existingPdfViewUrl?: string | null;
  /** Edit mode: open existing PDF via API (avoids CORS on CloudFront). */
  standardId?: string;
  /** Disables submit while parent saves */
  saving?: boolean;
  /** Stable key for draft persistence (e.g. "add" or "edit:<standardId>"). */
  draftKey?: string;
  /** Options from GET /api/sectors (value = sector id as string). */
  sectorOptions?: MultiSelectFilterOption[];
  /** Parent is loading sectorOptions */
  sectorsLoading?: boolean;
};

/** Name textarea: max height matches Tailwind max-h-40 (10rem). */
const STANDARD_NAME_TEXTAREA_MAX_HEIGHT_PX = 160;

function fitStandardNameTextareaToContent(el: HTMLTextAreaElement | null) {
  if (!el) return;
  el.style.height = "auto";
  const natural = el.scrollHeight;
  const capped = Math.min(natural, STANDARD_NAME_TEXTAREA_MAX_HEIGHT_PX);
  el.style.height = `${capped}px`;
  el.style.overflowY = natural > STANDARD_NAME_TEXTAREA_MAX_HEIGHT_PX ? "auto" : "hidden";
}

/** Match AddCategoryDrawer / EditCategoryDrawer field labels */
const labelClass =
  "block text-sm font-medium text-gray-700 dark:text-gray-300";
const inputClass =
  "h-10 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-[#28a745] focus:ring-1 focus:ring-[#28a745] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-[#28a745] dark:focus:ring-[#28a745]";
/** Name: wraps long text; height grows only with content (see fitStandardNameTextareaToContent). */
const standardNameInputClass =
  "min-h-10 max-h-40 w-full resize-none overflow-x-hidden rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-[#28a745] focus:ring-1 focus:ring-[#28a745] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-[#28a745] dark:focus:ring-[#28a745] break-words [overflow-wrap:anywhere] whitespace-pre-wrap";
const fieldErrorTextClass = "mt-1 text-sm text-red-600 dark:text-red-400";

const RESOURCE_STANDARD_OPTIONS = [
  { value: "", label: "Select" },
  { value: "environmental", label: "Environmental" },
  { value: "energy", label: "Energy" },
  { value: "material", label: "Material" },
  { value: "other", label: "Other" },
];

type FieldErrors = {
  resourceStandardType: string;
  sectorIds: string;
  name: string;
  description: string;
  file: string;
};

const EMPTY_FIELD_ERRORS: FieldErrors = {
  resourceStandardType: "",
  sectorIds: "",
  name: "",
  description: "",
  file: "",
};

const STANDARD_DESCRIPTION_MAX_LENGTH = 500;
/** Allow typing one character past the limit so over-limit validation is visible (then cap). */
const STANDARD_DESCRIPTION_MAX_INPUT_LENGTH = STANDARD_DESCRIPTION_MAX_LENGTH + 1;
const STANDARD_DESCRIPTION_MAX_LEN_MSG =
  "Maximum 500 characters are allowed.";

function clampStandardDescriptionInput(value: string): string {
  return value.slice(0, STANDARD_DESCRIPTION_MAX_INPUT_LENGTH);
}

function RequiredMark() {
  return <span className="ml-1 text-red-500">*</span>;
}

export function AddStandardDrawer({
  open,
  onClose,
  onSave,
  mode = "add",
  initialValues,
  existingPdfViewUrl = null,
  standardId,
  saving = false,
  draftKey,
  sectorOptions = [],
  sectorsLoading = false,
}: AddStandardDrawerProps) {
  const resolvedDraftKey = React.useMemo(() => {
    const k = (draftKey ?? "").trim();
    if (k) return k;
    return mode === "edit" ? "edit" : "add";
  }, [draftKey, mode]);

  const existingDraft = standardDrafts.get(resolvedDraftKey) ?? null;
  const [resourceStandardType, setResourceStandardType] = React.useState(
    () => existingDraft?.resourceStandardType ?? ""
  );
  const [sectorIds, setSectorIds] = React.useState<string[]>(
    () => existingDraft?.sectorIds ?? []
  );
  const [sectorsDirty, setSectorsDirty] = React.useState(false);
  const sectorsDirtyRef = React.useRef(false);
  const [name, setName] = React.useState(() => existingDraft?.name ?? "");
  const [description, setDescription] = React.useState(() => existingDraft?.description ?? "");
  const [status, setStatus] = React.useState(() => existingDraft?.status ?? true);
  const [file, setFile] = React.useState<File | null>(() => existingDraft?.file ?? null);
  const [removeExistingFile, setRemoveExistingFile] = React.useState<boolean>(
    () => Boolean(existingDraft?.removeExistingFile)
  );
  const [fileLabel, setFileLabel] = React.useState(
    () => existingDraft?.fileLabel ?? "No file chosen"
  );
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const nameInputRef = React.useRef<HTMLTextAreaElement | null>(null);
  const formRef = React.useRef<HTMLFormElement | null>(null);
  const [fileError, setFileError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<FieldErrors>(EMPTY_FIELD_ERRORS);

  const fileObjectUrl = React.useMemo(() => {
    if (!file) return null;
    try {
      return URL.createObjectURL(file);
    } catch {
      return null;
    }
  }, [file]);

  React.useEffect(() => {
    return () => {
      if (fileObjectUrl) URL.revokeObjectURL(fileObjectUrl);
    };
  }, [fileObjectUrl]);

  const activePdfPreviewUrl =
    fileObjectUrl ?? (!removeExistingFile ? existingPdfViewUrl?.trim() ?? null : null);

  const activePdfLabel = React.useMemo(() => {
    if (file?.name) return file.name.replace(/\.pdf$/i, "");
    if (existingPdfViewUrl) {
      const withoutQuery = existingPdfViewUrl.split("?")[0].split("#")[0];
      const raw = withoutQuery.split("/").pop() ?? "";
      const decoded = decodeURIComponent(raw);
      const trimmed = decoded.replace(/\.pdf$/i, "").trim();
      if (trimmed) return trimmed;
    }
    return "PDF";
  }, [existingPdfViewUrl, file?.name]);

  const openPdfInNewTab = React.useCallback(() => {
    if (!activePdfPreviewUrl) return;
    try {
      if (activePdfPreviewUrl.startsWith("blob:")) {
        const newTab = window.open(activePdfPreviewUrl, "_blank", "noopener,noreferrer");
        if (newTab) newTab.opener = null;
        return;
      }
      if (mode === "edit" && standardId?.trim()) {
        openStandardFileById(standardId.trim());
        return;
      }
      openStandardFileViewUrl(activePdfPreviewUrl);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Could not open this file.";
      toast.error(msg);
    }
  }, [activePdfPreviewUrl, mode, standardId]);

  const upsertDraft = React.useCallback(
    (patch: Partial<AddStandardDraft>) => {
      const base: AddStandardDraft = standardDrafts.get(resolvedDraftKey) ?? {
        resourceStandardType,
        sectorIds,
        name,
        description,
        file,
        removeExistingFile,
        status,
        fileLabel,
      };
      standardDrafts.set(resolvedDraftKey, { ...base, ...patch });
    },
    [
      resolvedDraftKey,
      resourceStandardType,
      sectorIds,
      name,
      description,
      file,
      removeExistingFile,
      status,
      fileLabel,
    ]
  );

  const clearDraft = React.useCallback(() => {
    standardDrafts.delete(resolvedDraftKey);
  }, [resolvedDraftKey]);

  const handleClose = React.useCallback(() => {
    if (saving) return;
    clearDraft();
    onClose();
  }, [clearDraft, onClose, saving]);

  useDashboardScrollLock(open);

  const handleResourceStandardTypeChange = React.useCallback((v: string) => {
    setResourceStandardType(v);
    upsertDraft({ resourceStandardType: v });
    setFieldErrors((prev) =>
      prev.resourceStandardType ? { ...prev, resourceStandardType: "" } : prev
    );
  }, [upsertDraft]);

  const handleSectorIdsChange = React.useCallback(
    (next: string[]) => {
      sectorsDirtyRef.current = true;
      setSectorIds(next);
      setSectorsDirty(true);
      upsertDraft({ sectorIds: next });
      setFieldErrors((prev) => (prev.sectorIds ? { ...prev, sectorIds: "" } : prev));
    },
    [upsertDraft]
  );

  React.useEffect(() => {
    if (!open) {
      sectorsDirtyRef.current = false;
      return;
    }

    const draft = standardDrafts.get(resolvedDraftKey);
    if (draft) {
      setResourceStandardType(draft.resourceStandardType ?? "");
      setSectorIds(draft.sectorIds ?? []);
      sectorsDirtyRef.current = false;
      setSectorsDirty(false);
      setName(draft.name ?? "");
      setDescription(clampStandardDescriptionInput(draft.description ?? ""));
      setStatus(draft.status ?? true);
      setFile(draft.file ?? null);
      setRemoveExistingFile(Boolean(draft.removeExistingFile));
      setFileLabel(draft.fileLabel ?? "No file chosen");
      if (nameInputRef.current) {
        nameInputRef.current.value = draft.name ?? "";
      }
    } else {
      const nextType = initialValues?.resourceStandardType ?? "";
      const nextSectorIds = initialValues?.sectorIds ?? [];
      const nextName = initialValues?.name ?? "";
      const nextDescription = clampStandardDescriptionInput(
        initialValues?.description ?? ""
      );
      const nextStatus = initialValues?.status ?? true;

      setResourceStandardType(nextType);
      setSectorIds(nextSectorIds);
      sectorsDirtyRef.current = false;
      setSectorsDirty(false);
      setName(nextName);
      setDescription(nextDescription);
      setStatus(nextStatus);
      setFile(null);
      setRemoveExistingFile(false);
      setFileLabel("No file chosen");
      if (nameInputRef.current) {
        nameInputRef.current.value = nextName;
      }
      standardDrafts.set(resolvedDraftKey, {
        resourceStandardType: nextType,
        sectorIds: nextSectorIds,
        name: nextName,
        description: nextDescription,
        status: nextStatus,
        file: null,
        removeExistingFile: false,
        fileLabel: "No file chosen",
      });
    }
    setFileError(null);
    setFieldErrors(EMPTY_FIELD_ERRORS);
    requestAnimationFrame(() => {
      fitStandardNameTextareaToContent(nameInputRef.current);
    });
  }, [
    open,
    resolvedDraftKey,
    initialValues?.resourceStandardType,
    initialValues?.name,
    initialValues?.status,
  ]);

  /** Sync sector ids when edit detail loads — do not overwrite user edits. */
  const initialSectorIdsKey = initialValues?.sectorIds?.join(",") ?? "";
  React.useEffect(() => {
    if (!open || sectorsDirtyRef.current) return;
    const nextSectorIds = initialValues?.sectorIds ?? [];
    const nextKey = nextSectorIds.join(",");

    setSectorIds((prev) => (prev.join(",") === nextKey ? prev : nextSectorIds));

    const draft = standardDrafts.get(resolvedDraftKey);
    if (draft && (draft.sectorIds ?? []).join(",") !== nextKey) {
      standardDrafts.set(resolvedDraftKey, { ...draft, sectorIds: nextSectorIds });
    }
  }, [open, initialSectorIdsKey, resolvedDraftKey]);

  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      handleClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, handleClose]);

  React.useEffect(() => {
    if (!open) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = original;
    };
  }, [open]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] ?? null;
    setFileError(null);
    setFieldErrors((prev) => (prev.file ? { ...prev, file: "" } : prev));

    if (!selected) {
      setFile(null);
      setFileLabel("No file chosen");
      upsertDraft({ file: null, fileLabel: "No file chosen" });
      return;
    }

    const pdfError = validateStandardPdfFile(selected);
    if (pdfError) {
      setFile(null);
      setFileLabel("No file chosen");
      upsertDraft({ file: null, fileLabel: "No file chosen" });
      setFileError(pdfError);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setFile(selected);
    setRemoveExistingFile(false);
    setFileLabel(selected.name);
    upsertDraft({
      file: selected,
      removeExistingFile: false,
      fileLabel: selected.name,
    });
  };

  const handleClearPdf = () => {
    if (file) {
      setFile(null);
      setFileLabel("No file chosen");
      upsertDraft({ file: null, fileLabel: "No file chosen" });
    } else if (mode === "edit" && existingPdfViewUrl) {
      setRemoveExistingFile(true);
      upsertDraft({ removeExistingFile: true });
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleNameInput = (
    e: React.FormEvent<HTMLTextAreaElement> | React.ChangeEvent<HTMLTextAreaElement>
  ) => {
    const input = e.target as HTMLTextAreaElement;
    const rawValue = input.value;
    const {
      value: sanitizedValue,
      hadNumbers,
      hadInvalidChars,
      hadExtraSpaces,
      hitMaxLength,
    } = sanitizeStandardNameInput(rawValue);
    if (hadNumbers || hadInvalidChars || hadExtraSpaces || sanitizedValue !== rawValue) {
      input.value = sanitizedValue;
    }

    const liveError = getStandardNameLiveError(sanitizedValue);
    const atMax =
      hitMaxLength || sanitizedValue.length >= STANDARD_NAME_MAX_LENGTH;

    setName(sanitizedValue);
    upsertDraft({ name: sanitizedValue });
    setFieldErrors((prev) => ({
      ...prev,
      name: hadNumbers
        ? "Numbers are not allowed in name"
        : hadInvalidChars
          ? "Only letters are allowed in name"
          : hadExtraSpaces
            ? "Only single space is allowed between words"
            : atMax && !liveError
              ? STANDARD_NAME_MAX_LEN_MSG
              : liveError,
    }));
    requestAnimationFrame(() => fitStandardNameTextareaToContent(input));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    const nameFromDom = nameInputRef.current?.value ?? "";
    const nextName = (nameFromDom || name).trim();
    const nextErrors: FieldErrors = { ...EMPTY_FIELD_ERRORS };
    if (!resourceStandardType.trim()) {
      nextErrors.resourceStandardType = "Please select a resource standard type";
    }
    if (sectorsLoading) {
      nextErrors.sectorIds = "Please wait for sectors to load";
    } else if (!sectorIds.length) {
      nextErrors.sectorIds = "Please select at least one sector";
    }
    const nameError = getStandardNamePatternErrorForSubmit(nextName);
    if (nameError) {
      nextErrors.name = nameError;
    }
    if (description.length > STANDARD_DESCRIPTION_MAX_LENGTH) {
      nextErrors.description = STANDARD_DESCRIPTION_MAX_LEN_MSG;
    }
    const hasExistingPdf = Boolean(existingPdfViewUrl?.trim()) && !removeExistingFile;
    if (file) {
      const pdfError = validateStandardPdfFile(file);
      if (pdfError) nextErrors.file = pdfError;
    } else if (!hasExistingPdf) {
      nextErrors.file = "Please upload a PDF file";
    }
    setFieldErrors(nextErrors);
    if (
      nextErrors.resourceStandardType ||
      nextErrors.sectorIds ||
      nextErrors.name ||
      nextErrors.description ||
      nextErrors.file
    ) {
      scrollToFirstFormError(formRef.current, [
        { hasError: !!nextErrors.resourceStandardType, selector: "#standard-resource-type" },
        { hasError: !!nextErrors.sectorIds, selector: "#standard-sectors" },
        { hasError: !!nextErrors.name, selector: "#standard-name" },
        { hasError: !!nextErrors.description, selector: "#standard-description" },
        { hasError: !!nextErrors.file, selector: "#standard-file" },
      ]);
      return;
    }
    try {
      await onSave({
        resourceStandardType,
        sectorIds: Array.from(
          new Set(sectorIds.map((id) => String(id ?? "").trim()).filter(Boolean))
        ),
        sectorsChanged: true,
        name: nextName,
        description: description.trim(),
        file,
        removeExistingFile,
        status,
      });
      clearDraft();
      onClose();
    } catch (e) {
      if (isStandardDuplicateNameError(e)) {
        setFieldErrors((prev) => ({ ...prev, name: e.message }));
        requestAnimationFrame(() => {
          scrollToFirstFormError(formRef.current, [
            { hasError: true, selector: "#standard-name" },
          ]);
        });
        return;
      }
      throw e;
    }
  };

  const handleReset = () => {
    if (saving) return;
    const nextType = initialValues?.resourceStandardType ?? "";
    const nextSectorIds = initialValues?.sectorIds ?? [];
    const nextName = initialValues?.name ?? "";
    const nextDescription = clampStandardDescriptionInput(
      initialValues?.description ?? ""
    );
    const nextStatus = initialValues?.status ?? true;
    setResourceStandardType(nextType);
    setSectorIds(nextSectorIds);
    setSectorsDirty(false);
    setName(nextName);
    setDescription(nextDescription);
    setStatus(nextStatus);
    setFile(null);
    setRemoveExistingFile(false);
    setFileLabel("No file chosen");
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (nameInputRef.current) {
      nameInputRef.current.value = nextName;
    }
    standardDrafts.set(resolvedDraftKey, {
      resourceStandardType: nextType,
      sectorIds: nextSectorIds,
      name: nextName,
      description: nextDescription,
      status: nextStatus,
      file: null,
      removeExistingFile: false,
      fileLabel: "No file chosen",
    });
    setFileError(null);
    setFieldErrors(EMPTY_FIELD_ERRORS);
    requestAnimationFrame(() => {
      fitStandardNameTextareaToContent(nameInputRef.current);
    });
  };

  return (
    <div
      className={cn(
        "fixed inset-0 z-50",
        open ? "pointer-events-auto" : "pointer-events-none"
      )}
      aria-hidden={!open}
    >
      <div
        className={cn(
          "absolute inset-0 bg-black/50 transition-opacity duration-300",
          open ? "opacity-100" : "opacity-0"
        )}
          onClick={handleClose}
      />

      <aside
        className={cn(
          "absolute right-0 top-0 flex min-h-0 h-[100dvh] w-full flex-col border-l border-gray-200 bg-white shadow-xl transition-transform duration-300 ease-in-out dark:border-gray-800 dark:bg-gray-900 sm:w-[450px]",
          open ? "translate-x-0" : "translate-x-full"
        )}
        role="dialog"
        aria-modal="true"
        aria-label={mode === "edit" ? "Edit Standard" : "Add Standard"}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-gray-800">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
            {mode === "edit" ? "Edit Standard" : "Add Standard"}
          </h2>
          <Button variant="icon" aria-label="Close" onClick={handleClose} disabled={saving}>
            <FiX size={18} />
          </Button>
        </div>

        <form
          ref={formRef}
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <div
            className={cn(
              "min-h-0 flex-1 overflow-y-auto p-4 pb-24 space-y-4",
              saving && "pointer-events-none select-none opacity-[0.88]"
            )}
            aria-busy={saving}
          >
            <div className="space-y-2">
              <SingleSelectDropdown
                id="standard-resource-type"
                label="Resource Standard Type"
                labelClassName={cn(labelClass, "mb-1")}
                required
                value={resourceStandardType}
                onChange={handleResourceStandardTypeChange}
                options={RESOURCE_STANDARD_OPTIONS}
                searchable
                searchPlaceholder="Search resource standard type..."
                listScroll="short"
                errorMessage={fieldErrors.resourceStandardType || undefined}
              />
            </div>

            <div
              id="standard-sectors"
              className="space-y-2"
              tabIndex={-1}
              aria-invalid={!!fieldErrors.sectorIds}
            >
              <label className={labelClass}>
                Sectors
                <RequiredMark />
              </label>
              <MultiSelectFilter
                label={
                  sectorIds.length
                    ? `${sectorIds.length} selected`
                    : "Select sector(s)"
                }
                values={sectorIds}
                onChange={handleSectorIdsChange}
                options={sectorOptions}
                searchable
                searchPlaceholder="Search sectors..."
                minWidthClassName="min-w-0"
                dropdownWidthClassName="w-full min-w-0"
                className="w-full"
                disabled={sectorsLoading}
              />
              {fieldErrors.sectorIds ? (
                <p className={fieldErrorTextClass}>{fieldErrors.sectorIds}</p>
              ) : null}
            </div>

            <div className="space-y-2">
              <label htmlFor="standard-name" className={labelClass}>
                Name
                <RequiredMark />
              </label>
              <textarea
                id="standard-name"
                defaultValue={name}
                ref={nameInputRef}
                rows={1}
                onInput={handleNameInput}
                onChange={handleNameInput}
                onKeyDown={(e) => {
                  if (e.key === "Enter") e.preventDefault();
                }}
                className={cn(
                  standardNameInputClass,
                  fieldErrors.name &&
                    "border-red-500 focus:border-red-500 focus:ring-red-500 dark:border-red-500"
                )}
                placeholder="Name"
                aria-invalid={!!fieldErrors.name}
                aria-describedby={fieldErrors.name ? "standard-name-error" : undefined}
              />
              {fieldErrors.name ? (
                <p id="standard-name-error" className={fieldErrorTextClass} role="alert">
                  {fieldErrors.name}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <label htmlFor="standard-description" className={labelClass}>
                Description
              </label>
              <textarea
                id="standard-description"
                value={description}
                onChange={(e) => {
                  const next = clampStandardDescriptionInput(e.target.value);
                  setDescription(next);
                  upsertDraft({ description: next });
                  setFieldErrors((prev) =>
                    prev.description ? { ...prev, description: "" } : prev
                  );
                }}
                className={cn(
                  "min-h-[96px] w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-[#28a745] focus:ring-1 focus:ring-[#28a745] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-[#28a745] dark:focus:ring-[#28a745]",
                  (description.length > STANDARD_DESCRIPTION_MAX_LENGTH ||
                    fieldErrors.description) &&
                    "border-red-500 focus:border-red-500 focus:ring-red-500 dark:border-red-500"
                )}
                placeholder="Add standard description"
                maxLength={STANDARD_DESCRIPTION_MAX_INPUT_LENGTH}
                aria-invalid={
                  description.length > STANDARD_DESCRIPTION_MAX_LENGTH ||
                  Boolean(fieldErrors.description)
                }
                aria-describedby={
                  description.length > STANDARD_DESCRIPTION_MAX_LENGTH ||
                  fieldErrors.description
                    ? "standard-description-count standard-description-error"
                    : "standard-description-count"
                }
              />
              <p
                id="standard-description-count"
                className={cn(
                  "text-xs text-gray-400 dark:text-gray-500",
                  (description.length > STANDARD_DESCRIPTION_MAX_LENGTH ||
                    fieldErrors.description) &&
                    "text-red-600 dark:text-red-400"
                )}
              >
                {description.length}/{STANDARD_DESCRIPTION_MAX_LENGTH} characters
              </p>
              {description.length > STANDARD_DESCRIPTION_MAX_LENGTH ||
              fieldErrors.description ? (
                <p
                  id="standard-description-error"
                  className={fieldErrorTextClass}
                  role="alert"
                >
                  {fieldErrors.description || STANDARD_DESCRIPTION_MAX_LEN_MSG}
                </p>
              ) : null}
            </div>

            <div className="flex items-center justify-between gap-3 py-1.5">
              <span className={labelClass}>Status</span>
              <Switch
                size="sm"
                checked={status}
                onClick={() =>
                  setStatus((s) => {
                    const next = !s;
                    upsertDraft({ status: next });
                    return next;
                  })
                }
              />
            </div>

            <div
              id="standard-file"
              className="space-y-2"
              tabIndex={-1}
              aria-invalid={!!fieldErrors.file}
            >
              <label className={labelClass}>
                Document — PDF only (max 5MB)
                {mode === "add" ? <RequiredMark /> : null}
              </label>
              <div className="space-y-2">
                <div className="relative h-40 w-full rounded-md border-2 border-dashed border-[#5b9bd5] bg-[#f2f2f2] transition-colors hover:bg-[#ececec] dark:bg-gray-900/60 dark:hover:bg-gray-900">
                  <div className="relative z-10 flex h-full w-full flex-col items-center justify-center px-4 text-center">
                    {activePdfPreviewUrl ? (
                      <button
                        type="button"
                        onClick={openPdfInNewTab}
                        className="flex max-w-full flex-col items-center rounded-md px-3 py-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1976d2]/60"
                        aria-label="View selected standard pdf"
                      >
                        <span className="mx-auto flex flex-col items-center justify-center">
                          <FiFileText size={34} className="text-red-500" />
                          <span className="mt-1 text-xl font-bold leading-none text-gray-800">
                            PDF
                          </span>
                        </span>
                        <p className="mt-1 max-w-full break-words px-1 text-center text-sm font-medium text-gray-900 [overflow-wrap:anywhere] dark:text-gray-100">
                          {activePdfLabel}
                        </p>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="rounded-md px-3 py-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1976d2]/60"
                        aria-label="Upload standard pdf"
                      >
                        <FiUploadCloud size={42} className="text-[#1976d2]" />
                        <p className="mt-2 text-lg font-semibold text-[#1976d2]">Upload</p>
                      </button>
                    )}
                  </div>
                  {(file || (!removeExistingFile && !!existingPdfViewUrl)) ? (
                    <div className="absolute inset-x-0 top-1 z-20 flex justify-end gap-3 pr-3">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleClearPdf();
                        }}
                        className="text-xs font-medium text-red-600 underline underline-offset-2 transition-colors hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                      >
                        Remove
                      </button>
                      <button
                        type="button"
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
                {removeExistingFile ? (
                  <p className="text-xs text-red-600 dark:text-red-400">
                    Current PDF will be removed when you save.
                  </p>
                ) : null}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={STANDARD_PDF_ACCEPT_STRING}
                  className="sr-only"
                  onChange={handleFileChange}
                />
              </div>
              {fileError ? (
                <p className={fieldErrorTextClass} role="alert">
                  {fileError}
                </p>
              ) : null}
              {fieldErrors.file ? (
                <p className={fieldErrorTextClass} role="alert">
                  {fieldErrors.file}
                </p>
              ) : null}
            </div>
          </div>

          <div className="sticky bottom-0 z-10 border-t border-gray-200 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-900">
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={handleClose} disabled={saving}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                disabled={
                  saving ||
                  sectorsLoading ||
                  description.length > STANDARD_DESCRIPTION_MAX_LENGTH
                }
              >
                {saving ? "Saving..." : "Save"}
              </Button>
            </div>
          </div>
        </form>
      </aside>
    </div>
  );
}

