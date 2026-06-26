import {
  HERO_BANNER_CROP_ASPECT,
  HERO_BANNER_CROP_HEIGHT,
  HERO_BANNER_CROP_WIDTH,
  SQUARE_IMAGE_CROP_ASPECT,
  SQUARE_IMAGE_CROP_SIZE,
} from "@/lib/heroBannerCrop";

export type SummitStatus = "active" | "inactive";

export function isSummitStatusActive(status: SummitStatus): boolean {
  return status === "active";
}

/** Normalise API / legacy values to active | inactive. */
export function parseSummitStatus(value: unknown): SummitStatus {
  const raw = String(value ?? "").trim().toLowerCase();
  if (raw === "active" || raw === "published" || raw === "1" || raw === "true") return "active";
  return "inactive";
}

export type SummitTextRow = { id: string; sortOrder: number; text: string };

export type SummitSponsorTier =
  | "Title Sponsor"
  | "Principal"
  | "Platinum Sponsor"
  | "Gold Sponsor"
  | "Silver Sponsor"
  | "Bronze Sponsor"
  | "Partner";

export type SummitRichText = { title: string; content: string };

export type SummitBanner = {
  id: string;
  sortOrder: number;
  title: string;
  subtitle: string;
  imageUrl: string;
};

export type SummitPdfItem = {
  id: string;
  sortOrder: number;
  title: string;
  fileUrl: string;
  fileName: string;
};

export type SummitSpeaker = {
  id: string;
  sortOrder: number;
  name: string;
  sub: string;
  /** Single plain-text field — separate from tag pills. */
  keyPoint: string;
  tags: string[];
  imageUrl: string;
};

export type SummitSponsor = {
  id: string;
  sortOrder: number;
  name: string;
  tier: SummitSponsorTier | string;
  logoUrl: string;
};

export interface SummitData {
  id: string;
  basic: {
    year: string;
    title: string;
    slug: string;
    date: string;
    location: string;
    status: SummitStatus;
  };
  banners: SummitBanner[];
  industrialPdfs: SummitPdfItem[];
  buildingsPdfs: SummitPdfItem[];
  aboutGreenPro: SummitRichText;
  aboutSummit: SummitRichText;
  highlightsTitle: string;
  highlights: SummitTextRow[];
  focusedAreaTitle: string;
  areaPoints: SummitTextRow[];
  eventOutcomesTitle: string;
  eventOutcomes: SummitTextRow[];
  speakers: SummitSpeaker[];
  agenda: SummitRichText;
  sponsorsTitle: string;
  sponsors: SummitSponsor[];
  createdAt: string;
  updatedAt: string;
}

export type SummitListItem = {
  id: string;
  year: string;
  title: string;
  slug: string;
  date: string;
  location: string;
  status: SummitStatus;
  coverImageUrl: string | null;
  speakerCount: number;
  sponsorCount: number;
  bannerCount: number;
  createdAt: string;
  updatedAt: string;
};

export type SummitUploadType =
  | "banner"
  | "speaker"
  | "sponsor"
  | "pdf_industrial"
  | "pdf_buildings";

export type SummitUiSectionId =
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

export type SummitApiSectionKey =
  | "basic"
  | "banners"
  | "downloads"
  | "about-greenpro"
  | "about-summit"
  | "highlights"
  | "speakers"
  | "agenda"
  | "sponsors"
  | "focused-area"
  | "event-outcomes";

export const SPONSOR_TIERS: readonly SummitSponsorTier[] = [
  "Title Sponsor",
  "Principal",
  "Platinum Sponsor",
  "Gold Sponsor",
  "Silver Sponsor",
  "Bronze Sponsor",
  "Partner",
] as const;

/** Earliest year offered in the summit year dropdown. */
export const SUMMIT_YEAR_MIN = 2019;

/** Summit hero banner crop / display size (px). */
export const SUMMIT_BANNER_WIDTH = HERO_BANNER_CROP_WIDTH;
export const SUMMIT_BANNER_HEIGHT = HERO_BANNER_CROP_HEIGHT;
export const SUMMIT_BANNER_ASPECT = HERO_BANNER_CROP_ASPECT;

/** Square crop for speaker photos and sponsor logos (px). */
export const SUMMIT_SQUARE_IMAGE_SIZE = SQUARE_IMAGE_CROP_SIZE;
export const SUMMIT_SQUARE_IMAGE_ASPECT = SQUARE_IMAGE_CROP_ASPECT;

/** Maximum downloadable PDFs per downloads category (industrial / buildings). */
export const SUMMIT_PDF_MAX_PER_CATEGORY = 2;

/** Max characters for speaker key points (single plain-text field). */
export const SUMMIT_SPEAKER_KEY_POINT_MAX_LENGTH = 75;

export function normalizeSpeakerKeyPoint(text: string | undefined): string {
  return String(text ?? "")
    .trim()
    .slice(0, SUMMIT_SPEAKER_KEY_POINT_MAX_LENGTH);
}

export function summitUid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2, 10);
}

export function emptySummit(): SummitData {
  return {
    id: "",
    basic: { year: "", title: "", slug: "", date: "", location: "", status: "inactive" },
    banners: [],
    industrialPdfs: [],
    buildingsPdfs: [],
    aboutGreenPro: { title: "About GreenPro", content: "" },
    aboutSummit: { title: "About GreenPro Summit", content: "" },
    highlightsTitle: "Highlights of GreenPro Summit",
    highlights: [],
    focusedAreaTitle: "Focused Area",
    areaPoints: [],
    eventOutcomesTitle: "Event Outcomes",
    eventOutcomes: [],
    speakers: [],
    agenda: { title: "GreenPro's Core Agenda", content: "" },
    sponsorsTitle: "Our Sponsors & Partners",
    sponsors: [],
    createdAt: "",
    updatedAt: "",
  };
}
