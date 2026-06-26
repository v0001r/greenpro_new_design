"use client";

import * as React from "react";
import { FiHash, FiTag, FiUploadCloud, FiX } from "react-icons/fi";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import type { ManufacturerRecord } from "@/lib/manufacturerApi";
import { getPublicApiBaseUrl } from "@/lib/api";
import { publicPath } from "@/lib/publicPath";
import { splitStoredContactPhone } from "@/lib/phoneValidation";
import {
  getManufacturerVendorEmailFormatError,
  getManufacturerVendorFieldErrorsFromApi,
} from "@/lib/manufacturerEditEmailValidation";
import {
  filterVerifiedGpInternalIdInput,
  getManufacturerNameSubmitError,
  getManufacturerVendorNameLiveError,
  getVendorNameOnChangeError,
  getVendorNameSubmitError,
  MANUFACTURER_VENDOR_NAME_MAX_LENGTH,
  sanitizeLetterNameField,
  sanitizeVerifiedTwoLetterInitial,
  validateVendorPhoneOnChange,
  validateVendorPhoneSubmit,
} from "@/lib/manufacturerEditFieldValidation";
import {
  getVerifiedManufacturerImagePresenceError,
  MANUFACTURER_IMAGE_ACCEPT,
  MANUFACTURER_IMAGE_INVALID_TYPE_MSG,
  validateManufacturerImageFile,
} from "@/lib/manufacturerImageValidation";
import { useImageCropFlow } from "@/hooks/useImageCropFlow";
import { ADMIN_IMAGE_CROP_PRESETS } from "@/lib/adminImageCropPresets";
import { CountryCodeSelector } from "@/components/CountryCodeSelector";

const GREENPRO_FALLBACK_IMAGE = publicPath("/logo.png");

export type EditManufacturerSavePayload = {
  manufacturerName: string;
  gpInternalId?: string;
  manufacturerInitial?: string;
  vendor_name?: string;
  vendor_email: string;
  vendor_phone: string;
  image: File | null;
  removeExistingImage?: boolean;
};

type EditManufacturerDrawerProps = {
  open: boolean;
  manufacturer: ManufacturerRecord | null;
  onClose: () => void;
  onSave: (payload: EditManufacturerSavePayload) => Promise<void> | void;
  saving?: boolean;
};

const labelClass = "block text-sm font-medium text-gray-700 dark:text-gray-300";
const inputClass =
  "h-10 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-[#28a745] focus:ring-1 focus:ring-[#28a745] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-[#28a745] dark:focus:ring-[#28a745]";
/** Non-editable fields — same ash styling as Company Name on vendor profile edit. */
const readOnlyInputClass =
  "h-10 w-full rounded-lg border border-gray-200 bg-gray-50 py-2 pl-10 pr-3 text-sm text-gray-600 cursor-not-allowed outline-none placeholder:text-gray-400 focus:border-gray-200 focus:ring-0 disabled:bg-gray-50 disabled:text-gray-600 disabled:cursor-not-allowed dark:border-gray-200 dark:bg-gray-50 dark:text-gray-600";
/** Applied to editable inputs while save is in progress (vendor Company Name ash look). */
const savingLockedInputClass =
  "disabled:bg-gray-50 disabled:text-gray-600 disabled:cursor-not-allowed disabled:opacity-100 dark:disabled:bg-gray-50 dark:disabled:text-gray-600";
const fieldErrorTextClass = "mt-1 text-sm text-red-600 dark:text-red-400";
const DEFAULT_VENDOR_PHONE_DIAL = "+91";
const NON_INDIA_PHONE_MAX_DIGITS = 15;

function limitVendorPhoneNationalDigits(dialCode: string, raw: string): string {
  const digits = String(raw ?? "").replace(/\D/g, "");
  if (dialCode === DEFAULT_VENDOR_PHONE_DIAL) return digits.slice(0, 10);
  return digits.slice(0, NON_INDIA_PHONE_MAX_DIGITS);
}
const manufacturerImageDropzoneClass =
  "relative h-52 w-full rounded-md border-2 border-dashed border-[#5b9bd5] bg-[#f2f2f2] transition-colors hover:bg-[#ececec] dark:bg-gray-900/60 dark:hover:bg-gray-900";

function ReadOnlyManufacturerField({
  value,
  placeholder = "—",
  icon: Icon,
  "aria-label": ariaLabel,
}: {
  value: string;
  placeholder?: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  "aria-label"?: string;
}) {
  return (
    <div className="relative">
      <Icon
        size={18}
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
        aria-hidden
      />
      <input
        className={readOnlyInputClass}
        value={value}
        readOnly
        disabled
        tabIndex={-1}
        aria-readonly="true"
        aria-disabled="true"
        aria-label={ariaLabel}
        placeholder={placeholder}
      />
    </div>
  );
}

function RequiredMark() {
  return <span className="ml-1 text-red-500">*</span>;
}

function resolveManufacturerImageUrl(rawPath: string | undefined): string | null {
  const value = String(rawPath ?? "").trim();
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) return value;
  const base = getPublicApiBaseUrl().replace(/\/+$/, "");
  if (!base) return null;
  if (value.startsWith("/")) return `${base}${value}`;
  if (value.startsWith("uploads/")) return `${base}/${value}`;
  return `${base}/uploads/${value}`;
}

function resolveManufacturerImageFromRecord(m: ManufacturerRecord | null | undefined): string | null {
  if (!m) return null;
  const raw = m.manufacturerImage ?? m.manufacturer_image;
  return resolveManufacturerImageUrl(raw);
}

export function EditManufacturerDrawer({
  open,
  manufacturer,
  onClose,
  onSave,
  saving = false,
}: EditManufacturerDrawerProps) {
  const { requestCrop, cropModal, dimensionLabel } = useImageCropFlow(
    ADMIN_IMAGE_CROP_PRESETS.square400
  );
  const [manufacturerName, setManufacturerName] = React.useState("");
  const [gpInternalId, setGpInternalId] = React.useState("");
  const [manufacturerInitial, setManufacturerInitial] = React.useState("");
  const [vendorName, setVendorName] = React.useState("");
  const [vendorEmail, setVendorEmail] = React.useState("");
  const [vendorPhoneDial, setVendorPhoneDial] = React.useState(DEFAULT_VENDOR_PHONE_DIAL);
  const [vendorPhoneNational, setVendorPhoneNational] = React.useState("");
  const [image, setImage] = React.useState<File | null>(null);
  const [removeExistingImage, setRemoveExistingImage] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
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
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const formLocked = saving || isSubmitting;

  /* eslint-disable react-hooks/set-state-in-effect -- reinitialize form when drawer opens for a manufacturer */
  React.useEffect(() => {
    if (!open || !manufacturer) return;
    const unverified = Number(manufacturer.manufacturerStatus) === 0;
    setManufacturerName(sanitizeLetterNameField(manufacturer.manufacturerName ?? ""));
    if (unverified) {
      setGpInternalId(String(manufacturer.gpInternalId ?? "").trim());
      setManufacturerInitial(String(manufacturer.manufacturerInitial ?? "").trim());
    } else {
      setGpInternalId(filterVerifiedGpInternalIdInput(manufacturer.gpInternalId ?? ""));
      setManufacturerInitial(sanitizeVerifiedTwoLetterInitial(manufacturer.manufacturerInitial ?? ""));
    }
    setVendorName(sanitizeLetterNameField(manufacturer.vendor_name ?? ""));
    setVendorEmail(manufacturer.vendor_email ?? "");
    const split = splitStoredContactPhone(manufacturer.vendor_phone ?? "");
    const dialCode = split.dialCode || DEFAULT_VENDOR_PHONE_DIAL;
    setVendorPhoneDial(dialCode);
    setVendorPhoneNational(limitVendorPhoneNationalDigits(dialCode, split.nationalDigits ?? ""));
    setImage(null);
    setRemoveExistingImage(false);
    setErrors({});
  }, [open, manufacturer]);
  /* eslint-enable react-hooks/set-state-in-effect */

  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving && !isSubmitting) onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose, saving, isSubmitting]);

  React.useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    const body = document.body;
    const main = document.getElementById("dashboard-main-scroll");

    const prevHtml = html.style.overflow;
    const prevBody = body.style.overflow;
    const prevMainOverflow = main?.style.overflow ?? "";
    const prevMainOverscrollY = main?.style.overscrollBehaviorY ?? "";

    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    if (main) {
      main.style.overflow = "hidden";
      main.style.overscrollBehaviorY = "none";
    }

    return () => {
      html.style.overflow = prevHtml;
      body.style.overflow = prevBody;
      if (main) {
        main.style.overflow = prevMainOverflow;
        main.style.overscrollBehaviorY = prevMainOverscrollY;
      }
    };
  }, [open]);

  const setFieldError = React.useCallback((key: string, message: string | undefined) => {
    setErrors((prev) => {
      const next = { ...prev };
      if (message) next[key] = message;
      else delete next[key];
      return next;
    });
  }, []);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (formLocked) return;
    const picked = e.target.files?.[0] ?? null;
    if (fileInputRef.current) fileInputRef.current.value = "";
    const m = manufacturer;
    if (!picked) {
      setImage(null);
      if (m && Number(m.manufacturerStatus) !== 0) {
        setFieldError(
          "image",
          getVerifiedManufacturerImagePresenceError({
            newImageFile: null,
            removeExistingImage,
            existingImageResolvedUrl: resolveManufacturerImageFromRecord(m),
          })
        );
      } else {
        setFieldError("image", undefined);
      }
      return;
    }
    if (!picked.type?.startsWith("image/")) {
      setImage(null);
      setFieldError("image", MANUFACTURER_IMAGE_INVALID_TYPE_MSG);
      return;
    }
    const cropped = await requestCrop(picked);
    if (!cropped) return;
    const imageErr = await validateManufacturerImageFile(cropped);
    if (imageErr) {
      setImage(null);
      setFieldError("image", imageErr);
      return;
    }
    setFieldError("image", undefined);
    setImage(cropped);
    setRemoveExistingImage(false);
  };

  const handleClearImage = () => {
    if (formLocked) return;
    const m = manufacturer;
    if (!m) return;
    const recordIsUnverified = Number(m.manufacturerStatus) === 0;
    if (image) {
      setImage(null);
      if (!recordIsUnverified) {
        setFieldError(
          "image",
          getVerifiedManufacturerImagePresenceError({
            newImageFile: null,
            removeExistingImage,
            existingImageResolvedUrl: resolveManufacturerImageFromRecord(m),
          })
        );
      } else {
        setFieldError("image", undefined);
      }
    } else if (resolveManufacturerImageFromRecord(m)) {
      setRemoveExistingImage(true);
      if (!recordIsUnverified) {
        setFieldError(
          "image",
          getVerifiedManufacturerImagePresenceError({
            newImageFile: null,
            removeExistingImage: true,
            existingImageResolvedUrl: resolveManufacturerImageFromRecord(m),
          })
        );
      } else {
        setFieldError("image", undefined);
      }
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  if (!open || !manufacturer) return <>{cropModal}</>;

  const isUnverified = Number(manufacturer.manufacturerStatus) === 0;

  return (
    <>
    {cropModal}
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/50" onClick={() => !formLocked && onClose()} />
      <aside
        className="absolute right-0 top-0 flex h-[100dvh] w-full max-w-[620px] flex-col border-l border-gray-200 bg-white shadow-xl dark:border-gray-800 dark:bg-gray-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-gray-800">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
            Edit Manufacturer
          </h2>
          <Button variant="icon" aria-label="Close" onClick={onClose} disabled={formLocked}>
            <FiX size={18} />
          </Button>
        </div>

        <form
          noValidate
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={async (e) => {
            e.preventDefault();
            if (formLocked) return;
            setIsSubmitting(true);
            try {
              const nextErrors: Record<string, string> = {};
              const nameSubmitErr = getManufacturerNameSubmitError(manufacturerName);
              if (nameSubmitErr) nextErrors.manufacturerName = nameSubmitErr;

              const vendorNameSubmitErr = getVendorNameSubmitError(vendorName);
              if (vendorNameSubmitErr) nextErrors.vendorName = vendorNameSubmitErr;

              const nameT = manufacturerName.trim();
              const vNameT = vendorName.trim();

              const emailErr = getManufacturerVendorEmailFormatError(vendorEmail);
              if (emailErr) nextErrors.vendorEmail = emailErr;

              const phoneErr = validateVendorPhoneSubmit(vendorPhoneDial, vendorPhoneNational);
              if (phoneErr) nextErrors.vendorPhone = phoneErr;

              if (!isUnverified) {
                const existingSrc = resolveManufacturerImageFromRecord(manufacturer);
                const presenceErr = getVerifiedManufacturerImagePresenceError({
                  newImageFile: image,
                  removeExistingImage,
                  existingImageResolvedUrl: existingSrc,
                });
                if (presenceErr) nextErrors.image = presenceErr;
              }

              if (image) {
                const imageErr = await validateManufacturerImageFile(image);
                if (imageErr) nextErrors.image = imageErr;
              }

              setErrors((prev) => ({
                ...prev,
                manufacturerName: nextErrors.manufacturerName ?? "",
                gpInternalId: isUnverified ? "" : (nextErrors.gpInternalId ?? ""),
                manufacturerInitial: isUnverified ? "" : (nextErrors.manufacturerInitial ?? ""),
                vendorName: nextErrors.vendorName ?? "",
                vendorEmail: nextErrors.vendorEmail ?? "",
                vendorPhone: nextErrors.vendorPhone ?? "",
                image: nextErrors.image ?? "",
              }));
              if (Object.values(nextErrors).some(Boolean)) return;

              const phoneDigits = vendorPhoneNational.replace(/\D/g, "");
              const vendor_phone = `${vendorPhoneDial}${phoneDigits}`;

              const base: EditManufacturerSavePayload = {
                manufacturerName: nameT,
                vendor_email: vendorEmail.trim(),
                vendor_phone,
                image,
                removeExistingImage,
              };
              base.vendor_name = vNameT;

              await onSave(base);
            } catch (err) {
              const apiFieldErrs = getManufacturerVendorFieldErrorsFromApi(err);
              if (apiFieldErrs.vendorEmail || apiFieldErrs.vendorPhone) {
                setFieldError("vendorEmail", apiFieldErrs.vendorEmail);
                setFieldError("vendorPhone", apiFieldErrs.vendorPhone);
                return;
              }
              throw err;
            } finally {
              setIsSubmitting(false);
            }
          }}
        >
          <div
            aria-busy={formLocked}
            className={cn(
              "min-h-0 flex-1 space-y-4 overflow-y-auto p-4",
              formLocked && "pointer-events-none select-none opacity-[0.88]"
            )}
          >
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className={labelClass}>
                    Manufacturer Name
                    <RequiredMark />
                  </label>
                  <input
                    className={cn(
                      inputClass,
                      savingLockedInputClass,
                      errors.manufacturerName &&
                        "border-red-500 focus:border-red-500 focus:ring-red-500 dark:border-red-500"
                    )}
                    value={manufacturerName}
                    maxLength={MANUFACTURER_VENDOR_NAME_MAX_LENGTH}
                    disabled={formLocked}
                    onChange={(e) => {
                      const next = sanitizeLetterNameField(e.target.value);
                      setManufacturerName(next);
                      setFieldError("manufacturerName", getManufacturerVendorNameLiveError(next));
                    }}
                    placeholder="Enter manufacturer name"
                    aria-invalid={!!errors.manufacturerName}
                    aria-describedby={
                      errors.manufacturerName ? "edit-manufacturer-name-error" : undefined
                    }
                  />
                  {errors.manufacturerName ? (
                    <p
                      id="edit-manufacturer-name-error"
                      className={fieldErrorTextClass}
                      role="alert"
                    >
                      {errors.manufacturerName}
                    </p>
                  ) : null}
                </div>
                <div className="space-y-1.5">
                  <label className={labelClass}>Manufacturer Initial</label>
                  <ReadOnlyManufacturerField
                    value={manufacturerInitial}
                    icon={FiTag}
                    aria-label="Manufacturer initial"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className={labelClass}>GP Internal ID</label>
                  <ReadOnlyManufacturerField
                    value={gpInternalId}
                    icon={FiHash}
                    aria-label="GP internal ID"
                  />
                </div>
              </div>
              <div className="space-y-2 min-w-0">
                <label className={labelClass}>
                  Image (crop to {dimensionLabel})
                  {!isUnverified ? <RequiredMark /> : null}
                </label>
                <div className="space-y-2">
                  {(() => {
                    const existingSrc = resolveManufacturerImageFromRecord(manufacturer);
                    const previewSrc = imageObjectUrl ?? (!removeExistingImage ? existingSrc : null);
                    const handleImageAreaClick = () => {
                      if (formLocked) return;
                      if (previewSrc) {
                        const newTab = window.open(previewSrc, "_blank", "noopener,noreferrer");
                        if (newTab) newTab.opener = null;
                        return;
                      }
                      fileInputRef.current?.click();
                    };
                    return (
                      <div
                        className={cn(
                          manufacturerImageDropzoneClass,
                          errors.image &&
                            "border-red-400 border-dashed bg-red-50/40 dark:border-red-500 dark:bg-red-950/20",
                          formLocked && "pointer-events-none opacity-70"
                        )}
                        onClick={handleImageAreaClick}
                        role="button"
                        tabIndex={formLocked ? -1 : 0}
                        aria-disabled={formLocked}
                        onKeyDown={(e) => {
                          if (formLocked) return;
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            handleImageAreaClick();
                          }
                        }}
                        aria-label={
                          previewSrc
                            ? "Open manufacturer image preview in new tab"
                            : "Upload manufacturer image"
                        }
                      >
                        <div className="relative z-10 flex h-full w-full flex-col items-center justify-center px-4 text-center">
                          {previewSrc ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              key={previewSrc}
                              src={previewSrc}
                              alt="Uploaded manufacturer preview"
                              className="max-h-[160px] max-w-full object-contain"
                              onError={(e) => {
                                const target = e.currentTarget;
                                if (target.src.includes(GREENPRO_FALLBACK_IMAGE)) return;
                                target.src = GREENPRO_FALLBACK_IMAGE;
                                target.className =
                                  "max-h-[160px] max-w-full object-contain opacity-90";
                              }}
                            />
                          ) : (
                            <>
                              <FiUploadCloud size={32} className="text-[#1976d2]" />
                              <p className="mt-1 text-base font-semibold text-[#1976d2]">Upload</p>
                            </>
                          )}
                        </div>
                        {(image || (!removeExistingImage && !!existingSrc)) ? (
                          <div className="absolute inset-x-0 top-1 z-20 flex justify-end gap-3 pr-3">
                            <button
                              type="button"
                              disabled={formLocked}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleClearImage();
                              }}
                              className="text-xs font-medium text-red-600 underline underline-offset-2 transition-colors hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                            >
                              Remove
                            </button>
                            <button
                              type="button"
                              disabled={formLocked}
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
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={MANUFACTURER_IMAGE_ACCEPT}
                    className="sr-only"
                    onChange={handleFileChange}
                    disabled={formLocked}
                  />
                </div>
                {errors.image ? (
                  <p className={fieldErrorTextClass} role="alert">
                    {errors.image}
                  </p>
                ) : null}
              </div>
            </div>
            <div className="space-y-1.5">
              <label className={labelClass}>
                Vendor Name
                <RequiredMark />
              </label>
              <input
                className={cn(
                  inputClass,
                  savingLockedInputClass,
                  errors.vendorName &&
                    "border-red-500 focus:border-red-500 focus:ring-red-500 dark:border-red-500"
                )}
                value={vendorName}
                maxLength={MANUFACTURER_VENDOR_NAME_MAX_LENGTH}
                disabled={formLocked}
                onChange={(e) => {
                  const next = sanitizeLetterNameField(e.target.value);
                  setVendorName(next);
                  setFieldError("vendorName", getVendorNameOnChangeError(next));
                }}
                placeholder="Enter vendor name"
                aria-invalid={!!errors.vendorName}
              />
              {errors.vendorName ? (
                <p className={fieldErrorTextClass} role="alert">
                  {errors.vendorName}
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <label className={labelClass}>
                Vendor Email
                <RequiredMark />
              </label>
              <input
                className={cn(
                  inputClass,
                  savingLockedInputClass,
                  errors.vendorEmail &&
                    "border-red-500 focus:border-red-500 focus:ring-red-500 dark:border-red-500"
                )}
                type="text"
                inputMode="email"
                autoComplete="email"
                value={vendorEmail}
                disabled={formLocked}
                onChange={(e) => {
                  const v = e.target.value;
                  setVendorEmail(v);
                  setFieldError("vendorEmail", getManufacturerVendorEmailFormatError(v));
                }}
                onBlur={(e) => {
                  const t = e.target.value.trim();
                  setVendorEmail(t);
                  setFieldError("vendorEmail", getManufacturerVendorEmailFormatError(t));
                }}
                placeholder="Enter vendor email"
                aria-invalid={!!errors.vendorEmail}
                aria-describedby={
                  errors.vendorEmail ? "edit-manufacturer-vendor-email-error" : undefined
                }
              />
              {errors.vendorEmail ? (
                <p
                  id="edit-manufacturer-vendor-email-error"
                  className={fieldErrorTextClass}
                  role="alert"
                >
                  {errors.vendorEmail}
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <label className={labelClass}>
                Vendor Phone
                <RequiredMark />
              </label>
                <div
                  className={cn(
                    "flex h-10 overflow-hidden rounded-lg border bg-white transition-colors dark:bg-gray-950",
                    formLocked && "bg-gray-50",
                    errors.vendorPhone
                      ? "border-red-400 focus-within:border-red-500 focus-within:ring-1 focus-within:ring-red-500/30"
                      : "border-gray-200 focus-within:border-[#28a745] focus-within:ring-1 focus-within:ring-[#28a745]/30 dark:border-gray-700 dark:focus-within:border-[#28a745]"
                  )}
                >
                  <CountryCodeSelector
                    value={vendorPhoneDial}
                    disabled={formLocked}
                    onChange={(dialCode) => {
                      setVendorPhoneDial(dialCode);
                      const nextDigits = limitVendorPhoneNationalDigits(dialCode, vendorPhoneNational);
                      setVendorPhoneNational(nextDigits);
                      setFieldError(
                        "vendorPhone",
                        validateVendorPhoneOnChange(dialCode, nextDigits)
                      );
                    }}
                    buttonClassName="h-10 rounded-none border-0 border-r border-gray-200 bg-transparent dark:border-gray-700"
                    className="shrink-0"
                  />
                  <input
                    className={cn(
                      "min-w-0 flex-1 border-0 bg-transparent px-3 py-2 text-sm text-gray-900 outline-none placeholder:text-gray-400 dark:text-gray-100",
                      savingLockedInputClass
                    )}
                    type="tel"
                    value={vendorPhoneNational}
                    disabled={formLocked}
                    onChange={(e) => {
                      const digits = limitVendorPhoneNationalDigits(
                        vendorPhoneDial,
                        e.target.value
                      );
                      setVendorPhoneNational(digits);
                      setFieldError(
                        "vendorPhone",
                        validateVendorPhoneOnChange(vendorPhoneDial, digits)
                      );
                    }}
                    placeholder={
                      vendorPhoneDial === DEFAULT_VENDOR_PHONE_DIAL
                        ? "10-digit mobile number"
                        : "Phone number"
                    }
                  />
                </div>
              {errors.vendorPhone ? (
                <p className={fieldErrorTextClass} role="alert">
                  {errors.vendorPhone}
                </p>
              ) : null}
            </div>
          </div>

          <div className="border-t border-gray-200 px-4 py-3 dark:border-gray-800">
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={onClose} disabled={formLocked}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={formLocked}>
                {formLocked ? "Please wait..." : "Save"}
              </Button>
            </div>
          </div>
        </form>
      </aside>
    </div>
    </>
  );
}
