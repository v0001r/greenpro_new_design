"use client";

import * as React from "react";
import axios from "axios";
import { FiUploadCloud, FiX } from "react-icons/fi";
import { Button } from "@/components/ui/Button";
import { SingleSelectDropdown } from "@/components/ui/filters/SingleSelectDropdown";
import { formatApiError } from "@/lib/formatApiError";
import { publicPath } from "@/lib/publicPath";
import { cn } from "@/lib/cn";
import type { CategoryRow } from "@/components/category/CategoriesTable";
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
import {
  RAW_MATERIALS_OPTIONS,
  fetchSectorOptions,
  normalizeCategoryNameKey,
  type SectorOption,
  type AddCategoryFormValues,
} from "@/components/category/AddCategoryDrawer";

const GREENPRO_FALLBACK_IMAGE = publicPath("/logo.png");

type EditCategoryDraft = AddCategoryFormValues & { imageLabel: string };

// Drafts keyed by category id to survive remounts during automation.
const editCategoryDrafts = new Map<string, EditCategoryDraft>();

type EditCategoryDrawerProps = {
  open: boolean;
  onClose: () => void;
  category: CategoryRow | null;
  onSave: (id: string, values: AddCategoryFormValues) => Promise<void>;
  existingCategoriesForNameCheck?: ReadonlyArray<{ id: string; name: string }>;
};

const labelClass = "block text-sm font-medium text-gray-700 dark:text-gray-300";
const inputClass =
  "h-10 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-[#28a745] focus:ring-1 focus:ring-[#28a745] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-[#28a745] dark:focus:ring-[#28a745]";
const fieldErrorTextClass = "mt-1 text-sm text-red-600 dark:text-red-400";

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

function getRawMaterialsFromCategory(category: CategoryRow | null): Record<string, boolean> {
  return RAW_MATERIALS_OPTIONS.reduce(
    (acc, k) => ({ ...acc, [k]: !!category?.rawMaterialForms.includes(k) }),
    {} as Record<string, boolean>
  );
}

function RequiredMark() {
  return <span className="ml-1 text-red-500">*</span>;
}

export function EditCategoryDrawer({
  open,
  onClose,
  category,
  onSave,
  existingCategoriesForNameCheck,
}: EditCategoryDrawerProps) {
  const { requestCrop, cropModal } = useImageCropFlow(ADMIN_IMAGE_CROP_PRESETS.category);
  const emptyRawMaterials = React.useMemo(
    () => RAW_MATERIALS_OPTIONS.reduce((acc, key) => ({ ...acc, [key]: false }), {}),
    []
  );
  const [categoryName, setCategoryName] = React.useState("");
  const [sector, setSector] = React.useState("");
  const [image, setImage] = React.useState<File | null>(null);
  const [removeExistingImage, setRemoveExistingImage] = React.useState(false);
  const [imageLabel, setImageLabel] = React.useState("No file chosen");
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
  const [rawMaterials, setRawMaterials] = React.useState<Record<string, boolean>>(() => emptyRawMaterials);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const categoryNameInputRef = React.useRef<HTMLInputElement | null>(null);
  const [sectorOptions, setSectorOptions] = React.useState<SectorOption[]>([
    { value: "", label: "Select sector" },
  ]);
  const [fieldErrors, setFieldErrors] = React.useState<FieldErrors>(EMPTY_FIELD_ERRORS);
  const [submitError, setSubmitError] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const draftKey = category ? String(category.id) : "";

  const upsertDraft = React.useCallback(
    (patch: Partial<EditCategoryDraft>) => {
      if (!draftKey) return;
      const base: EditCategoryDraft =
        editCategoryDrafts.get(draftKey) ?? {
          categoryName,
          sector,
          image,
          imageLabel,
          rawMaterials,
        };
      editCategoryDrafts.set(draftKey, { ...base, ...patch });
    },
    [draftKey, categoryName, sector, image, imageLabel, rawMaterials]
  );

  const clearDraft = React.useCallback(() => {
    if (!draftKey) return;
    editCategoryDrafts.delete(draftKey);
  }, [draftKey]);

  const handleClose = React.useCallback(() => {
    if (isSubmitting) return;
    // Revert unsaved image changes immediately so cancel always restores current image.
    if (category) {
      setCategoryName(category.name ?? "");
      setSector(category.sector ?? "");
      setImage(null);
      setRemoveExistingImage(false);
      setImageLabel("No file chosen");
      setRawMaterials(getRawMaterialsFromCategory(category));
      if (categoryNameInputRef.current) {
        categoryNameInputRef.current.value = category.name ?? "";
      }
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
    setFieldErrors(EMPTY_FIELD_ERRORS);
    setSubmitError("");
    setIsSubmitting(false);
    clearDraft();
    onClose();
  }, [category, clearDraft, onClose, isSubmitting]);

  const handleSectorChange = React.useCallback((v: string) => {
    setSector(v);
    upsertDraft({ sector: v });
    setFieldErrors((prev) => (prev.sector ? { ...prev, sector: "" } : prev));
  }, [upsertDraft]);

  React.useEffect(() => {
    if (!open || !category) return;
    const key = String(category.id);
    const draft = editCategoryDrafts.get(key);
    if (draft) {
      setCategoryName(draft.categoryName ?? "");
      setSector(draft.sector ?? "");
      setImage(draft.image ?? null);
      setRemoveExistingImage(Boolean(draft.removeExistingImage));
      setImageLabel(draft.imageLabel ?? "No file chosen");
      setRawMaterials(draft.rawMaterials ?? emptyRawMaterials);
      if (categoryNameInputRef.current) {
        categoryNameInputRef.current.value = draft.categoryName ?? "";
      }
    } else {
      const initialName = category.name ?? "";
      const initialSector = category.sector ?? "";
      const initialRawMaterials = getRawMaterialsFromCategory(category);

      setCategoryName(initialName);
      setSector(initialSector);
      setImage(null);
      setRemoveExistingImage(false);
      setImageLabel("No file chosen");
      setRawMaterials(initialRawMaterials);
      if (categoryNameInputRef.current) {
        categoryNameInputRef.current.value = initialName;
      }
      editCategoryDrafts.set(key, {
        categoryName: initialName,
        sector: initialSector,
        image: null,
        removeExistingImage: false,
        imageLabel: "No file chosen",
        rawMaterials: initialRawMaterials,
      });
    }
    setFieldErrors(EMPTY_FIELD_ERRORS);
    setSubmitError("");
    setIsSubmitting(false);
  }, [open, category, emptyRawMaterials]);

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
      setRemoveExistingImage(false);
      setImageLabel(cropped.name);
      upsertDraft({ image: cropped, removeExistingImage: false, imageLabel: cropped.name });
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
    if (image) {
      setImage(null);
      setImageLabel("No file chosen");
      upsertDraft({ image: null, imageLabel: "No file chosen" });
    } else if (category?.imageUrl) {
      setRemoveExistingImage(true);
      upsertDraft({ removeExistingImage: true });
    }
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
    if (!category) return;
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
          (c) =>
            c.id !== category.id &&
            normalizeCategoryNameKey(c.name) === normalizeCategoryNameKey(name)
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
    const hasCategoryImage =
      Boolean(image) || Boolean(category.imageUrl && !removeExistingImage);
    if (!hasCategoryImage) {
      next.image = "Category image is required";
    } else if (image) {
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
      await onSave(category.id, {
        categoryName: name,
        sector,
        image,
        removeExistingImage,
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
        setSubmitError("Failed to update category");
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
        aria-label="Edit Category"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-gray-800">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
            Edit Category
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
                  <label htmlFor="edit-category-name" className={labelClass}>
                    Category Name
                    <RequiredMark />
                  </label>
                  <input
                    id="edit-category-name"
                    type="text"
                    defaultValue={categoryName}
                    ref={categoryNameInputRef}
                    onInput={handleCategoryNameInput}
                    onChange={handleCategoryNameInput}
                    disabled={isSubmitting}
                    className={`${inputClass} ${
                      fieldErrors.categoryName
                        ? "border-red-500 focus:border-red-500 focus:ring-red-500 dark:border-red-500"
                        : ""
                    }`}
                    placeholder="Enter category name"
                    maxLength={CATEGORY_NAME_MAX_LENGTH}
                    aria-invalid={!!fieldErrors.categoryName}
                    aria-describedby={
                      fieldErrors.categoryName ? "edit-category-name-error" : undefined
                    }
                  />
                  {fieldErrors.categoryName ? (
                    <p id="edit-category-name-error" className={fieldErrorTextClass} role="alert">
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
                    options={sectorOptions}
                    searchable
                    searchPlaceholder="Search Sector"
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
                  {(() => {
                    const previewSrc =
                      imageObjectUrl ?? (!removeExistingImage ? category?.imageUrl : null);
                    const handleImageAreaClick = () => {
                      if (isSubmitting) return;
                      if (previewSrc) {
                        const newTab = window.open(previewSrc, "_blank", "noopener,noreferrer");
                        if (newTab) newTab.opener = null;
                        return;
                      }
                      fileInputRef.current?.click();
                    };
                    return (
                      <div
                        className="relative h-30 w-full rounded-md border-2 border-dashed border-[#5b9bd5] bg-[#f2f2f2] transition-colors hover:bg-[#ececec] dark:bg-gray-900/60 dark:hover:bg-gray-900"
                        onClick={handleImageAreaClick}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            handleImageAreaClick();
                          }
                        }}
                        aria-label={
                          previewSrc ? "Open category image preview in new tab" : "Upload category image"
                        }
                      >
                        <div className="relative z-10 flex h-full w-full flex-col items-center justify-center px-4 text-center">
                          {previewSrc ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              key={previewSrc}
                              src={previewSrc}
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
                        {(image || (!removeExistingImage && !!category?.imageUrl)) ? (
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
                    );
                  })()}
                  {category?.imageUrl && !image && !removeExistingImage ? (
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Existing image will remain unless you remove it. If you remove it, upload a new image
                      before saving.
                    </p>
                  ) : null}
                  {removeExistingImage ? (
                    <p className="text-xs text-red-600 dark:text-red-400">
                      Current image will be removed when you save.
                    </p>
                  ) : null}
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
                className={`grid grid-cols-1 gap-2 rounded-lg sm:grid-cols-2 ${
                  fieldErrors.rawMaterials
                    ? "border border-red-500 p-2 dark:border-red-500"
                    : ""
                }`}
                aria-describedby={
                  fieldErrors.rawMaterials ? "edit-raw-materials-error" : undefined
                }
              >
                {RAW_MATERIALS_OPTIONS.map((key) => (
                  <div key={key} className="flex items-center gap-2 leading-relaxed">
                    <input
                      id={`edit-raw-${key.replace(/\s+/g, "-").replace(/[()/]/g, "")}`}
                      type="checkbox"
                      checked={rawMaterials[key] ?? false}
                      onChange={(e) =>
                        handleRawMaterialChange(key, e.target.checked)
                      }
                      disabled={isSubmitting}
                      className="h-4 w-4 shrink-0 rounded border-gray-300 accent-[#28a745] focus:ring-[#28a745] dark:border-gray-600 dark:bg-gray-800 dark:accent-[#28a745]"
                    />
                    <label
                      htmlFor={`edit-raw-${key.replace(/\s+/g, "-").replace(/[()/]/g, "")}`}
                      className="cursor-pointer text-sm leading-relaxed text-gray-700 dark:text-gray-300"
                    >
                      {key}
                    </label>
                  </div>
                ))}
              </div>
              {fieldErrors.rawMaterials ? (
                <p id="edit-raw-materials-error" className={fieldErrorTextClass} role="alert">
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
