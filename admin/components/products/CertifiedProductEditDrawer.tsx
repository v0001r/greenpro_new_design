"use client";

import * as React from "react";
import { FiUploadCloud, FiTag, FiX } from "react-icons/fi";
import { Button } from "@/components/ui/Button";
import { LockedFormField } from "@/components/ui/LockedFormField";
import { cn } from "@/lib/cn";
import { resolveMediaUrl } from "@/lib/resolveMediaUrl";
import { normalizeStoredProductImagePath } from "@/lib/storedMediaPath";
import {
  CATEGORY_IMAGE_DIMENSION_LABEL,
} from "@/lib/categoryImageValidation";
import {
  CERTIFIED_PRODUCT_IMAGE_ACCEPT,
  getCertifiedProductImageFormatError,
  validateCertifiedProductImageFile,
} from "@/lib/certifiedProductImageValidation";
import { getProductNameValidationError } from "@/lib/productNameValidation";
import { getProductDescriptionValidationError } from "@/lib/productDescriptionValidation";
import { isValidMongoObjectId } from "@/lib/productMongoId";
import { validTillToHtmlDateInput } from "@/lib/validTillDateInput";
import { scrollToFirstFormError } from "@/lib/scrollToFirstInvalid";
import { useImageCropFlow } from "@/hooks/useImageCropFlow";
import { ADMIN_IMAGE_CROP_PRESETS } from "@/lib/adminImageCropPresets";

export type CertifiedProductEditFormValues = {
  productName: string;
  productCategoryId: string;
  validTillDate: string;
  productDescription: string;
  image: File | null;
  removeExistingImage?: boolean;
};

export type CertifiedProductForEdit = {
  id: string;
  urn: string;
  eoiNumber: string;
  name: string;
  categoryId: string;
  categoryLabel: string;
  productDetails?: string;
  validTillDate?: string;
  /** Stored image URL/path from list or PATCH API. */
  productImage?: string;
};

type CertifiedProductEditDrawerProps = {
  open: boolean;
  product: CertifiedProductForEdit | null;
  categoryOptions: { value: string; label: string }[];
  saving?: boolean;
  onClose: () => void;
  onSave: (values: CertifiedProductEditFormValues) => void | Promise<void>;
};

const labelClass = "block text-sm font-medium text-gray-700 dark:text-gray-300";
const inputClass =
  "h-10 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-[#3d6b4f] focus:ring-1 focus:ring-[#3d6b4f] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-emerald-500 dark:focus:ring-emerald-500";
const textareaClass =
  "min-h-[80px] w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-[#3d6b4f] focus:ring-1 focus:ring-[#3d6b4f] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-emerald-500 dark:focus:ring-emerald-500";
const fieldErrorTextClass = "mt-1 text-sm text-red-600 dark:text-red-400";
const inputErrorClass =
  "border-red-500 focus:border-red-500 focus:ring-red-500 dark:border-red-500 dark:focus:border-red-500 dark:focus:ring-red-500";

type FieldErrors = {
  productName: string;
  productCategoryId: string;
  validTillDate: string;
  productDescription: string;
  image: string;
};

const EMPTY_FIELD_ERRORS: FieldErrors = {
  productName: "",
  productCategoryId: "",
  validTillDate: "",
  productDescription: "",
  image: "",
};

function RequiredMark() {
  return <span className="ml-1 text-red-500">*</span>;
}

function scrollToCertifiedEditFormError(
  root: HTMLElement | null | undefined,
  errors: FieldErrors
) {
  scrollToFirstFormError(root, [
    { hasError: !!errors.productName, selector: "#product-name" },
    { hasError: !!errors.productCategoryId, selector: "#certified-product-category" },
    { hasError: !!errors.validTillDate, selector: "#certified-valid-till-date" },
    { hasError: !!errors.productDescription, selector: "#product-description" },
    { hasError: !!errors.image, selector: "#certified-product-image-area" },
  ]);
}

export function CertifiedProductEditDrawer({
  open,
  product,
  categoryOptions,
  saving = false,
  onClose,
  onSave,
}: CertifiedProductEditDrawerProps) {
  const { requestCrop, cropModal } = useImageCropFlow(ADMIN_IMAGE_CROP_PRESETS.category);
  const [productName, setProductName] = React.useState("");
  const [productCategoryId, setProductCategoryId] = React.useState("");
  const [validTillDate, setValidTillDate] = React.useState("");
  const [productDescription, setProductDescription] = React.useState("");
  const [image, setImage] = React.useState<File | null>(null);
  const [removeExistingImage, setRemoveExistingImage] = React.useState(false);
  const [fieldErrors, setFieldErrors] = React.useState<FieldErrors>(EMPTY_FIELD_ERRORS);
  const [existingPreviewBroken, setExistingPreviewBroken] = React.useState(false);
  const formScrollRef = React.useRef<HTMLDivElement>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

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

  const existingProductImage = normalizeStoredProductImagePath(product?.productImage);
  const existingImageResolvedUrl = existingProductImage
    ? resolveMediaUrl(existingProductImage)
    : null;

  React.useEffect(() => {
    if (product && open) {
      setProductName(product.name ?? "");
      setProductCategoryId(product.categoryId ?? "");
      setValidTillDate(validTillToHtmlDateInput(product.validTillDate));
      setProductDescription(product.productDetails ?? "");
      setImage(null);
      setRemoveExistingImage(false);
      setExistingPreviewBroken(false);
      setFieldErrors(EMPTY_FIELD_ERRORS);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }, [product, open, product?.validTillDate, product?.id, product?.productDetails, product?.productImage]);

  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose, saving]);

  React.useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (saving) return;
    const picked = e.target.files?.[0];
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (picked) {
      const formatErr = getCertifiedProductImageFormatError(picked);
      if (formatErr) {
        setImage(null);
        setFieldErrors((prev) => ({ ...prev, image: formatErr }));
        return;
      }
      const cropped = await requestCrop(picked);
      if (!cropped) return;
      const err = await validateCertifiedProductImageFile(cropped);
      if (err) {
        setImage(null);
        setFieldErrors((prev) => ({ ...prev, image: err }));
        return;
      }
      setImage(cropped);
      setRemoveExistingImage(false);
      setFieldErrors((prev) => (prev.image ? { ...prev, image: "" } : prev));
    } else {
      setImage(null);
      setFieldErrors((prev) => (prev.image ? { ...prev, image: "" } : prev));
    }
  };

  const handleClearSelectedImage = () => {
    if (saving) return;
    if (image) {
      setImage(null);
    } else if (existingImageResolvedUrl) {
      setRemoveExistingImage(true);
    }
    setFieldErrors((prev) => (prev.image ? { ...prev, image: "" } : prev));
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const buildFieldErrors = async (): Promise<FieldErrors> => {
    const next: FieldErrors = { ...EMPTY_FIELD_ERRORS };
    const nameErr = getProductNameValidationError(productName);
    if (nameErr) next.productName = nameErr;

    const categoryId = productCategoryId.trim();
    if (!categoryId) {
      next.productCategoryId = "Product category is missing for this certified product.";
    } else if (!isValidMongoObjectId(categoryId)) {
      next.productCategoryId = "Product category is invalid for this certified product.";
    }

    if (!validTillDate.trim()) {
      next.validTillDate = "Valid till date is required.";
    }

    const detailsErr = getProductDescriptionValidationError(productDescription);
    if (detailsErr) next.productDescription = detailsErr;

    if (image) {
      const imageErr = await validateCertifiedProductImageFile(image);
      if (imageErr) next.image = imageErr;
    }

    return next;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next = await buildFieldErrors();
    setFieldErrors(next);
    if (
      next.productName ||
      next.productCategoryId ||
      next.validTillDate ||
      next.productDescription ||
      next.image
    ) {
      scrollToCertifiedEditFormError(formScrollRef.current, next);
      return;
    }
    void onSave({
      productName,
      productCategoryId,
      validTillDate,
      productDescription,
      image,
      removeExistingImage,
    });
  };

  const handleReset = () => {
    if (product) {
      setProductName(product.name ?? "");
      setProductCategoryId(product.categoryId ?? "");
      setValidTillDate(validTillToHtmlDateInput(product.validTillDate));
      setProductDescription(product.productDetails ?? "");
      setImage(null);
      setRemoveExistingImage(false);
      setFieldErrors(EMPTY_FIELD_ERRORS);
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const hasExistingPreview =
    Boolean(existingImageResolvedUrl) && !removeExistingImage && !existingPreviewBroken;

  const previewSrc = imageObjectUrl ?? (hasExistingPreview ? existingImageResolvedUrl : null);

  const categoryDisplayLabel =
    product?.categoryLabel?.trim() ||
    categoryOptions.find((o) => o.value === productCategoryId)?.label?.trim() ||
    productCategoryId ||
    "—";

  const handleImageAreaClick = () => {
    if (saving) return;
    if (imageObjectUrl) {
      const newTab = window.open(imageObjectUrl, "_blank", "noopener,noreferrer");
      if (newTab) newTab.opener = null;
      return;
    }
    if (hasExistingPreview && existingImageResolvedUrl) {
      const newTab = window.open(existingImageResolvedUrl, "_blank", "noopener,noreferrer");
      if (newTab) newTab.opener = null;
      return;
    }
    fileInputRef.current?.click();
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
        onClick={() => {
          if (!saving) onClose();
        }}
      />
      <aside
        className={`absolute right-0 top-0 flex h-full w-full flex-col border-l border-gray-200 bg-white shadow-xl transition-transform duration-300 ease-in-out dark:border-gray-800 dark:bg-gray-900 sm:w-[560px] ${open ? "translate-x-0" : "translate-x-full"}`}
        role="dialog"
        aria-modal="true"
        aria-label="Edit Certified Product"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
            Edit Product Form
          </h2>
          <Button variant="icon" aria-label="Close" onClick={onClose} disabled={saving}>
            <FiX size={18} />
          </Button>
        </div>

        <form
          id="certified-edit-product-form"
          noValidate
          onSubmit={handleSubmit}
          className="flex flex-1 flex-col overflow-hidden"
        >
          <div
            ref={formScrollRef}
            className="flex-1 overflow-y-auto p-4 pt-0 space-y-4"
          >
            <div className="space-y-1">
              <label htmlFor="product-name" className={labelClass}>
                PRODUCT NAME:
                <RequiredMark />
              </label>
              <input
                id="product-name"
                type="text"
                value={productName}
                onChange={(e) => {
                  setProductName(e.target.value);
                  setFieldErrors((prev) =>
                    prev.productName ? { ...prev, productName: "" } : prev
                  );
                }}
                className={cn(inputClass, fieldErrors.productName && inputErrorClass)}
                placeholder="Product Name"
                disabled={saving}
                aria-invalid={!!fieldErrors.productName}
                aria-describedby={
                  fieldErrors.productName ? "product-name-error" : undefined
                }
              />
              {fieldErrors.productName ? (
                <p id="product-name-error" className={fieldErrorTextClass} role="alert">
                  {fieldErrors.productName}
                </p>
              ) : null}
            </div>

            <LockedFormField
              id="certified-product-category"
              label="Product Category"
              value={categoryDisplayLabel}
              required
              labelIcon={<FiTag size={16} />}
            />
            {fieldErrors.productCategoryId ? (
              <p className={fieldErrorTextClass} role="alert">
                {fieldErrors.productCategoryId}
              </p>
            ) : null}

            <div className="space-y-1">
              <label htmlFor="certified-valid-till-date" className={labelClass}>
                VALID TILL DATE:
                <RequiredMark />
              </label>
              <input
                id="certified-valid-till-date"
                type="date"
                value={validTillDate}
                onChange={(e) => {
                  setValidTillDate(e.target.value);
                  setFieldErrors((prev) =>
                    prev.validTillDate ? { ...prev, validTillDate: "" } : prev
                  );
                }}
                className={cn(inputClass, fieldErrors.validTillDate && inputErrorClass)}
                disabled={saving}
                aria-invalid={!!fieldErrors.validTillDate}
                aria-describedby={
                  fieldErrors.validTillDate ? "valid-till-date-error" : undefined
                }
              />
              {fieldErrors.validTillDate ? (
                <p id="valid-till-date-error" className={fieldErrorTextClass} role="alert">
                  {fieldErrors.validTillDate}
                </p>
              ) : null}
            </div>

            <div className="space-y-1">
              <label htmlFor="product-description" className={labelClass}>
                PRODUCT DESCRIPTION:
                <RequiredMark />
              </label>
              <textarea
                id="product-description"
                value={productDescription}
                onChange={(e) => {
                  setProductDescription(e.target.value);
                  setFieldErrors((prev) =>
                    prev.productDescription ? { ...prev, productDescription: "" } : prev
                  );
                }}
                className={cn(textareaClass, fieldErrors.productDescription && inputErrorClass)}
                placeholder="Product Description"
                rows={4}
                disabled={saving}
                aria-invalid={!!fieldErrors.productDescription}
                aria-describedby={
                  fieldErrors.productDescription ? "product-description-error" : undefined
                }
              />
              {fieldErrors.productDescription ? (
                <p id="product-description-error" className={fieldErrorTextClass} role="alert">
                  {fieldErrors.productDescription}
                </p>
              ) : null}
            </div>

            <div className="space-y-2 min-w-0">
              <label className={labelClass}>
                IMAGE (crop to {CATEGORY_IMAGE_DIMENSION_LABEL})
              </label>
              <div className="space-y-2">
                <div
                  id="certified-product-image-area"
                  className={cn(
                    "relative h-30 w-full rounded-md border-2 border-dashed bg-[#f2f2f2] transition-colors hover:bg-[#ececec] dark:bg-gray-900/60 dark:hover:bg-gray-900",
                    fieldErrors.image
                      ? "border-red-500 dark:border-red-500"
                      : "border-[#5b9bd5]",
                    saving && "pointer-events-none opacity-70"
                  )}
                  onClick={handleImageAreaClick}
                  role="button"
                  tabIndex={saving ? -1 : 0}
                  aria-invalid={!!fieldErrors.image}
                  onKeyDown={(e) => {
                    if (saving) return;
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleImageAreaClick();
                    }
                  }}
                  aria-label={
                    previewSrc ? "Open product image preview in new tab" : "Upload product image"
                  }
                >
                  <div className="relative z-10 flex h-full w-full flex-col items-center justify-center px-4 text-center">
                    {previewSrc ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={previewSrc}
                        src={previewSrc}
                        alt="Uploaded product preview"
                        className="max-h-[84px] max-w-[170px] object-contain"
                        onLoad={(e) => {
                          e.currentTarget.className =
                            "max-h-[84px] max-w-[170px] object-contain";
                        }}
                        onError={() => {
                          if (imageObjectUrl) return;
                          setExistingPreviewBroken(true);
                        }}
                      />
                    ) : (
                      <>
                        <FiUploadCloud size={32} className="text-[#1976d2]" />
                        <p className="mt-1 text-base font-semibold text-[#1976d2]">Upload</p>
                      </>
                    )}
                  </div>
                  {(image || hasExistingPreview) ? (
                    <div className="absolute inset-x-0 top-1 z-20 flex justify-end gap-3 pr-3">
                      <button
                        type="button"
                        disabled={saving}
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
                        disabled={saving}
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
                {existingImageResolvedUrl && hasExistingPreview && !image ? (
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Existing image will remain unless you remove it. If you remove it, upload a new
                    image before saving.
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
                  accept={CERTIFIED_PRODUCT_IMAGE_ACCEPT}
                  className="sr-only"
                  onChange={handleFileChange}
                  disabled={saving}
                />
              </div>
              {fieldErrors.image ? (
                <p className={fieldErrorTextClass} role="alert">
                  {fieldErrors.image}
                </p>
              ) : null}
            </div>
          </div>

          <div className="border-t border-gray-100 px-4 py-3 dark:border-gray-800">
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={handleReset} disabled={saving}>
                Reset
              </Button>
              <Button type="submit" variant="primary" disabled={saving}>
                {saving ? "Updating…" : "Update Product"}
              </Button>
            </div>
          </div>
        </form>
      </aside>
    </div>
    </>
  );
}
