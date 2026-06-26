import { resolveMediaUrl } from "@/lib/resolveMediaUrl";
import {
  emptySummit,
  normalizeSpeakerKeyPoint,
  summitUid,
  type SummitApiSectionKey,
  type SummitBanner,
  type SummitData,
  type SummitListItem,
  type SummitPdfItem,
  type SummitRichText,
  type SummitSpeaker,
  type SummitSponsor,
  type SummitStatus,
  type SummitTextRow,
  type SummitUiSectionId,
  parseSummitStatus,
} from "@/lib/summit.types";

function str(v: unknown): string {
  return v == null ? "" : String(v).trim();
}

function asRecord(v: unknown): Record<string, unknown> | null {
  if (v != null && typeof v === "object" && !Array.isArray(v)) {
    return v as Record<string, unknown>;
  }
  return null;
}

function pickUrl(...candidates: unknown[]): string {
  for (const c of candidates) {
    const s = str(c);
    if (s) return resolveMediaUrl(s);
  }
  return "";
}

function pickStatus(v: unknown): SummitStatus {
  return parseSummitStatus(v);
}

function mapBanner(raw: Record<string, unknown>, index: number): SummitBanner {
  return {
    id: str(raw.id) || summitUid(),
    sortOrder: typeof raw.sortOrder === "number" ? raw.sortOrder : index,
    title: str(raw.title),
    subtitle: str(raw.subtitle),
    imageUrl: pickUrl(raw.imageUrl, raw.image),
  };
}

function mapPdf(raw: Record<string, unknown>, index: number): SummitPdfItem {
  return {
    id: str(raw.id) || summitUid(),
    sortOrder: typeof raw.sortOrder === "number" ? raw.sortOrder : index,
    title: str(raw.title),
    fileUrl: pickUrl(raw.fileUrl, raw.file),
    fileName: str(raw.fileName),
  };
}

function mapTextRow(raw: Record<string, unknown>, index: number): SummitTextRow {
  return {
    id: str(raw.id ?? raw._id) || summitUid(),
    sortOrder:
      typeof raw.sortOrder === "number"
        ? raw.sortOrder
        : typeof raw.sort_order === "number"
          ? raw.sort_order
          : index,
    text: str(raw.text ?? raw.content ?? raw.label ?? raw.point ?? raw.value ?? raw.name ?? raw.description),
  };
}

function mapTextRowsFromRaw(raw: unknown): SummitTextRow[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item, index) => {
    if (typeof item === "string") {
      return { id: summitUid(), sortOrder: index, text: item.trim() };
    }
    return mapTextRow(item != null && typeof item === "object" ? (item as Record<string, unknown>) : {}, index);
  });
}

function resolveBulletList(
  record: Record<string, unknown>,
  sectionKeys: string[],
  itemKeys: string[]
): SummitTextRow[] {
  for (const sectionKey of sectionKeys) {
    const section = record[sectionKey];
    if (Array.isArray(section)) return mapTextRowsFromRaw(section);
    const sectionObj = asRecord(section);
    if (sectionObj) {
      for (const itemKey of itemKeys) {
        if (Array.isArray(sectionObj[itemKey])) return mapTextRowsFromRaw(sectionObj[itemKey]);
      }
    }
  }
  for (const itemKey of itemKeys) {
    if (Array.isArray(record[itemKey])) return mapTextRowsFromRaw(record[itemKey]);
  }
  return [];
}

function resolveSectionTitle(
  record: Record<string, unknown>,
  sectionKeys: string[],
  titleKeys: string[],
  defaultTitle: string
): string {
  for (const titleKey of titleKeys) {
    const top = str(record[titleKey]);
    if (top) return top;
  }
  for (const sectionKey of sectionKeys) {
    const sectionObj = asRecord(record[sectionKey]);
    if (!sectionObj) continue;
    for (const titleKey of titleKeys) {
      const nested = str(sectionObj[titleKey]);
      if (nested) return nested;
    }
    const sectionTitle = str(sectionObj.title);
    if (sectionTitle) return sectionTitle;
  }
  return defaultTitle;
}

function mergeRichSections(record: Record<string, unknown>): Record<string, unknown> {
  const richSections = record.richSections ?? record.rich_sections;
  if (!Array.isArray(richSections)) return record;

  const merged: Record<string, unknown> = { ...record };
  for (const entry of richSections) {
    const section = asRecord(entry);
    if (!section) continue;
    const type = str(section.type ?? section.section ?? section.key ?? section.id).toLowerCase();

    if (type.includes("highlight")) {
      if (!merged.highlightsTitle) merged.highlightsTitle = section.title ?? section.highlightsTitle;
      if (!merged.highlights) merged.highlights = section.highlights ?? section.items ?? section.points;
      continue;
    }
    if (type.includes("focused")) {
      if (!merged.focusedAreaTitle) merged.focusedAreaTitle = section.title ?? section.focusedAreaTitle;
      if (!merged.areaPoints && !merged.focusedAreas) {
        merged.areaPoints = section.areaPoints ?? section.focusedAreas ?? section.items ?? section.points;
      }
      continue;
    }
    if (type.includes("outcome")) {
      if (!merged.eventOutcomesTitle) merged.eventOutcomesTitle = section.title ?? section.eventOutcomesTitle;
      if (!merged.eventOutcomes) {
        merged.eventOutcomes = section.eventOutcomes ?? section.items ?? section.points ?? section.outcomes;
      }
      continue;
    }
    if (type.includes("agenda")) {
      if (!merged.agenda) {
        merged.agenda = {
          title: section.title ?? section.agendaTitle,
          content: section.content ?? section.body ?? section.html ?? section.agendaContent,
        };
      }
      if (!merged.agendaTitle) merged.agendaTitle = section.title ?? section.agendaTitle;
      if (!merged.agendaContent) {
        merged.agendaContent = section.content ?? section.body ?? section.html ?? section.agendaContent;
      }
    }
  }
  return merged;
}

function flattenSummitRecord(record: Record<string, unknown>): Record<string, unknown> {
  let merged: Record<string, unknown> = { ...record };
  const sections = asRecord(record.sections);
  if (sections) merged = { ...merged, ...sections };

  for (const key of [
    "highlights",
    "focused-area",
    "focused_area",
    "focusedArea",
    "event-outcomes",
    "event_outcomes",
    "eventOutcomes",
    "agenda",
    "about-greenpro",
    "about_greenpro",
    "aboutGreenPro",
    "about-summit",
    "about_summit",
    "aboutSummit",
  ]) {
    const section = asRecord(merged[key]);
    if (section) merged = { ...merged, ...section };
  }

  return mergeRichSections(merged);
}

function mapRichText(
  raw: Record<string, unknown> | null | undefined,
  defaultTitle: string
): SummitRichText {
  if (!raw) return { title: defaultTitle, content: "" };
  return {
    title: str(raw.title) || defaultTitle,
    content: str(raw.content ?? raw.body ?? raw.html),
  };
}

function escapeHtmlForAgendaList(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function pickAgendaRichText(record: Record<string, unknown>): SummitRichText {
  const nested =
    record.agenda != null && typeof record.agenda === "object" && !Array.isArray(record.agenda)
      ? (record.agenda as Record<string, unknown>)
      : null;
  if (nested) {
    return mapRichText(nested, "GreenPro's Core Agenda");
  }

  const title = str(record.agendaTitle) || "GreenPro's Core Agenda";
  const content = str(record.agendaContent ?? record.agenda_content);
  if (content) return { title, content };

  const rawAgenda = record.agenda;
  if (!Array.isArray(rawAgenda) || rawAgenda.length === 0) {
    return { title, content: "" };
  }

  const items = rawAgenda
    .map((item) => {
      if (item == null) return "";
      if (typeof item === "string") return item.trim();
      if (typeof item !== "object") return "";
      const row = item as Record<string, unknown>;
      return str(row.text ?? row.content ?? row.label);
    })
    .filter(Boolean);

  if (items.length === 0) return { title, content: "" };
  const lis = items.map((t) => `<li>${escapeHtmlForAgendaList(t)}</li>`).join("");
  return { title, content: `<ul>${lis}</ul>` };
}

function parseStringArray(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.map((t) => str(t)).filter(Boolean);
  const single = str(raw);
  if (!single) return [];
  return single
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
}

function stringArraysEqual(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((value, index) => value === b[index]);
}

function mapSpeaker(raw: Record<string, unknown>, index: number): SummitSpeaker {
  const tags = parseStringArray(raw.tags);
  const keyPointsFromApi = parseStringArray(raw.keyPoints ?? raw.key_points);
  let keyPoint = normalizeSpeakerKeyPoint(str(raw.keyPoint ?? raw.key_point));

  if (!keyPoint) {
    if (keyPointsFromApi.length === 1) {
      keyPoint = normalizeSpeakerKeyPoint(keyPointsFromApi[0]);
    } else if (keyPointsFromApi.length > 1 && !stringArraysEqual(keyPointsFromApi, tags)) {
      keyPoint = normalizeSpeakerKeyPoint(keyPointsFromApi[0]);
    }
  }

  // Some API payloads echo tag pills into keyPoints — do not show tags as key point text.
  if (keyPoint && tags.length > 0) {
    if (stringArraysEqual(keyPointsFromApi, tags) || keyPoint === tags.join(" ")) {
      keyPoint = "";
    }
  }

  return {
    id: str(raw.id) || summitUid(),
    sortOrder: typeof raw.sortOrder === "number" ? raw.sortOrder : index,
    name: str(raw.name),
    sub: str(raw.sub),
    keyPoint,
    tags,
    imageUrl: pickUrl(raw.imageUrl, raw.image),
  };
}

function mapSponsor(raw: Record<string, unknown>, index: number): SummitSponsor {
  return {
    id: str(raw.id) || summitUid(),
    sortOrder: typeof raw.sortOrder === "number" ? raw.sortOrder : index,
    name: str(raw.name),
    tier: str(raw.tier) || "Partner",
    logoUrl: pickUrl(raw.logoUrl, raw.logo),
  };
}

function mapArray<T>(
  raw: unknown,
  mapper: (item: Record<string, unknown>, index: number) => T
): T[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item, index) =>
    mapper(item != null && typeof item === "object" ? (item as Record<string, unknown>) : {}, index)
  );
}

function normalizeSummitSpeaker(
  speaker: SummitSpeaker & { keyPoints?: string[] }
): SummitSpeaker {
  let keyPoint = normalizeSpeakerKeyPoint(speaker.keyPoint);
  const tags = Array.isArray(speaker.tags) ? speaker.tags : [];

  if (!keyPoint && Array.isArray(speaker.keyPoints) && speaker.keyPoints.length > 0) {
    const legacyKeyPoints = speaker.keyPoints.map((point) => point.trim()).filter(Boolean);
    if (legacyKeyPoints.length === 1 && !stringArraysEqual(legacyKeyPoints, tags)) {
      keyPoint = normalizeSpeakerKeyPoint(legacyKeyPoints[0]);
    }
  }

  return {
    ...speaker,
    keyPoint,
    tags,
  };
}

function normalizeSummitData(data: SummitData): SummitData {
  return {
    ...data,
    speakers: (data.speakers ?? []).map(normalizeSummitSpeaker),
  };
}

export { normalizeSummitData };

export function parseSummitDetailPayload(raw: unknown): SummitData {
  if (raw == null || typeof raw !== "object") return emptySummit();
  const o = raw as Record<string, unknown>;
  let record = o;
  if (o.data != null && typeof o.data === "object") {
    record = o.data as Record<string, unknown>;
  }
  if (record.summit != null && typeof record.summit === "object") {
    record = record.summit as Record<string, unknown>;
  }
  record = flattenSummitRecord(record);

  const basicRaw =
    record.basic != null && typeof record.basic === "object"
      ? (record.basic as Record<string, unknown>)
      : record;

  const aboutGp =
    record.aboutGreenPro != null && typeof record.aboutGreenPro === "object"
      ? (record.aboutGreenPro as Record<string, unknown>)
      : {};

  const aboutSum =
    record.aboutSummit != null && typeof record.aboutSummit === "object"
      ? (record.aboutSummit as Record<string, unknown>)
      : {};

  const highlights = resolveBulletList(record, ["highlights"], [
    "highlights",
    "items",
    "points",
    "rows",
    "entries",
  ]);
  const areaPoints = resolveBulletList(
    record,
    ["focusedArea", "focused_area", "focused-area", "focusedAreaSection"],
    ["areaPoints", "focusedAreas", "focused_areas", "items", "points", "rows"]
  );
  const eventOutcomes = resolveBulletList(
    record,
    ["eventOutcomes", "event_outcomes", "eventOutcomesSection"],
    ["eventOutcomes", "event_outcomes", "items", "points", "outcomes", "rows"]
  );

  const summit: SummitData = {
    id: str(record.id ?? record._id),
    basic: {
      year: str(basicRaw.year ?? record.year),
      title: str(basicRaw.title ?? record.title),
      slug: str(basicRaw.slug ?? record.slug),
      date: str(basicRaw.date ?? record.date),
      location: str(basicRaw.location ?? record.location),
      status: pickStatus(basicRaw.status ?? record.status),
    },
    banners: mapArray(record.banners, mapBanner),
    industrialPdfs: normalizeSinglePdfList(mapArray(record.industrialPdfs, mapPdf)),
    buildingsPdfs: normalizeSinglePdfList(mapArray(record.buildingsPdfs, mapPdf)),
    aboutGreenPro: mapRichText(aboutGp, "About GreenPro"),
    aboutSummit: mapRichText(aboutSum, "About GreenPro Summit"),
    highlightsTitle: resolveSectionTitle(
      record,
      ["highlights"],
      ["highlightsTitle", "highlights_title"],
      "Highlights of GreenPro Summit"
    ),
    highlights,
    focusedAreaTitle: resolveSectionTitle(
      record,
      ["focusedArea", "focused_area", "focused-area"],
      ["focusedAreaTitle", "focused_area_title"],
      "Focused Area"
    ),
    areaPoints,
    eventOutcomesTitle: resolveSectionTitle(
      record,
      ["eventOutcomes", "event_outcomes", "event-outcomes"],
      ["eventOutcomesTitle", "event_outcomes_title"],
      "Event Outcomes"
    ),
    eventOutcomes,
    speakers: mapArray(record.speakers, mapSpeaker),
    agenda: pickAgendaRichText(record),
    sponsorsTitle: str(record.sponsorsTitle ?? record.sponsors_title) || "Our Sponsors & Partners",
    sponsors: mapArray(record.sponsors, mapSponsor),
    createdAt: str(record.createdAt ?? record.created_at),
    updatedAt: str(record.updatedAt ?? record.updated_at),
  };
  return normalizeSummitData(summit);
}

function mapSummitListItem(raw: Record<string, unknown>): SummitListItem {
  const basicRaw =
    raw.basic != null && typeof raw.basic === "object"
      ? (raw.basic as Record<string, unknown>)
      : {};
  const cover = pickUrl(
    raw.coverImageUrl,
    raw.cover_image_url,
    basicRaw.coverImageUrl,
    basicRaw.cover_image_url
  );
  return {
    id: str(raw.id ?? raw._id),
    year: str(basicRaw.year ?? raw.year),
    title: str(basicRaw.title ?? raw.title),
    slug: str(basicRaw.slug ?? raw.slug),
    date: str(basicRaw.date ?? raw.date),
    location: str(basicRaw.location ?? raw.location),
    status: pickStatus(basicRaw.status ?? raw.status),
    coverImageUrl: cover || null,
    speakerCount: Number(raw.speakerCount ?? raw.speaker_count ?? 0) || 0,
    sponsorCount: Number(raw.sponsorCount ?? raw.sponsor_count ?? 0) || 0,
    bannerCount: Number(raw.bannerCount ?? raw.banner_count ?? 0) || 0,
    createdAt: str(raw.createdAt ?? raw.created_at),
    updatedAt: str(raw.updatedAt ?? raw.updated_at),
  };
}

export function parseSummitListPayload(raw: unknown): {
  items: SummitListItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
} {
  const empty = { items: [], total: 0, page: 1, limit: 50, totalPages: 1 };
  if (raw == null) return empty;

  if (Array.isArray(raw)) {
    const items = mapArray(raw, mapSummitListItem);
    return {
      items,
      total: items.length,
      page: 1,
      limit: items.length || 50,
      totalPages: 1,
    };
  }

  if (typeof raw !== "object") return empty;
  const o = raw as Record<string, unknown>;

  let itemsRaw: unknown;
  let meta: Record<string, unknown>;

  if (Array.isArray(o.data)) {
    itemsRaw = o.data;
    meta = o;
  } else if (o.data != null && typeof o.data === "object") {
    const nested = o.data as Record<string, unknown>;
    itemsRaw = nested.items ?? nested.summits ?? nested.rows ?? nested.list;
    meta = { ...o, ...nested };
  } else {
    itemsRaw = o.items ?? o.summits ?? o.rows ?? o.list;
    meta = o;
  }

  const items = mapArray(itemsRaw, mapSummitListItem);
  const total = Number(meta.total ?? items.length) || items.length;
  const page = Number(meta.page ?? 1) || 1;
  const limit = Number(meta.limit ?? 50) || 50;
  const totalPages =
    Number(meta.totalPages ?? meta.total_pages) || Math.max(1, Math.ceil(total / limit));
  return { items, total, page, limit, totalPages };
}

export function uiSectionToApiSection(tab: SummitUiSectionId): SummitApiSectionKey {
  const map: Record<SummitUiSectionId, SummitApiSectionKey> = {
    basic: "basic",
    banners: "banners",
    pdfs: "downloads",
    about: "about-greenpro",
    summit: "about-summit",
    highlights: "highlights",
    speakers: "speakers",
    agenda: "agenda",
    sponsors: "sponsors",
    "focused-area": "focused-area",
    "event-outcomes": "event-outcomes",
  };
  return map[tab];
}

function withSortOrder<T extends { sortOrder: number }>(items: T[]): T[] {
  return items.map((item, index) => ({ ...item, sortOrder: index }));
}

function stripMediaUrlsForApi(items: SummitBanner[]): SummitBanner[] {
  return withSortOrder(
    items.map(({ id, sortOrder, title, subtitle, imageUrl }) => ({
      id,
      sortOrder,
      title,
      subtitle,
      imageUrl: imageUrl.startsWith("data:") ? "" : imageUrl,
    }))
  );
}

/** Downloads tab allows at most one PDF per category (industrial / buildings). */
function normalizeSinglePdfList(items: SummitPdfItem[]): SummitPdfItem[] {
  if (items.length === 0) return [];
  const first = items[0];
  return [
    {
      ...first,
      sortOrder: 0,
      fileUrl: first.fileUrl.startsWith("data:") ? "" : first.fileUrl,
    },
  ];
}

function stripPdfForApi(items: SummitPdfItem[]): SummitPdfItem[] {
  return normalizeSinglePdfList(
    withSortOrder(
      items.map(({ id, sortOrder, title, fileUrl, fileName }) => ({
        id,
        sortOrder,
        title,
        fileUrl,
        fileName,
      }))
    )
  );
}

export function buildSectionPatchBody(tab: SummitUiSectionId, data: SummitData): Record<string, unknown> {
  switch (tab) {
    case "basic": {
      const { slug: _slug, ...basicFields } = data.basic;
      return { basic: basicFields, ...basicFields };
    }
    case "banners":
      return { banners: stripMediaUrlsForApi(data.banners) };
    case "pdfs":
      return {
        industrialPdfs: stripPdfForApi(data.industrialPdfs),
        buildingsPdfs: stripPdfForApi(data.buildingsPdfs),
      };
    case "about":
      return { title: data.aboutGreenPro.title, content: data.aboutGreenPro.content };
    case "summit":
      return { title: data.aboutSummit.title, content: data.aboutSummit.content };
    case "highlights":
      return {
        highlightsTitle: data.highlightsTitle,
        highlights: withSortOrder(data.highlights),
      };
    case "speakers":
      return {
        speakers: withSortOrder(
          data.speakers.map(({ id, sortOrder, name, sub, keyPoint, tags, imageUrl }) => {
            const normalizedKeyPoint = normalizeSpeakerKeyPoint(keyPoint);
            return {
              id,
              sortOrder,
              name,
              sub,
              keyPoint: normalizedKeyPoint,
              keyPoints: normalizedKeyPoint ? [normalizedKeyPoint] : [],
              tags,
              imageUrl: imageUrl.startsWith("data:") ? "" : imageUrl,
            };
          })
        ),
      };
    case "agenda":
      return { title: data.agenda.title, content: data.agenda.content };
    case "sponsors":
      return {
        sponsorsTitle: data.sponsorsTitle,
        sponsors: withSortOrder(
          data.sponsors.map(({ id, sortOrder, name, tier, logoUrl }) => ({
            id,
            sortOrder,
            name,
            tier,
            logoUrl: logoUrl.startsWith("data:") ? "" : logoUrl,
          }))
        ),
      };
    case "focused-area":
      return {
        focusedAreaTitle: data.focusedAreaTitle,
        areaPoints: withSortOrder(data.areaPoints),
      };
    case "event-outcomes":
      return {
        eventOutcomesTitle: data.eventOutcomesTitle,
        eventOutcomes: withSortOrder(data.eventOutcomes),
      };
    default:
      return {};
  }
}

export function buildFullSummitPatchBody(data: SummitData): Record<string, unknown> {
  return {
    basic: data.basic,
    banners: stripMediaUrlsForApi(data.banners),
    industrialPdfs: stripPdfForApi(data.industrialPdfs),
    buildingsPdfs: stripPdfForApi(data.buildingsPdfs),
    aboutGreenPro: data.aboutGreenPro,
    aboutSummit: data.aboutSummit,
    highlightsTitle: data.highlightsTitle,
    highlights: withSortOrder(data.highlights),
    speakers: buildSectionPatchBody("speakers", data).speakers,
    agenda: data.agenda,
    sponsorsTitle: data.sponsorsTitle,
    sponsors: buildSectionPatchBody("sponsors", data).sponsors,
    focusedAreaTitle: data.focusedAreaTitle,
    areaPoints: withSortOrder(data.areaPoints),
    eventOutcomesTitle: data.eventOutcomesTitle,
    eventOutcomes: withSortOrder(data.eventOutcomes),
  };
}

function summitConflictMessage(err: unknown): string {
  if (err && typeof err === "object" && (err as { message?: string }).message) {
    return String((err as { message?: string }).message).toLowerCase();
  }
  const ax = err as { response?: { data?: unknown } };
  const data = ax.response?.data;
  if (data && typeof data === "object") {
    return String((data as Record<string, unknown>).message ?? "").toLowerCase();
  }
  return "";
}

/** Years already used by other summits (optionally excluding the summit being edited). */
export function buildOccupiedSummitYears(
  items: SummitListItem[],
  excludeSummitId?: string
): Set<string> {
  const years = new Set<string>();
  const exclude = excludeSummitId?.trim();
  for (const item of items) {
    if (exclude && item.id === exclude) continue;
    const year = str(item.year);
    if (year) years.add(year);
  }
  return years;
}

export function pickSummitYearFieldError(
  fieldErrors?: Record<string, string>
): string | undefined {
  if (!fieldErrors) return undefined;
  return fieldErrors["basic.year"] ?? fieldErrors.year;
}

export function isSummitSlugConflict(err: unknown): boolean {
  if (
    err &&
    typeof err === "object" &&
    (err as { name?: string; status?: number }).name === "SummitApiError" &&
    (err as { status?: number }).status === 409
  ) {
    const msg = summitConflictMessage(err);
    return !msg.includes("year");
  }
  if (!err || typeof err !== "object") return false;
  const ax = err as { response?: { status?: number; data?: unknown } };
  if (ax.response?.status === 409) {
    const msg = summitConflictMessage(err);
    return !msg.includes("year");
  }
  const msg = summitConflictMessage(err);
  return msg.includes("slug");
}

export function isSummitYearConflict(err: unknown): boolean {
  if (
    err &&
    typeof err === "object" &&
    (err as { name?: string; fieldErrors?: Record<string, string> }).name === "SummitApiError"
  ) {
    const apiErr = err as { status?: number; fieldErrors?: Record<string, string>; message?: string };
    if (pickSummitYearFieldError(apiErr.fieldErrors)) return true;
    if (apiErr.status === 409 && summitConflictMessage(err).includes("year")) return true;
    if (summitConflictMessage(err).includes("year")) return true;
  }
  if (!err || typeof err !== "object") return false;
  const ax = err as { response?: { status?: number; data?: unknown } };
  const msg = summitConflictMessage(err);
  if (msg.includes("year")) return true;
  const data = ax.response?.data;
  if (data && typeof data === "object") {
    const fe = (data as Record<string, unknown>).fieldErrors ?? (data as Record<string, unknown>).errors;
    if (fe && typeof fe === "object" && pickSummitYearFieldError(fe as Record<string, string>)) {
      return true;
    }
  }
  return false;
}
