"use client";

import * as React from "react";
import axios from "axios";
import { FiUploadCloud, FiX } from "react-icons/fi";
import { Button } from "@/components/ui/Button";
import { SingleSelectDropdown } from "@/components/ui/filters/SingleSelectDropdown";
import { api } from "@/lib/api";
import { formatApiError } from "@/lib/formatApiError";
import { cn } from "@/lib/cn";
import { publicPath } from "@/lib/publicPath";
import { useDashboardScrollLock } from "@/hooks/useDashboardScrollLock";
import { useImageCropFlow } from "@/hooks/useImageCropFlow";
import { ADMIN_IMAGE_CROP_PRESETS } from "@/lib/adminImageCropPresets";
import {
  CATEGORY_NAME_MAX_LENGTH,
  CATEGORY_NAME_MAX_LEN_MSG,
  getCategoryNameLiveError,
  getCategoryNamePatternErrorForSubmit,
  sanitizeCategoryNameInput,
} from "@/lib/categoryNameRules";
import {
  CATEGORY_IMAGE_DIMENSION_LABEL,
  validateCategoryImageFile,
} from "@/lib/categoryImageValidation";

const GREENPRO_FALLBACK_IMAGE = publicPath("/logo.png");

/** Normalize for duplicate-name comparison (trim, collapse spaces, case-insensitive). */
export function normalizeCategoryNameKey(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

export const RAW_MATERIALS_OPTIONS = [
  "Elimination of Hazardous Substances",
  "Regional Materials",
  "Green Supply Chain Management",
  "Recovery of Broken Solar Cells / Modules",
  "Elimination of Prohibited Flame Retardants",
  "Reduce Environmental Impact due to Quarrying",
  "Optimization of Raw Mix",
  "Utilization of Alternative Raw Materials (RMC)",
  "Recycled Content",
  "Rapidly Renewable Materials",
  "Elimination of Formaldehyde",
  "Elimination of Ozone Depleting and Global Warming Substances",
  "Elimination of Prohibited Solvents",
  "Utilization of Alternative Raw Materials",
  "Additives",
] as const;

export type AddCategoryFormValues = {
  categoryName: string;
  sector: string;
  image: File | null;
  removeExistingImage?: boolean;
  rawMaterials: Record<string, boolean>;
};

type AddCategoryDraft = AddCategoryFormValues & { imageLabel: string };

// Module-level draft to survive remounts (e.g. automation / test rerenders).
let addCategoryDraft: AddCategoryDraft | null = null;

export type SectorOption = { value: string; label: string };
const DEFAULT_SECTOR_OPTIONS: SectorOption[] = [{ value: "", label: "Select sector" }];
const LEGACY_FALLBACK_SECTORS: SectorOption[] = [
  { value: "1", label: "Building" },
  { value: "2", label: "Insulation Sector" },
];

type ApiSectorItem = {
  id: number | string;
  sector_id?: number | string;
  name: string;
  sector_name?: string;
  status?: number;
};

function parseSectorListResponse(raw: unknown): ApiSectorItem[] {
  if (raw == null || typeof raw !== "object") return [];
  const o = raw as Record<string, unknown>;
  if (o.success === false) return [];
  const data = o.data;
  if (Array.isArray(data)) return data as ApiSectorItem[];
  if (data && typeof data === "object") {
    const d = data as Record<string, unknown>;
    if (Array.isArray(d.items)) return d.items as ApiSectorItem[];
    if (Array.isArray(d.rows)) return d.rows as ApiSectorItem[];
    if (Array.isArray(d.data)) return d.data as ApiSectorItem[];
  }
  if (Array.isArray(o.items)) return o.items as ApiSectorItem[];
  if (Array.isArray(o.rows)) return o.rows as ApiSectorItem[];
  return [];
}

function parseSectorTotal(raw: unknown, fallback: number): number {
  if (raw == null || typeof raw !== "object") return fallback;
  const o = raw as Record<string, unknown>;
  const rootTotal = typeof o.total === "number" ? o.total : null;
  const data = o.data;
  if (data && typeof data === "object") {
    const d = data as Record<string, unknown>;
    const nestedTotal = typeof d.total === "number" ? d.total : null;
    if (nestedTotal != null) return nestedTotal;
  }
  if (rootTotal != null) return rootTotal;
  return fallback;
}

export async function fetchSectorOptions(): Promise<SectorOption[]> {
  try {
    const allItems: ApiSectorItem[] = [];
    let page = 1;
    let total = Number.POSITIVE_INFINITY;
    const limit = 100;
    while (allItems.length < total) {
      const { data: raw } = await api.get<unknown>("/api/sectors", {
        params: { page, limit, order: "asc", sortBy: "name" },
      });
      const items = parseSectorListResponse(raw);
      total = parseSectorTotal(raw, items.length);
      if (items.length === 0) break;
      allItems.push(...items);
      if (items.length < limit) break;
      page += 1;
      if (page > 50) break;
    }

    const mapped = allItems
      .map((x) => ({
        value: String(x.id ?? x.sector_id ?? "").trim(),
        label: String(x.name ?? x.sector_name ?? "").trim(),
      }))
      .filter((x) => x.value && x.label)
      .filter(
        (x, i, arr) =>
          arr.findIndex((y) => y.value === x.value || y.label === x.label) === i
      )
      .sort((a, b) => a.label.localeCompare(b.label));
    if (mapped.length > 0) return [DEFAULT_SECTOR_OPTIONS[0], ...mapped];
    return [DEFAULT_SECTOR_OPTIONS[0], ...LEGACY_FALLBACK_SECTORS];
  } catch {
    return [DEFAULT_SECTOR_OPTIONS[0], ...LEGACY_FALLBACK_SECTORS];
  }
}

/** Options for filter UIs (All + sectors) */
export const SECTOR_FILTER_OPTIONS: { value: string; label: string }[] = [
  { value: "", label: "All" },
  { value: "1", label: "Building" },
  { value: "2", label: "Insulation Sector" },
];

type AddCategoryDrawerProps = {
  open: boolean;
  onClose: () => void;
  onSave: (values: AddCategoryFormValues) => Promise<void> | void;
  existingCategoriesForNameCheck?: ReadonlyArray<{ id: string; name: string }>;
};

const labelClass = "block text-sm font-medium text-gray-700 dark:text-gray-300";
const inputClass =
  "h-10 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-[#28a745] focus:ring-1 focus:ring-[#28a745] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-[#28a745] dark:focus:ring-[#28a745]";

type FieldErrors = {
  categoryName: string;
  sector: string;
  rawMaterials: string;
  image: string;
};

const EMPTY_FIELD_ERRORS: FieldErrors = {
  categoryName: "",
  sector: "",
  rawMaterials: "",
  image: "",
};

const fieldErrorTextClass = "mt-1 text-sm text-red-600 dark:text-red-400";

function RequiredMark() {
  return <span className="ml-1 text-red-500">*</span>;
}

export function AddCategoryDrawer({
  open,
  onClose,
  onSave,
  existingCategoriesForNameCheck,
}: AddCategoryDrawerProps) {
  const { requestCrop, cropModal } = useImageCropFlow(ADMIN_IMAGE_CROP_PRESETS.category);
  const emptyRawMaterials = React.useMemo(
    () => RAW_MATERIALS_OPTIONS.reduce((acc, key) => ({ ...acc, [key]: false }), {}),
    []
  );

  const [categoryName, setCategoryName] = React.useState(() => addCategoryDraft?.categoryName ?? "");
  const [sector, setSector] = React.useState(() => addCategoryDraft?.sector ?? "");
  const [image, setImage] = React.useState<File | null>(() => addCategoryDraft?.image ?? null);
  const [imageLabel, setImageLabel] = React.useState(() => addCategoryDraft?.imageLabel ?? "No file chosen");
  const imageObjectUrl = React.useMemo(() => {
    if (!image) return null;
    try {
      return URL.createObjectURL(image);
    } catch {
      return null;
    }
  }, [image]);
  React.useEffect(() => {
    return () => {
      if (imageObjectUrl) URL.revokeObjectURL(imageObjectUrl);
    };
  }, [imageObjectUrl]);
  const [rawMaterials, setRawMaterials] = React.useState<Record<string, boolean>>(
    () => addCategoryDraft?.rawMaterials ?? emptyRawMaterials
  );
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const categoryNameInputRef = React.useRef<HTMLInputElement | null>(null);
  const [sectorOptions, setSectorOptions] = React.useState<SectorOption[]>(
    DEFAULT_SECTOR_OPTIONS
  );
  const [fieldErrors, setFieldErrors] = React.useState<FieldErrors>(EMPTY_FIELD_ERRORS);
  const [submitError, setSubmitError] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const upsertDraft = React.useCallback(
    (patch: Partial<AddCategoryDraft>) => {
      const base: AddCategoryDraft = addCategoryDraft ?? {
        categoryName,
        sector,
        image,
        imageLabel,
        rawMaterials,
      };
      addCategoryDraft = { ...base, ...patch };
    },
    [categoryName, sector, image, imageLabel, rawMaterials]
  );

  const clearDraft = React.useCallback(() => {
    addCategoryDraft = null;
  }, []);

  const handleClose = React.useCallback(() => {
    if (isSubmitting) return;
    clearDraft();
    onClose();
  }, [clearDraft, onClose, isSubmitting]);

  const handleSectorChange = React.useCallback((v: string) => {
    setSector(v);
    upsertDraft({ sector: v });
    setFieldErrors((prev) => (prev.sector ? { ...prev, sector: "" } : prev));
  }, [upsertDraft]);

  React.useEffect(() => {
    if (!open) return;

    // If the component was remounted while the drawer is still open (common in automation),
    // restore the last draft instead of clearing the form.
    if (addCategoryDraft) {
      setCategoryName(addCategoryDraft.categoryName ?? "");
      setSector(addCategoryDraft.sector ?? "");
      setImage(addCategoryDraft.image ?? null);
      setImageLabel(addCategoryDraft.imageLabel ?? "No file chosen");
      setRawMaterials(addCategoryDraft.rawMaterials ?? emptyRawMaterials);
      if (categoryNameInputRef.current) {
        categoryNameInputRef.current.value = addCategoryDraft.categoryName ?? "";
      }
    } else {
      setCategoryName("");
      setSector("");
      setImage(null);
      setImageLabel("No file chosen");
      setRawMaterials(emptyRawMaterials);
      if (categoryNameInputRef.current) {
        categoryNameInputRef.current.value = "";
      }
    }

    setFieldErrors(EMPTY_FIELD_ERRORS);
    setSubmitError("");
    setIsSubmitting(false);
  }, [open, emptyRawMaterials]);

  React.useEffect(() => {
    if (!open) return;
    let cancelled = false;
    (async () => {
      const options = await fetchSectorOptions();
      if (!cancelled) setSectorOptions(options);
    })();
    return () => {
      cancelled = true;
    };
  }, [open]);

  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, handleClose]);

  useDashboardScrollLock(open);

  React.useEffect(() => {
    if (!open) return;
    addCategoryDraft = {
      categoryName,
      sector,
      image,
      imageLabel,
      rawMaterials,
    };
  }, [open, categoryName, sector, image, imageLabel, rawMaterials]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (isSubmitting) return;
    const picked = e.target.files?.[0];
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (picked) {
      if (!picked.type?.startsWith("image/")) {
        setImage(null);
        setImageLabel("No file chosen");
        upsertDraft({ image: null, imageLabel: "No file chosen" });
        setFieldErrors((prev) => ({ ...prev, image: "Only images are allowed." }));
        return;
      }
      const cropped = await requestCrop(picked);
      if (!cropped) return;
      const imageError = await validateCategoryImageFile(cropped);
      if (imageError) {
        setImage(null);
        setImageLabel("No file chosen");
        upsertDraft({ image: null, imageLabel: "No file chosen" });
        setFieldErrors((prev) => ({ ...prev, image: imageError }));
        return;
      }
      setImage(cropped);
      setImageLabel(cropped.name);
      upsertDraft({ image: cropped, imageLabel: cropped.name });
      setFieldErrors((prev) => (prev.image ? { ...prev, image: "" } : prev));
    } else {
      setImage(null);
      setImageLabel("No file chosen");
      upsertDraft({ image: null, imageLabel: "No file chosen" });
      setFieldErrors((prev) => (prev.image ? { ...prev, image: "" } : prev));
    }
  };

  const handleClearSelectedImage = () => {
    if (isSubmitting) return;
    setImage(null);
    setImageLabel("No file chosen");
    upsertDraft({ image: null, imageLabel: "No file chosen" });
    setFieldErrors((prev) => (prev.image ? { ...prev, image: "" } : prev));
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleRawMaterialChange = (key: string, checked: boolean) => {
    if (isSubmitting) return;
    setRawMaterials((prev) => {
      const next = { ...prev, [key]: checked };
      upsertDraft({ rawMaterials: next });
      if (Object.values(next).some(Boolean)) {
        setFieldErrors((fe) =>
          fe.rawMaterials ? { ...fe, rawMaterials: "" } : fe
        );
      }
      return next;
    });
  };

  const handleCategoryNameInput = (
    e: React.FormEvent<HTMLInputElement> | React.ChangeEvent<HTMLInputElement>
  ) => {
    const input = e.target as HTMLInputElement;
    const rawValue = input.value;
    const {
      value: sanitizedValue,
      hadNumbers,
      hadInvalidChars,
      hadExtraSpaces,
      hitMaxLength,
    } = sanitizeCategoryNameInput(rawValue);
    if (hadNumbers || hadInvalidChars || hadExtraSpaces || sanitizedValue !== rawValue) {
      input.value = sanitizedValue;
    }

    const liveError = getCategoryNameLiveError(sanitizedValue);
    const atMax =
      hitMaxLength || sanitizedValue.length >= CATEGORY_NAME_MAX_LENGTH;

    setCategoryName(sanitizedValue);
    upsertDraft({ categoryName: sanitizedValue });
    setFieldErrors((prev) => ({
      ...prev,
      categoryName: hadNumbers
        ? "Numbers are not allowed in category name"
        : hadInvalidChars
          ? "Special characters are not allowed in category name"
          : hadExtraSpaces
            ? "Only one space at a time between words"
            : atMax && !liveError
              ? CATEGORY_NAME_MAX_LEN_MSG
              : liveError,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError("");
    const nameFromDom = categoryNameInputRef.current?.value ?? "";
    const name = (nameFromDom || categoryName).trim();
    const next: FieldErrors = { ...EMPTY_FIELD_ERRORS };
    if (!name) {
      next.categoryName = "Category name is required";
    } else {
      const patternErr = getCategoryNamePatternErrorForSubmit(name);
      if (patternErr) {
        next.categoryName = patternErr;
      } else if (
        existingCategoriesForNameCheck?.some(
          (c) => normalizeCategoryNameKey(c.name) === normalizeCategoryNameKey(name)
        )
      ) {
        next.categoryName = "A category with this name already exists";
      }
    }
    if (!sector) {
      next.sector = "Please select a sector";
    }
    if (!Object.values(rawMaterials).some(Boolean)) {
      next.rawMaterials = "Select at least one raw material";
    }
    if (!image) {
      next.image = "Category image is required";
    } else {
      const imageError = await validateCategoryImageFile(image);
      if (imageError) next.image = imageError;
    }
    setFieldErrors(next);
    if (next.categoryName || next.sector || next.rawMaterials || next.image) {
      return;
    }
    setIsSubmitting(true);
    try {
      upsertDraft({ categoryName: name });
      await onSave({
        categoryName: name,
        sector,
        image,
        rawMaterials,
      });
      clearDraft();
      onClose();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setSubmitError(formatApiError(err));
      } else if (err instanceof Error) {
        setSubmitError(err.message);
      } else {
        setSubmitError("Failed to add category");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
    {cropModal}
    <div
      className={`fixed inset-0 z-50 ${open ? "pointer-events-auto" : "pointer-events-none"}`}
      aria-hidden={!open}
    >
      <div
        className={`absolute inset-0 bg-black/50 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`}
        onClick={handleClose}
      />
      <aside
        className={`absolute right-0 top-0 flex min-h-0 h-[100dvh] w-full flex-col border-l border-gray-200 bg-white shadow-xl transition-transform duration-300 ease-in-out dark:border-gray-800 dark:bg-gray-900 sm:w-[720px] ${open ? "translate-x-0" : "translate-x-full"}`}
        role="dialog"
        aria-modal="true"
        aria-label="Add Category"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-gray-800">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
            Add Category
          </h2>
          <Button variant="icon" aria-label="Close" onClick={handleClose} disabled={isSubmitting}>
            <FiX size={18} />
          </Button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <div
            aria-busy={isSubmitting}
            className={cn(
              "min-h-0 flex-1 overflow-y-auto p-4 pb-24 space-y-4",
              isSubmitting && "pointer-events-none select-none opacity-[0.88]"
            )}
          >
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-4 min-w-0">
                <div className="space-y-2">
                  <label htmlFor="category-name" className={labelClass}>
                    Category Name
                    <RequiredMark />
                  </label>
                  <input
                    id="category-name"
                    type="text"
                    defaultValue={categoryName}
                    ref={categoryNameInputRef}
                    onInput={handleCategoryNameInput}
                    onChange={handleCategoryNameInput}
                    disabled={isSubmitting}
                    className={cn(
                      inputClass,
                      fieldErrors.categoryName &&
                        "border-red-500 focus:border-red-500 focus:ring-red-500 dark:border-red-500"
                    )}
                    placeholder="Enter category name"
                    maxLength={CATEGORY_NAME_MAX_LENGTH}
                    aria-invalid={!!fieldErrors.categoryName}
                    aria-describedby={
                      fieldErrors.categoryName ? "category-name-error" : undefined
                    }
                  />
                  {fieldErrors.categoryName ? (
                    <p id="category-name-error" className={fieldErrorTextClass} role="alert">
                      {fieldErrors.categoryName}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-2 pt-0.5">
                  <SingleSelectDropdown
                    className={cn("w-full min-w-0 [&>button]:h-[41px]", isSubmitting && "pointer-events-none opacity-70")}
                    dropdownMinWidth="min-w-0"
                    label="Sector"
                    labelClassName={labelClass}
                    required
                    value={sector}
                    onChange={handleSectorChange}
                    // Dropdown component has no native disabled prop; disable via pointer events.
                    options={sectorOptions}
                    searchable
                    searchPlaceholder="Search sector..."
                    listScroll="short"
                    errorMessage={fieldErrors.sector || undefined}
                  />
                </div>
              </div>

              <div className="space-y-2 min-w-0">
                <label className={labelClass}>
                  Image (crop to {CATEGORY_IMAGE_DIMENSION_LABEL})
                  <RequiredMark />
                </label>
                <div className="space-y-2">
                  <div
                    className="relative h-30 w-full rounded-md border-2 border-dashed border-[#5b9bd5] bg-[#f2f2f2] transition-colors hover:bg-[#ececec] dark:bg-gray-900/60 dark:hover:bg-gray-900"
                    onClick={() => {
                      if (isSubmitting) return;
                      if (imageObjectUrl) {
                        const newTab = window.open(imageObjectUrl, "_blank", "noopener,noreferrer");
                        if (newTab) newTab.opener = null;
                        return;
                      }
                      fileInputRef.current?.click();
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (isSubmitting) return;
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        if (imageObjectUrl) {
                          const newTab = window.open(imageObjectUrl, "_blank", "noopener,noreferrer");
                          if (newTab) newTab.opener = null;
                          return;
                        }
                        fileInputRef.current?.click();
                      }
                    }}
                    aria-label={
                      imageObjectUrl
                        ? "Open category image preview in new tab"
                        : "Upload category image"
                    }
                  >
                    <div className="relative z-10 flex h-full w-full flex-col items-center justify-center px-4 text-center">
                      {imageObjectUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          key={imageObjectUrl}
                          src={imageObjectUrl}
                          alt="Uploaded category preview"
                          className="max-h-[84px] max-w-[170px] object-contain"
                          onLoad={(e) => {
                            e.currentTarget.className =
                              "max-h-[84px] max-w-[170px] object-contain";
                          }}
                          onError={(e) => {
                            const target = e.currentTarget;
                            if (target.src.includes(GREENPRO_FALLBACK_IMAGE)) return;
                            target.src = GREENPRO_FALLBACK_IMAGE;
                            target.className =
                              "max-h-[84px] max-w-[170px] object-contain opacity-90";
                          }}
                        />
                      ) : (
                        <>
                          <FiUploadCloud size={32} className="text-[#1976d2]" />
                          <p className="mt-1 text-base font-semibold text-[#1976d2]">Upload</p>
                        </>
                      )}
                    </div>
                    {image ? (
                      <div className="absolute inset-x-0 top-1 z-20 flex justify-end gap-3 pr-3">
                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleClearSelectedImage();
                          }}
                          className="text-xs font-medium text-red-600 underline underline-offset-2 transition-colors hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                        >
                          Remove
                        </button>
                        <button
                          type="button"
                          disabled={isSubmitting}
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
                    accept="image/*"
                    className="sr-only"
                    onChange={handleFileChange}
                    disabled={isSubmitting}
                  />
                </div>
                {fieldErrors.image ? (
                  <p className={fieldErrorTextClass} role="alert">
                    {fieldErrors.image}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="space-y-3">
              <h3 className={labelClass}>
                Raw Materials
                <RequiredMark />
              </h3>
              <div
                className={cn(
                  "grid grid-cols-1 gap-2 rounded-lg sm:grid-cols-2",
                  fieldErrors.rawMaterials &&
                    "border border-red-500 p-2 dark:border-red-500"
                )}
                aria-describedby={
                  fieldErrors.rawMaterials ? "raw-materials-error" : undefined
                }
              >
                {RAW_MATERIALS_OPTIONS.map((key) => (
                  <div key={key} className="flex items-center gap-2 leading-relaxed">
                    <input
                      id={`raw-${key.replace(/\s+/g, "-").replace(/[()/]/g, "")}`}
                      type="checkbox"
                      checked={rawMaterials[key] ?? false}
                      onChange={(e) =>
                        handleRawMaterialChange(key, e.target.checked)
                      }
                      disabled={isSubmitting}
                      className="h-4 w-4 shrink-0 rounded border-gray-300 accent-[#28a745] focus:ring-[#28a745] dark:border-gray-600 dark:bg-gray-800 dark:accent-[#28a745]"
                    />
                    <label
                      htmlFor={`raw-${key.replace(/\s+/g, "-").replace(/[()/]/g, "")}`}
                      className="cursor-pointer text-sm leading-relaxed text-gray-700 dark:text-gray-300"
                    >
                      {key}
                    </label>
                  </div>
                ))}
              </div>
              {fieldErrors.rawMaterials ? (
                <p id="raw-materials-error" className={fieldErrorTextClass} role="alert">
                  {fieldErrors.rawMaterials}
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
              <Button type="submit" variant="primary" disabled={isSubmitting}>
                {isSubmitting ? "Saving..." : "Save"}
              </Button>
            </div>
          </div>
        </form>
      </aside>
    </div>
    </>
  );
}
