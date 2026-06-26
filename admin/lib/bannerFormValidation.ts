/** Heading validation for CMS banners */

export const BANNER_HEADING_MIN = 2;
export const BANNER_HEADING_MAX = 150;
export const BANNER_DESCRIPTION_MAX = 1000;

export function normalizeBannerHeadingKey(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

export function clampBannerTitleInput(raw: string): string {
  return raw.replace(/\s+/g, " ").slice(0, BANNER_HEADING_MAX);
}

/** Alias for banner heading fields (same max length as title). */
export const clampBannerHeadingInput = clampBannerTitleInput;

/**
 * Full heading validation for submit. Returns error message or null if OK.
 */
export function validateBannerHeadingStrict(trimmed: string): string | null {
  if (!trimmed) return "Heading is required.";
  if (trimmed.length < BANNER_HEADING_MIN) {
    return `Heading should contain at least ${BANNER_HEADING_MIN} characters.`;
  }
  if (trimmed.length > BANNER_HEADING_MAX) {
    return `Heading can have at max ${BANNER_HEADING_MAX} characters only.`;
  }
  if (/^\d+$/u.test(trimmed)) {
    return "Heading cannot contain only numbers.";
  }
  if (/^[^\p{L}\p{N}\s]+$/u.test(trimmed)) {
    return "Heading cannot contain only special characters.";
  }
  if (!/\p{L}/u.test(trimmed)) {
    return "Heading must contain at least one alphabet.";
  }
  return null;
}

export function validateBannerHeadingLive(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  return validateBannerHeadingStrict(trimmed);
}

/** Same rules as heading; used when the form field is labeled “title”. */
export function validateBannerTitleStrict(trimmed: string): string | null {
  return validateBannerHeadingStrict(trimmed);
}

export function isDuplicateBannerTitle(
  title: string,
  existing: ReadonlyArray<{ id: string; title: string }>,
  excludeId?: string
): boolean {
  const key = normalizeBannerHeadingKey(title);
  if (!key) return false;
  return existing.some(
    (e) =>
      e.id !== excludeId && normalizeBannerHeadingKey(String(e.title ?? "")) === key
  );
}

function isDuplicateBannerSequence(
  sequenceNumber: number,
  existing: ReadonlyArray<{ id: string; sequenceNumber: number }>,
  excludeId?: string
): boolean {
  return existing.some((e) => e.id !== excludeId && e.sequenceNumber === sequenceNumber);
}

const SEQUENCE_POSITIVE_INT_MESSAGE = "Sequence number must be a positive integer.";
export const BANNER_SEQUENCE_POSITIVE_INT_MESSAGE = SEQUENCE_POSITIVE_INT_MESSAGE;
export const BANNER_SEQUENCE_DUPLICATE_MESSAGE = "Sequence number already exists.";

/**
 * Live validation for the sequence field (digits-only string): positive integer only.
 * Duplicate sequence is validated on submit only ({@link buildBannerFormErrors}).
 * Empty input returns null so stale submit errors can clear while the user edits.
 */
export function validateBannerSequenceNumberLive(rawDigits: string): string | null {
  const trimmed = String(rawDigits ?? "").trim();
  if (!trimmed) return null;
  const n = Number(trimmed);
  if (!Number.isInteger(n) || n <= 0) {
    return SEQUENCE_POSITIVE_INT_MESSAGE;
  }
  return null;
}

export function isDuplicateBannerHeading(
  heading: string,
  existing: ReadonlyArray<{ id: string; heading: string }>,
  excludeId?: string
): boolean {
  const projected = existing.map((e) => ({ id: e.id, title: e.heading }));
  return isDuplicateBannerTitle(heading, projected, excludeId);
}

/** Strip HTML tags for “required description” checks */
export function plainTextFromRichHtml(html: string): string {
  const s = String(html ?? "");
  if (!s.trim()) return "";
  return s
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, " ")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<\/(p|div|li|h[1-6]|tr)>/gi, " ")
    .replace(/<li[^>]*>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function validateBannerDescriptionLive(html: string): string | null {
  const plain = plainTextFromRichHtml(html);
  if (!plain) return null;
  if (plain.length > BANNER_DESCRIPTION_MAX) {
    return `Banner description can have at max ${BANNER_DESCRIPTION_MAX} characters only.`;
  }
  return null;
}

export function isStrictHttpUrl(value: string): boolean {
  const v = value.trim();
  if (!v) return false;
  if (/\s/.test(v)) return false;
  const hasScheme = /^https?:\/\//i.test(v);
  const candidate = hasScheme ? v : `https://${v}`;
  try {
    const u = new URL(candidate);
    if (hasScheme && !(u.protocol === "http:" || u.protocol === "https:")) return false;
    const host = (u.hostname || "").toLowerCase();
    if (!host) return false;
    // Accept any valid hostname/TLD (.com, .co, .in, .org, etc.).
    if (host === "localhost") return true;
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return true;
    return host.includes(".");
  } catch {
    return false;
  }
}

export function buildBannerFormErrors(params: {
  title?: string;
  heading?: string;
  hasImageFile?: boolean;
  hasExistingImage?: boolean;
  imageUrl?: string;
  requireImageOnCreate?: boolean;
  description: string;
  sequenceNumber?: number;
  existingBanners: ReadonlyArray<{
    id: string;
    title?: string;
    heading?: string;
    sequenceNumber?: number;
  }>;
  excludeBannerId?: string;
}): Partial<Record<"image" | "targetUrl" | "heading" | "description", string>> {
  const errors: Partial<Record<"image" | "targetUrl" | "heading" | "description", string>> =
    {};

  if (params.requireImageOnCreate) {
    const hasImageFile = Boolean(params.hasImageFile);
    const hasExistingImage = Boolean(params.hasExistingImage);
    const imageUrl = String(params.imageUrl ?? "").trim();
    if (!hasImageFile && !hasExistingImage && !imageUrl) {
      errors.image = "Banner image is required.";
    }
  }

  const title = String(params.title ?? params.heading ?? "").trim();
  const titleErr = validateBannerTitleStrict(title);
  if (titleErr) {
    errors.heading = titleErr;
  } else if (
    isDuplicateBannerTitle(
      title,
      params.existingBanners.map((b) => ({ id: b.id, title: String(b.title ?? b.heading ?? "") })),
      params.excludeBannerId
    )
  ) {
    errors.heading = "A banner with this title already exists.";
  }

  if (params.sequenceNumber != null) {
    if (!Number.isInteger(params.sequenceNumber) || params.sequenceNumber <= 0) {
      errors.targetUrl = errors.targetUrl ?? SEQUENCE_POSITIVE_INT_MESSAGE;
    } else if (
      isDuplicateBannerSequence(
        params.sequenceNumber,
        params.existingBanners.map((b) => ({ id: b.id, sequenceNumber: Number(b.sequenceNumber ?? 0) })),
        params.excludeBannerId
      )
    ) {
      errors.targetUrl = errors.targetUrl ?? BANNER_SEQUENCE_DUPLICATE_MESSAGE;
    }
  }

  const descPlain = plainTextFromRichHtml(params.description);
  if (!descPlain) errors.description = "Banner description is required.";
  else if (descPlain.length > BANNER_DESCRIPTION_MAX) {
    errors.description = `Banner description can have at max ${BANNER_DESCRIPTION_MAX} characters only.`;
  }

  return errors;
}
