"use client";

import * as React from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import { toast } from "@/lib/toast";
import { FiX } from "react-icons/fi";
import { Button } from "@/components/ui/Button";
import RichTextEditor from "@/components/ui/RichTextEditor";
import { cn } from "@/lib/cn";
import { scrollToFirstInvalidField } from "@/lib/scrollToFirstInvalid";
import {
  api,
  clearStoredTokens,
  getStoredToken,
  setAuthToken,
} from "@/lib/api";
import { formatApiError } from "@/lib/formatApiError";
import { parseBannerDetailResponse } from "@/lib/bannerApi";
import { useDashboardScrollLock } from "@/hooks/useDashboardScrollLock";
import {
  BANNER_DESCRIPTION_MAX,
  BANNER_HEADING_MAX,
  buildBannerFormErrors,
  clampBannerHeadingInput,
  isDuplicateBannerHeading,
  plainTextFromRichHtml,
  isStrictHttpUrl,
  validateBannerDescriptionLive,
  validateBannerHeadingLive,
  validateBannerSequenceNumberLive,
  BANNER_SEQUENCE_DUPLICATE_MESSAGE,
  BANNER_SEQUENCE_POSITIVE_INT_MESSAGE,
} from "@/lib/bannerFormValidation";
import { normalizeBannerDescriptionHtmlForDisplay } from "@/lib/bannerDescriptionHtml";
import { FileDrop } from "@/components/summit/FileDrop";
import {
  HERO_BANNER_CROP_ASPECT,
  HERO_BANNER_CROP_HEIGHT,
  HERO_BANNER_CROP_WIDTH,
} from "@/lib/heroBannerCrop";

export type BannerRow = {
  id: string;
  imageUrl: string;
  imageSource?: "binary_upload" | "manual_url";
  targetUrl: string;
  heading: string;
  description: string;
  sequenceNumber?: number;
  listNumber?: number;
  createdAt?: number;
  buttonText?: string;
  desktopImageUrl?: string;
  status: boolean;
};

type BannerFormDraft = {
  imageFile: File | null;
  /** Local `blob:` preview from the file picker only — never an https CDN URL. */
  imagePreviewUrl: string | null;
  /** Existing uploaded image URL — shown in the dashed image area only, never copied into the URL text field. */
  serverDisplayedImageUrl: string | null;
  imageUrl: string;
  heading: string;
  description: string;
  sequenceNumber: string;
  imageDims?: { w: number; h: number } | null;
  imageDimOk?: boolean;
};

// Drafts keyed by "add" or "edit:<id>" to survive re-renders/detail refreshes.
const bannerFormDrafts = new Map<string, BannerFormDraft>();
const INVALID_IMAGE_FORMAT_MESSAGE =
  "Invalid file format. Please upload image files only (JPG, PNG, JPEG)";

/**
 * URLs that almost certainly refer to a file stored via admin upload (not a manual external image link).
 * Manual links stay in "Image URL (fallback)" only and must not populate the dashed image preview.
 */
function isLikelyStoredBannerUploadUrl(url: string): boolean {
  const u = url.trim().toLowerCase();
  if (!u) return false;
  if (u.startsWith("/uploads/banners/") || u.startsWith("/uploads/banner/")) return true;
  if (u.includes("/uploads/banners/") || u.includes("/uploads/banner/")) return true;
  if (u.includes("/banners/") && (u.includes("cloudfront.net") || u.includes("amazonaws.com"))) return true;
  if (u.includes("cloudfront.net") && u.includes("banner")) return true;
  if (u.includes("amazonaws.com") && u.includes("banner")) return true;
  if (/\/banners\/[^/]+\.(jpe?g|png|webp|gif)(\?|$)/i.test(u)) return true;
  return false;
}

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

export function BannerViewDrawer({
  open,
  bannerId,
  /** Row from the list: shown immediately and kept if the detail API fails or returns an odd shape. */
  fallbackBanner,
  onClose,
}: {
  open: boolean;
  /** Loads full banner from GET /admin/banner/{id} when open. */
  bannerId: string | null;
  fallbackBanner?: BannerRow | null;
  onClose: () => void;
}) {
  const router = useRouter();
  const [banner, setBanner] = React.useState<BannerRow | null>(null);
  const [loading, setLoading] = React.useState(false);
  const contentRef = React.useRef<HTMLDivElement | null>(null);

  useDashboardScrollLock(open);

  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  React.useEffect(() => {
    if (!open || !bannerId?.trim()) {
      setBanner(null);
      setLoading(false);
      return;
    }

    const id = bannerId.trim();
    const fallback =
      fallbackBanner && String(fallbackBanner.id).trim() === id ? fallbackBanner : null;
    let cancelled = false;
    setLoading(true);
    // Show list data right away so the drawer is never empty while the request runs.
    if (fallback) {
      setBanner(fallback);
    } else {
      setBanner(null);
    }

    (async () => {
      const token = getStoredToken();
      try {
        const { data } = await api.get<unknown>(
          `/admin/banner/${encodeURIComponent(id)}`,
          token ? { headers: { Authorization: `Bearer ${token}` } } : undefined
        );
        if (cancelled) return;
        const parsed = parseBannerDetailResponse(data);
        if (parsed) {
          setBanner({
            id: parsed.id || id,
            imageUrl: parsed.imageUrl || fallback?.imageUrl || "",
            imageSource: parsed.imageSource || fallback?.imageSource,
            targetUrl: parsed.targetUrl || fallback?.targetUrl || "",
            heading: parsed.heading || fallback?.heading || "",
            description: parsed.description ?? fallback?.description ?? "",
            sequenceNumber: parsed.sequenceNumber ?? fallback?.sequenceNumber,
            status:
              typeof parsed.status === "boolean" ? parsed.status : (fallback?.status ?? true),
          });
        } else if (fallback) {
          setBanner(fallback);
          toast.error("Could not read banner details. Showing list data.");
        } else {
          toast.error("Could not read banner details.");
        }
      } catch (err) {
        if (cancelled) return;
        if (axios.isAxiosError(err) && err.response?.status === 401) {
          clearStoredTokens();
          setAuthToken(null);
          toast.error("Session expired. Please login again.");
          router.push("/login");
          return;
        }
        if (fallback) {
          setBanner(fallback);
          if (axios.isAxiosError(err)) toast.error(formatApiError(err));
          else toast.error("Could not load banner details. Showing list data.");
        } else if (axios.isAxiosError(err)) {
          toast.error(formatApiError(err));
        } else {
          toast.error("Could not load banner.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open, bannerId, fallbackBanner, router]);

  React.useEffect(() => {
    if (!open) return;
    const resetScrollToTop = () => {
      if (contentRef.current) contentRef.current.scrollTop = 0;
    };
    resetScrollToTop();
    const raf = window.requestAnimationFrame(resetScrollToTop);
    return () => window.cancelAnimationFrame(raf);
  }, [open, bannerId]);

  return (
    <div
      className={`fixed inset-0 z-50 ${open ? "pointer-events-auto" : "pointer-events-none"}`}
      aria-hidden={!open}
    >
      <div
        className={`absolute inset-0 bg-black/50 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`}
        onClick={onClose}
      />
      <aside
        className={`absolute right-0 top-0 flex h-full w-full flex-col overflow-x-hidden border-l border-gray-200 bg-white shadow-xl transition-transform duration-300 ease-in-out dark:border-gray-800 dark:bg-gray-900 sm:w-[560px] ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="View Banner"
        onClick={(e) => e.stopPropagation()}
      >
          <div className="flex items-center justify-between px-4 py-3">
            <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
              View Banner
            </h2>
            <Button variant="icon" aria-label="Close" onClick={onClose}>
              <FiX size={18} />
            </Button>
          </div>

          <div ref={contentRef} className="flex-1 space-y-4 overflow-y-auto p-4 pt-0">
            {loading ? (
              <p className="text-sm text-gray-500 dark:text-gray-400">Loading details…</p>
            ) : null}
            <div className="-mx-4 space-y-1">
              <label className="block px-4 text-sm font-medium text-gray-700 dark:text-gray-300">
                Image
              </label>
              <div className="overflow-hidden border-y border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800/50">
                {banner?.imageUrl ? (
                  <img
                    src={banner.imageUrl}
                    alt={banner.heading}
                    className="block h-80 w-full object-cover"
                  />
                ) : (
                  <div className="flex h-72 items-center justify-center text-sm text-gray-500 dark:text-gray-400">
                    No image
                  </div>
                )}
              </div>
            </div>
            <div className="space-y-1">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Heading
              </label>
              <div className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 whitespace-normal break-words dark:border-gray-700 dark:bg-gray-800/50 dark:text-gray-100">
                {banner?.heading || "—"}
              </div>
            </div>
            <div className="space-y-1">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Banner Description
              </label>
              <div className="min-h-[120px] whitespace-pre-wrap rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-800/50 dark:text-gray-100">
                {banner?.description ? (
                  <div
                    className="prose prose-sm max-w-none break-words dark:prose-invert [&_a]:font-semibold [&_a]:text-blue-600 [&_a]:no-underline hover:[&_a]:underline hover:[&_a]:text-blue-700 dark:[&_a]:text-blue-400 dark:hover:[&_a]:text-blue-300"
                    dangerouslySetInnerHTML={{
                      __html: normalizeBannerDescriptionHtmlForDisplay(String(banner.description)),
                    }}
                  />
                ) : (
                  "—"
                )}
              </div>
            </div>
          </div>

          <div className="border-t border-gray-100 px-4 py-5 dark:border-gray-800">
            <div className="flex justify-end">
              <Button variant="outline" onClick={onClose}>
                Close
              </Button>
            </div>
          </div>
      </aside>
    </div>
  );
}

function BannerForm({
  title,
  open,
  saving,
  onClose,
  initialValues,
  onSubmit,
  draftKey,
  existingBannersForHeadingCheck,
  excludeBannerId,
}: {
  title: string;
  open: boolean;
  saving: boolean;
  onClose: () => void;
  initialValues: {
    imageUrl?: string;
    imageSource?: "binary_upload" | "manual_url";
    heading: string;
    description: string;
    sequenceNumber?: number | string;
  };
  onSubmit: (values: {
    image?: File | null;
    imageUrl?: string;
    heading: string;
    description: string;
    sequenceNumber: number;
  }) => Promise<void>;
  /** Stable key for draft persistence (e.g. "add" or "edit:<bannerId>"). */
  draftKey: string;
  /** For duplicate heading checks (normalized, case-insensitive) */
  existingBannersForHeadingCheck?: ReadonlyArray<{
    id: string;
    heading: string;
    sequenceNumber?: number;
  }>;
  /** When editing, this row is excluded from duplicate detection */
  excludeBannerId?: string;
}) {
  const [imageFile, setImageFile] = React.useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = React.useState<string | null>(null);
  const [serverDisplayedImageUrl, setServerDisplayedImageUrl] = React.useState<string | null>(null);
  const [imageCropped, setImageCropped] = React.useState(false);
  const [imageUrl, setImageUrl] = React.useState("");
  const [heading, setHeading] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [sequenceNumber, setSequenceNumber] = React.useState("");
  const formRef = React.useRef<HTMLFormElement | null>(null);
  const [errors, setErrors] = React.useState<{
    image?: string;
    targetUrl?: string;
    heading?: string;
    description?: string;
  }>({});
  const contentRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (!open) return;
    const draft = bannerFormDrafts.get(draftKey);
    if (draft) {
      setImageFile(draft.imageFile);
      setImagePreviewUrl(draft.imagePreviewUrl);
      setServerDisplayedImageUrl(draft.serverDisplayedImageUrl ?? null);
      setImageCropped(draft.imageDimOk ?? false);
      setImageUrl(draft.imageUrl);
      setHeading(clampBannerHeadingInput(draft.heading));
      setDescription(draft.description);
      setSequenceNumber(draft.sequenceNumber);
      setErrors({});
      return;
    }

    const initialSource = initialValues.imageSource;
    const initialImageUrl = String(initialValues.imageUrl ?? "").trim();
    /** Explicit manual URL: link stays in the URL field only, never in the image preview area. */
    const isExplicitManualUrl = initialSource === "manual_url";
    /** Stored file from upload: show in image area; keep fallback URL field empty. */
    const treatUrlAsUploadedFile =
      !isExplicitManualUrl &&
      Boolean(initialImageUrl) &&
      (initialSource === "binary_upload" || isLikelyStoredBannerUploadUrl(initialImageUrl));

    const next: BannerFormDraft = {
      imageFile: null,
      imagePreviewUrl: null,
      serverDisplayedImageUrl: treatUrlAsUploadedFile ? initialImageUrl : null,
      imageUrl: treatUrlAsUploadedFile ? "" : (initialValues.imageUrl ?? ""),
      heading: clampBannerHeadingInput(initialValues.heading ?? ""),
      description: initialValues.description ?? "",
      sequenceNumber: String(initialValues.sequenceNumber ?? ""),
      imageDims: null,
      imageDimOk: false,
    };
    bannerFormDrafts.set(draftKey, next);

    setImageFile(next.imageFile);
    setImagePreviewUrl(next.imagePreviewUrl);
    setServerDisplayedImageUrl(next.serverDisplayedImageUrl ?? null);
    setImageCropped(next.imageDimOk ?? false);
    setImageUrl(next.imageUrl);
    setHeading(clampBannerHeadingInput(next.heading));
    setDescription(next.description);
    setSequenceNumber(next.sequenceNumber);
    setErrors({});
  }, [draftKey, open, initialValues.description, initialValues.heading, initialValues.imageUrl, initialValues.imageSource]);

  const upsertDraft = React.useCallback(
    (patch: Partial<BannerFormDraft>) => {
      const base: BannerFormDraft =
        bannerFormDrafts.get(draftKey) ?? {
          imageFile,
          imagePreviewUrl,
          serverDisplayedImageUrl,
          imageUrl,
          heading,
          description,
          sequenceNumber,
          imageDims: null,
          imageDimOk: imageCropped,
        };
      bannerFormDrafts.set(draftKey, { ...base, ...patch });
    },
    [draftKey, description, heading, sequenceNumber, imageFile, imagePreviewUrl, serverDisplayedImageUrl, imageUrl, imageCropped]
  );

  const handleClose = React.useCallback(() => {
    if (saving) return;
    bannerFormDrafts.delete(draftKey);
    onClose();
  }, [draftKey, onClose, saving]);

  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) handleClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, handleClose, saving]);

  React.useEffect(() => {
    if (!open) return;
    const resetScrollToTop = () => {
      if (contentRef.current) contentRef.current.scrollTop = 0;
    };
    resetScrollToTop();
    const raf = window.requestAnimationFrame(resetScrollToTop);
    return () => window.cancelAnimationFrame(raf);
  }, [open, draftKey]);

  useDashboardScrollLock(open);

  const labelClass = "block text-sm font-medium text-gray-700 dark:text-gray-300";
  const requiredMark = <span className="ml-1 text-red-500">*</span>;
  const inputClass =
    "h-10 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-[#28a745] focus:ring-1 focus:ring-[#28a745] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-[#28a745] dark:focus:ring-[#28a745]";
  const errorTextClass = "mt-1 text-sm text-red-600 dark:text-red-400";
  const trimmedImageUrl = imageUrl.trim();
  const hasImageUrl = trimmedImageUrl.length > 0;
  const isPrefilledManualSource =
    initialValues.imageSource === "manual_url" &&
    hasImageUrl &&
    trimmedImageUrl === String(initialValues.imageUrl ?? "").trim() &&
    !imageFile;
  const isImageUploadDisabled = hasImageUrl && !isPrefilledManualSource;
  /** Lock the URL text field when the dashed area shows an uploaded file (blob or server asset), not a manual link. */
  const urlFieldDisabledByImageSlot =
    Boolean(imagePreviewUrl || serverDisplayedImageUrl) && !hasImageUrl;
  const displayBoxImageSrc = imagePreviewUrl || serverDisplayedImageUrl;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    const nextErrors = buildBannerFormErrors({
      heading,
      hasImageFile: !!imageFile,
      hasExistingImage:
        !!imageFile ||
        !!imagePreviewUrl ||
        !!serverDisplayedImageUrl ||
        !!trimmedImageUrl,
      imageUrl,
      requireImageOnCreate: true,
      description,
      sequenceNumber: Number(sequenceNumber),
      existingBanners: existingBannersForHeadingCheck ?? [],
      excludeBannerId,
    });
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      scrollToFirstInvalidField(formRef.current);
      return;
    }
    try {
      await onSubmit({
        image: imageFile,
        imageUrl: imageFile ? "" : imageUrl.trim(),
        heading: heading.trim(),
        description,
        sequenceNumber: Number(sequenceNumber),
      });
      bannerFormDrafts.delete(draftKey);
    } catch {
      // onSave already handles API errors with toast; prevent unhandled runtime overlay.
    }
  };

  return (
    <div
      className={`fixed inset-0 z-50 ${open ? "pointer-events-auto" : "pointer-events-none"}`}
      aria-hidden={!open}
    >
      <div
        className={`absolute inset-0 bg-black/50 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`}
        onClick={() => {
          if (!saving) handleClose();
        }}
      />
      <aside
        className={`absolute right-0 top-0 flex h-full w-full flex-col border-l border-gray-200 bg-white shadow-xl transition-transform duration-300 ease-in-out dark:border-gray-800 dark:bg-gray-900 sm:w-[650px] ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >

          <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-gray-800">
            <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
              {title}
            </h2>
            <Button variant="icon" aria-label="Close" disabled={saving} onClick={handleClose}>
              <FiX size={18} />
            </Button>
          </div>

          <form
            ref={formRef}
            onSubmit={handleSubmit}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              const target = e.target as HTMLElement | null;
              if (!target) return;
              const tag = target.tagName.toLowerCase();
              const isMultiline =
                tag === "textarea" ||
                target.isContentEditable ||
                target.closest("[contenteditable]") !== null ||
                target.closest(".ql-editor") !== null ||
                target.getAttribute("aria-multiline") === "true";
              if (!isMultiline) e.preventDefault();
            }}
            className="flex min-h-0 flex-1 flex-col overflow-hidden"
          >
            <div
              ref={contentRef}
              aria-busy={saving}
              className={cn(
                "min-h-0 flex-1 space-y-4 overflow-y-auto p-4",
                saving && "pointer-events-none select-none opacity-[0.88]"
              )}
            >
            <div className="space-y-4">
              <div className="space-y-1">
                <label className={labelClass}>
                  Sequence Number{requiredMark}
                </label>
                <input
                  id="banner-sequence-number"
                  value={sequenceNumber}
                  onChange={(e) => {
                    const next = e.target.value.replace(/[^\d]/g, "");
                    setSequenceNumber(next);
                    upsertDraft({ sequenceNumber: next });
                    setErrors((prev) => {
                      const formatErr = validateBannerSequenceNumberLive(next);
                      if (formatErr) {
                        if (prev.targetUrl === formatErr) return prev;
                        return { ...prev, targetUrl: formatErr };
                      }
                      const t = prev.targetUrl;
                      if (
                        t === BANNER_SEQUENCE_DUPLICATE_MESSAGE ||
                        t === BANNER_SEQUENCE_POSITIVE_INT_MESSAGE
                      ) {
                        const { targetUrl: _removed, ...rest } = prev;
                        return rest;
                      }
                      return prev;
                    });
                  }}
                  className={cn(inputClass, errors.targetUrl && "border-red-500")}
                  placeholder="Enter sequence number"
                  inputMode="numeric"
                  aria-invalid={!!errors.targetUrl}
                />
                {errors.targetUrl ? <p className={errorTextClass}>{errors.targetUrl}</p> : null}
              </div>

              <div className="space-y-1">
                <label className={labelClass}>
                  Heading{requiredMark}
                </label>
                <input
                  id="banner-heading"
                  value={heading}
                  onChange={(e) => {
                    const next = clampBannerHeadingInput(e.target.value);
                    setHeading(next);
                    upsertDraft({ heading: next });
                    setErrors((prev) => {
                      const trimmed = next.trim();
                      let headingErr: string | undefined;
                      if (!trimmed) headingErr = undefined;
                      else if (next.length >= BANNER_HEADING_MAX) {
                        headingErr = `Heading can have at max ${BANNER_HEADING_MAX} characters only.`;
                      }
                      else {
                        const fmt = validateBannerHeadingLive(next);
                        if (fmt) headingErr = fmt;
                        else if (
                          isDuplicateBannerHeading(
                            trimmed,
                            existingBannersForHeadingCheck ?? [],
                            excludeBannerId
                          )
                        ) {
                          headingErr = "A banner with this heading already exists.";
                        }
                      }
                      if (prev.heading === headingErr) return prev;
                      return { ...prev, heading: headingErr };
                    });
                  }}
                  className={cn(
                    inputClass,
                    errors.heading &&
                      "border-red-500 focus:border-red-500 focus:ring-red-500 dark:border-red-500"
                  )}
                  placeholder="Enter banner heading"
                  maxLength={BANNER_HEADING_MAX}
                  autoComplete="off"
                  aria-invalid={!!errors.heading}
                />
                {errors.heading ? <p className={errorTextClass}>{errors.heading}</p> : null}
              </div>

              <div className="space-y-1">
                <label className={labelClass}>
                  Image (crop to {HERO_BANNER_CROP_WIDTH}×{HERO_BANNER_CROP_HEIGHT} px)
                  {requiredMark}
                </label>
                {isImageUploadDisabled ? (
                  <p className="rounded-lg border border-dashed border-gray-300 bg-gray-50 px-4 py-8 text-center text-sm font-medium text-gray-600 dark:border-gray-700 dark:bg-gray-900/50 dark:text-gray-300">
                    Image URL is provided. Remove URL to upload an image.
                  </p>
                ) : (
                  <FileDrop
                    id="banner-image-area"
                    variant="image"
                    accept="image/*"
                    label="Upload banner image"
                    value={displayBoxImageSrc ?? undefined}
                    cropAspect={HERO_BANNER_CROP_ASPECT}
                    cropOutputWidth={HERO_BANNER_CROP_WIDTH}
                    cropOutputHeight={HERO_BANNER_CROP_HEIGHT}
                    invalid={!!errors.image}
                    disabled={saving}
                    validateFile={(f) => {
                      const mime = String(f.type ?? "").toLowerCase();
                      const ext = f.name.split(".").pop()?.toLowerCase() ?? "";
                      const allowedMimes = new Set(["image/jpeg", "image/png"]);
                      const allowedExts = new Set(["jpg", "jpeg", "png"]);
                      if (!allowedMimes.has(mime) || !allowedExts.has(ext)) {
                        return INVALID_IMAGE_FORMAT_MESSAGE;
                      }
                      return null;
                    }}
                    onFileRejected={(message) => {
                      setErrors((prev) => ({ ...prev, image: message }));
                      setImageFile(null);
                      setImageCropped(false);
                      upsertDraft({ imageFile: null, imageDimOk: false, imageDims: null });
                    }}
                    onFileAccepted={() => setErrors((prev) => ({ ...prev, image: undefined }))}
                    onCroppedFile={(file) => {
                      if (!file) {
                        setImageFile(null);
                        setImageCropped(false);
                        upsertDraft({ imageFile: null, imageDimOk: false, imageDims: null });
                        return;
                      }
                      setImageFile(file);
                      setImageUrl("");
                      setImageCropped(true);
                      setServerDisplayedImageUrl(null);
                      upsertDraft({
                        imageFile: file,
                        imageUrl: "",
                        serverDisplayedImageUrl: null,
                        imageDimOk: true,
                      });
                    }}
                    onRemove={() => {
                      setErrors((prev) => ({ ...prev, image: undefined }));
                      setImageFile(null);
                      setImageCropped(false);
                      if (imagePreviewUrl?.startsWith("blob:")) URL.revokeObjectURL(imagePreviewUrl);
                      setImageUrl("");
                      setImagePreviewUrl(null);
                      setServerDisplayedImageUrl(null);
                      upsertDraft({
                        imageFile: null,
                        imageUrl: "",
                        imagePreviewUrl: null,
                        serverDisplayedImageUrl: null,
                        imageDimOk: false,
                        imageDims: null,
                      });
                    }}
                    onChange={(url) => {
                      if (!url) return;
                      if (imagePreviewUrl?.startsWith("blob:")) URL.revokeObjectURL(imagePreviewUrl);
                      setImagePreviewUrl(url);
                      setServerDisplayedImageUrl(null);
                      upsertDraft({ imagePreviewUrl: url, serverDisplayedImageUrl: null });
                    }}
                  />
                )}
                {!errors.image && imageCropped ? (
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Cropped to {HERO_BANNER_CROP_WIDTH}×{HERO_BANNER_CROP_HEIGHT} px
                  </p>
                ) : !errors.image && !isImageUploadDisabled ? (
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Images are cropped to {HERO_BANNER_CROP_WIDTH}×{HERO_BANNER_CROP_HEIGHT} px before
                    upload.
                  </p>
                ) : null}
                {errors.image ? <p className={errorTextClass}>{errors.image}</p> : null}
              </div>

              <div className="space-y-1">
                <label className={labelClass}>Image URL (fallback)</label>
                <input
                  value={imageUrl}
                  disabled={urlFieldDisabledByImageSlot}
                  onChange={(e) => {
                    const next = e.target.value;
                    setImageUrl(next);
                    upsertDraft({ imageUrl: next });
                    if (next.trim()) {
                      setErrors((prev) => ({ ...prev, image: undefined }));
                    }
                  }}
                  className={cn(inputClass, urlFieldDisabledByImageSlot && "cursor-not-allowed opacity-60")}
                  placeholder="/uploads/banners/banner.jpg or https://..."
                  type="text"
                />
                <p className="min-h-[18px] text-xs text-gray-500 dark:text-gray-400">
                  {urlFieldDisabledByImageSlot
                    ? "Remove the uploaded image above to enter a URL here (link only, not shown in the image box)."
                    : "Optional. Use this only when the banner image should load from a URL instead of a file upload."}
                </p>
              </div>

              <div className="space-y-1">
                <label className={labelClass}>
                  Banner Description{requiredMark}
                </label>
                <div
                  id="banner-description"
                  className={cn(
                    "min-w-0 max-w-full overflow-x-auto rounded-lg border border-gray-300 bg-white p-1 dark:border-gray-700 dark:bg-gray-950",
                    errors.description && "border-red-500"
                  )}
                  aria-invalid={!!errors.description}
                >
                  <RichTextEditor
                    key={draftKey}
                    pasteAsPlainText
                    value={description}
                    onChange={(val) => {
                      const next = stripImagesFromRichHtml(val ?? "");
                      setDescription(next);
                      upsertDraft({ description: next });
                      setErrors((prev) => {
                        const msg = validateBannerDescriptionLive(next) ?? undefined;
                        if (prev.description === msg) return prev;
                        return { ...prev, description: msg };
                      });
                    }}
                    className="w-full max-w-full"
                  />
                </div>
                {!errors.description && plainTextFromRichHtml(description).length >= BANNER_DESCRIPTION_MAX ? (
                  <p className={errorTextClass}>
                    Banner description can have at max {BANNER_DESCRIPTION_MAX} characters only.
                  </p>
                ) : null}
                {errors.description ? <p className={errorTextClass}>{errors.description}</p> : null}
              </div>
            </div>
            </div>

            <div className="sticky bottom-0 z-10 border-t border-gray-100 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-900">
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" disabled={saving} onClick={handleClose}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" disabled={saving}>
                  {saving ? "Saving…" : "Save"}
                </Button>
              </div>
            </div>
          </form>
      </aside>
    </div>
  );
}

export function AddBannerDrawer({
  open,
  onClose,
  onSave,
  saving = false,
  existingBannersForHeadingCheck,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (values: {
    image?: File | null;
    imageUrl?: string;
    heading: string;
    description: string;
    sequenceNumber: number;
  }) => Promise<void>;
  saving?: boolean;
  existingBannersForHeadingCheck?: ReadonlyArray<{
    id: string;
    heading: string;
    sequenceNumber?: number;
  }>;
}) {
  return (
    <BannerForm
      title="Add Banner"
      open={open}
      saving={saving}
      onClose={onClose}
      draftKey="add"
      existingBannersForHeadingCheck={existingBannersForHeadingCheck}
      initialValues={{ imageUrl: "", heading: "", description: "" }}
      onSubmit={async (values) => {
        await onSave(values);
        onClose();
      }}
    />
  );
}

export function EditBannerDrawer({
  open,
  banner,
  onClose,
  onSave,
  saving = false,
  existingBannersForHeadingCheck,
}: {
  open: boolean;
  banner: BannerRow | null;
  onClose: () => void;
  onSave: (
    id: string,
    values: {
      image?: File | null;
      imageUrl?: string;
      heading: string;
      description: string;
      sequenceNumber: number;
    }
  ) => Promise<void>;
  saving?: boolean;
  existingBannersForHeadingCheck?: ReadonlyArray<{
    id: string;
    heading: string;
    sequenceNumber?: number;
  }>;
}) {
  return (
    <BannerForm
      title="Edit Banner"
      open={open}
      saving={saving}
      onClose={onClose}
      draftKey={banner?.id ? `edit:${banner.id}` : "edit"}
      existingBannersForHeadingCheck={existingBannersForHeadingCheck}
      excludeBannerId={banner?.id}
      initialValues={{
        imageUrl: banner?.imageUrl ?? "",
        imageSource: banner?.imageSource,
        heading: banner?.heading ?? "",
        description: banner?.description ?? "",
        sequenceNumber: banner?.sequenceNumber ?? "",
      }}
      onSubmit={async (values) => {
        if (!banner?.id) return;
        await onSave(banner.id, values);
        onClose();
      }}
    />
  );
}

