import type { SummitData, SummitRichText, SummitTextRow } from "@/lib/summit.types";
import {
  isRichTextEmpty,
  isRichTextSectionFilled,
} from "@/lib/summitSectionVisibility";

export { isRichTextEmpty } from "@/lib/summitSectionVisibility";

export type SummitFieldErrors = Record<string, string>;

export const SUMMIT_TITLE_MIN_LENGTH = 3;
export const SUMMIT_TITLE_MAX_LENGTH = 75;
export const SUMMIT_TITLE_MIN_MSG = "Minimum 3 characters are required.";
export const SUMMIT_TITLE_MAX_MSG = "Maximum 75 characters are allowed.";

export const SUMMIT_PDF_TITLE_MIN_LENGTH = 3;
export const SUMMIT_PDF_TITLE_MAX_LENGTH = 50;
export const SUMMIT_PDF_TITLE_MIN_MSG = "Minimum 3 characters are required.";
export const SUMMIT_PDF_TITLE_MAX_MSG = "Maximum 50 characters are allowed.";

export function clampSummitPdfTitleInput(raw: string): string {
  return raw.slice(0, SUMMIT_PDF_TITLE_MAX_LENGTH);
}

export function validateSummitPdfTitle(title: string): string | null {
  const trimmed = title.trim();
  if (!trimmed) return "PDF title is required.";
  if (trimmed.length < SUMMIT_PDF_TITLE_MIN_LENGTH) return SUMMIT_PDF_TITLE_MIN_MSG;
  if (trimmed.length > SUMMIT_PDF_TITLE_MAX_LENGTH) return SUMMIT_PDF_TITLE_MAX_MSG;
  return null;
}

export function clampSummitTitleInput(raw: string): string {
  return raw.slice(0, SUMMIT_TITLE_MAX_LENGTH);
}

export const clampSummitTextInput = clampSummitTitleInput;

export function summitBoundedTextShowsMinError(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed.length < SUMMIT_TITLE_MIN_LENGTH;
}

export function summitBoundedTextShowsMaxError(value: string): boolean {
  return value.length >= SUMMIT_TITLE_MAX_LENGTH;
}

export function validateSummitBoundedText(
  value: string,
  opts?: { required?: boolean; requiredMessage?: string }
): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return opts?.required ? (opts.requiredMessage ?? "This field is required.") : null;
  }
  if (trimmed.length < SUMMIT_TITLE_MIN_LENGTH) return SUMMIT_TITLE_MIN_MSG;
  if (trimmed.length > SUMMIT_TITLE_MAX_LENGTH) return SUMMIT_TITLE_MAX_MSG;
  return null;
}

export function validateSummitTitle(title: string): string | null {
  return validateSummitBoundedText(title, { required: true, requiredMessage: "Summit title is required." });
}

export class SummitValidationError extends Error {
  constructor() {
    super("validation");
    this.name = "SummitValidationError";
  }
}

/** Raised after a field-level upload error is recorded; must not trigger toast. */
export class SummitFieldUploadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SummitFieldUploadError";
  }
}

export const SUMMIT_YEAR_DUPLICATE_MSG =
  "A summit already exists for this year. Only one summit is allowed per year.";

export type SummitValidationContext = {
  occupiedYears?: ReadonlySet<string>;
};

export function validateSummitYearUnique(
  year: string,
  occupiedYears: ReadonlySet<string> | undefined
): string | null {
  const trimmed = year.trim();
  if (!trimmed || !occupiedYears?.size) return null;
  return occupiedYears.has(trimmed) ? SUMMIT_YEAR_DUPLICATE_MSG : null;
}

export const SUMMIT_DATE_YEAR_MISMATCH_MSG = "Summit date must be within the selected summit year.";

export function summitDateInputBounds(year: string): { min: string; max: string } | undefined {
  const trimmedYear = year.trim();
  if (!/^\d{4}$/.test(trimmedYear)) return undefined;
  return { min: `${trimmedYear}-01-01`, max: `${trimmedYear}-12-31` };
}

export function validateSummitDateInYear(date: string, year: string): string | null {
  const trimmedDate = date.trim();
  const trimmedYear = year.trim();
  if (!trimmedDate || !trimmedYear) return null;
  if (!/^\d{4}$/.test(trimmedYear)) return null;

  const match = trimmedDate.match(/^(\d{4})-\d{2}-\d{2}$/);
  if (!match) return "Enter a valid summit date.";
  if (match[1] !== trimmedYear) return SUMMIT_DATE_YEAR_MISMATCH_MSG;
  return null;
}

export function validateBasicFields(
  basic: SummitData["basic"],
  context?: SummitValidationContext
): SummitFieldErrors {
  const errors: SummitFieldErrors = {};
  if (!basic.year.trim()) {
    errors["basic.year"] = "Summit year is required.";
  } else {
    const duplicateYearError = validateSummitYearUnique(basic.year, context?.occupiedYears);
    if (duplicateYearError) errors["basic.year"] = duplicateYearError;
  }
  const titleError = validateSummitTitle(basic.title);
  if (titleError) errors["basic.title"] = titleError;
  if (!basic.date.trim()) {
    errors["basic.date"] = "Summit date is required.";
  } else {
    const dateYearError = validateSummitDateInYear(basic.date, basic.year);
    if (dateYearError) errors["basic.date"] = dateYearError;
  }
  if (basic.location.trim()) {
    const locationError = validateSummitBoundedText(basic.location);
    if (locationError) errors["basic.location"] = locationError;
  }
  return errors;
}

function validateSectionTitleField(prefix: string, title: string): SummitFieldErrors {
  const titleError = validateSummitBoundedText(title, {
    required: true,
    requiredMessage: "Section title is required.",
  });
  return titleError ? { [`${prefix}.title`]: titleError } : {};
}

function validateRichTextIfFilled(prefix: string, value: SummitRichText): SummitFieldErrors {
  if (!isRichTextSectionFilled(value)) return {};
  const errors: SummitFieldErrors = {};
  if (!value.title.trim()) errors[`${prefix}.title`] = "Section title is required.";
  if (isRichTextEmpty(value.content)) errors[`${prefix}.content`] = "Content is required.";
  return errors;
}

function validateBanners(banners: SummitData["banners"]): SummitFieldErrors {
  const errors: SummitFieldErrors = {};
  for (const banner of banners) {
    if (!banner.imageUrl.trim()) {
      errors[`banner.${banner.id}.image`] = "Banner image is required.";
    }
  }
  return errors;
}

function validateSpeakers(speakers: SummitData["speakers"]): SummitFieldErrors {
  const errors: SummitFieldErrors = {};
  for (const speaker of speakers) {
    if (!speaker.imageUrl.trim()) {
      errors[`speaker.${speaker.id}.image`] = "Speaker photo is required.";
    }
    const nameError = validateSummitBoundedText(speaker.name, {
      required: true,
      requiredMessage: "Speaker name is required.",
    });
    if (nameError) errors[`speaker.${speaker.id}.name`] = nameError;
    const subError = validateSummitBoundedText(speaker.sub, {
      required: true,
      requiredMessage: "Sub heading is required.",
    });
    if (subError) errors[`speaker.${speaker.id}.sub`] = subError;
    const keyPointError = validateSummitBoundedText(String(speaker.keyPoint ?? ""), {
      required: true,
      requiredMessage: "Key points are required.",
    });
    if (keyPointError) errors[`speaker.${speaker.id}.keyPoints`] = keyPointError;
    if (!speaker.tags?.length) {
      errors[`speaker.${speaker.id}.tags`] = "Tags are required.";
    }
  }
  return errors;
}

function validateSponsors(data: SummitData): SummitFieldErrors {
  if (data.sponsors.length === 0) return {};

  const errors: SummitFieldErrors = {};
  const titleError = validateSummitBoundedText(data.sponsorsTitle, {
    required: true,
    requiredMessage: "Section title is required when sponsors are added.",
  });
  if (titleError) errors["sponsors.title"] = titleError;
  for (const sponsor of data.sponsors) {
    if (!sponsor.logoUrl.trim()) {
      errors[`sponsor.${sponsor.id}.logo`] = "Sponsor logo is required.";
    }
    const nameError = validateSummitBoundedText(sponsor.name, {
      required: true,
      requiredMessage: "Sponsor name is required.",
    });
    if (nameError) errors[`sponsor.${sponsor.id}.name`] = nameError;
    if (!sponsor.tier.trim()) {
      errors[`sponsor.${sponsor.id}.tier`] = "Tier is required.";
    }
  }
  return errors;
}

function validateBulletItems(
  prefix: string,
  items: SummitTextRow[],
  requiredMessage: string
): SummitFieldErrors {
  const errors: SummitFieldErrors = {};
  for (const item of items) {
    if (!item.text.trim()) {
      errors[`${prefix}.${item.id}.text`] = requiredMessage;
    }
  }
  return errors;
}

function validatePdfCategory(prefix: string, items: SummitData["industrialPdfs"]): SummitFieldErrors {
  const errors: SummitFieldErrors = {};
  for (const pdf of items) {
    const itemPrefix = `${prefix}.${pdf.id}`;
    const titleError = validateSummitPdfTitle(pdf.title);
    if (titleError) errors[`${itemPrefix}.title`] = titleError;
    if (!pdf.fileUrl.trim()) errors[`${itemPrefix}.file`] = "PDF file is required.";
  }
  return errors;
}

export type SummitSectionId =
  | "basic"
  | "banners"
  | "pdfs"
  | "about"
  | "summit"
  | "highlights"
  | "speakers"
  | "agenda"
  | "sponsors"
  | "focused-area"
  | "event-outcomes";

export function validateSummitSection(
  tab: SummitSectionId,
  data: SummitData,
  context?: SummitValidationContext
): SummitFieldErrors {
  switch (tab) {
    case "basic":
      return validateBasicFields(data.basic, context);
    case "banners":
      return validateBanners(data.banners);
    case "pdfs":
      return {
        ...validatePdfCategory("pdf.industrial", data.industrialPdfs),
        ...validatePdfCategory("pdf.buildings", data.buildingsPdfs),
      };
    case "about":
      return validateRichTextIfFilled("about", data.aboutGreenPro);
    case "summit":
      return validateRichTextIfFilled("summit", data.aboutSummit);
    case "agenda":
      return validateRichTextIfFilled("agenda", data.agenda);
    case "highlights":
      return {
        ...validateSectionTitleField("highlights", data.highlightsTitle),
        ...validateBulletItems("highlight", data.highlights, "Highlight is required."),
      };
    case "focused-area":
      return {
        ...validateSectionTitleField("focused-area", data.focusedAreaTitle),
        ...validateBulletItems("focus-area", data.areaPoints, "Focus area is required."),
      };
    case "event-outcomes":
      return {
        ...validateSectionTitleField("event-outcomes", data.eventOutcomesTitle),
        ...validateBulletItems("event-outcome", data.eventOutcomes, "Event outcome is required."),
      };
    case "speakers":
      return validateSpeakers(data.speakers);
    case "sponsors":
      return validateSponsors(data);
    default:
      return {};
  }
}

/** Shown at the top of the active tab when save is blocked (e.g. basic info not saved yet). */
export const SUMMIT_SECTION_NOTICE_KEY = "_section";

export function hasSummitFieldErrors(errors: SummitFieldErrors): boolean {
  return Object.keys(errors).length > 0;
}

export function summitSectionDataKeys(tab: SummitSectionId): readonly (keyof SummitData)[] {
  switch (tab) {
    case "basic":
      return ["basic"];
    case "banners":
      return ["banners"];
    case "pdfs":
      return ["industrialPdfs", "buildingsPdfs"];
    case "about":
      return ["aboutGreenPro"];
    case "summit":
      return ["aboutSummit"];
    case "highlights":
      return ["highlightsTitle", "highlights"];
    case "focused-area":
      return ["focusedAreaTitle", "areaPoints"];
    case "event-outcomes":
      return ["eventOutcomesTitle", "eventOutcomes"];
    case "speakers":
      return ["speakers"];
    case "agenda":
      return ["agenda"];
    case "sponsors":
      return ["sponsorsTitle", "sponsors"];
    default:
      return [];
  }
}

function assignClonedSummitField<K extends keyof SummitData>(
  target: SummitData,
  key: K,
  source: SummitData
): void {
  target[key] = cloneSummitFieldValue(source[key]);
}

function cloneSummitFieldValue<K extends keyof SummitData>(value: SummitData[K]): SummitData[K] {
  if (value == null) return value;
  if (Array.isArray(value)) {
    return value.map((item) => {
      if (typeof item !== "object" || item === null) return item;
      const row = { ...item } as Record<string, unknown>;
      if (Array.isArray(row.tags)) {
        return { ...row, tags: [...row.tags] };
      }
      return row;
    }) as SummitData[K];
  }
  if (typeof value === "object") {
    return { ...(value as object) } as SummitData[K];
  }
  return value;
}

const SUMMIT_DATA_KEYS: (keyof SummitData)[] = [
  "id",
  "basic",
  "banners",
  "industrialPdfs",
  "buildingsPdfs",
  "aboutGreenPro",
  "aboutSummit",
  "highlightsTitle",
  "highlights",
  "focusedAreaTitle",
  "areaPoints",
  "eventOutcomesTitle",
  "eventOutcomes",
  "speakers",
  "agenda",
  "sponsorsTitle",
  "sponsors",
  "createdAt",
  "updatedAt",
];

/** Deep snapshot for the last saved summit state (baseline must not share live form refs). */
export function cloneSummitDataSnapshot(data: SummitData): SummitData {
  const next = { ...data } as SummitData;
  for (const key of SUMMIT_DATA_KEYS) {
    assignClonedSummitField(next, key, data);
  }
  return next;
}

/** Restore one tab's fields from the last saved snapshot, discarding unsaved edits. */
export function applySummitSectionFromBaseline(
  data: SummitData,
  baseline: SummitData,
  tab: SummitSectionId
): SummitData {
  const next = { ...data };
  for (const key of summitSectionDataKeys(tab)) {
    assignClonedSummitField(next, key, baseline);
  }
  return next;
}

/** Discard unsaved edits on the tab being left and reload the destination tab from baseline. */
export function discardSummitTabDrafts(
  data: SummitData,
  baseline: SummitData,
  leavingTab: SummitSectionId,
  enteringTab: SummitSectionId
): SummitData {
  let next = applySummitSectionFromBaseline(data, baseline, leavingTab);
  if (enteringTab !== leavingTab) {
    next = applySummitSectionFromBaseline(next, baseline, enteringTab);
  }
  return next;
}
