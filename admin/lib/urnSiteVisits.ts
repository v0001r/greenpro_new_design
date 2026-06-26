import axios from "axios";
import { extractApiMessageFromBody } from "./formatApiError";

export type UrnSiteVisit = {  id: string;
  urnNo: string;
  name: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  auditType: string | null;
  auditConductedOn: string | null;
  conductedBy: string | null;
};

export type UrnSiteVisitInput = {
  urnNo: string;
  name: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode?: string;
  country: string;
  auditType?: string;
  auditConductedOn?: string;
  conductedBy?: string;
};

export type UrnSiteVisitsListResult = {
  rows: UrnSiteVisit[];
  total: number;
  page: number;
  limit: number;
};

/** Manufacturing plant option for site-visit `name` (single select). */
export type UrnSiteVisitPlantOption = {
  plantName: string;
  label: string;
  eoiNo: string;
  plantLocation: string;
  city: string;
  stateName: string;
  countryName: string;
};

function pickString(row: Record<string, unknown>, ...keys: string[]): string {
  for (const key of keys) {
    const value = row[key];
    if (typeof value === "string" && value.trim()) return value.trim();
    if (value != null && value !== "" && String(value).trim()) return String(value).trim();
  }
  return "";
}

function pickNullableString(row: Record<string, unknown>, ...keys: string[]): string | null {
  const value = pickString(row, ...keys);
  return value || null;
}

function normalizeDateInput(value: string | null | undefined): string {
  if (!value) return "";
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  if (/^\d{2}-\d{2}-\d{4}$/.test(trimmed)) {
    const [dd, mm, yyyy] = trimmed.split("-");
    return `${yyyy}-${mm}-${dd}`;
  }
  const isoPrefix = trimmed.match(/^(\d{4}-\d{2}-\d{2})/);
  if (isoPrefix) return isoPrefix[1];
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return trimmed.slice(0, 10);
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, "0");
  const d = String(parsed.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** `YYYY-MM-DD` storage value to `dd-mm-yyyy` display. */
export function urnSiteVisitDateToDisplay(value: string | null | undefined): string {
  const normalized = normalizeDateInput(value);
  if (!normalized) return "";
  const [yyyy, mm, dd] = normalized.split("-");
  if (!yyyy || !mm || !dd) return "";
  return `${dd}-${mm}-${yyyy}`;
}

/** Parse `dd-mm-yyyy` (or `YYYY-MM-DD`) to `YYYY-MM-DD` for storage. */
export function parseUrnSiteVisitDateDisplayInput(value: string | null | undefined): string {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const match = raw.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
  if (!match) return "";
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31 || year < 1000 || year > 9999) {
    return "";
  }
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function formatUrnSiteVisitDate(value: string | null | undefined): string {
  if (!value?.trim()) return "—";
  const display = urnSiteVisitDateToDisplay(value);
  return display || value.trim();
}

/** Local calendar date as `YYYY-MM-DD` for `<input type="date" min="…">`. */
export function todayLocalDateInputValue(referenceDate: Date = new Date()): string {
  const y = referenceDate.getFullYear();
  const m = String(referenceDate.getMonth() + 1).padStart(2, "0");
  const d = String(referenceDate.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** True when `dateStr` is a calendar date strictly before today (local). */
export function isAuditScheduledDateInPast(
  dateStr: string | null | undefined,
  referenceDate: Date = new Date()
): boolean {
  const trimmed = (dateStr ?? "").trim();
  if (!trimmed || !/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return false;
  return trimmed < todayLocalDateInputValue(referenceDate);
}

export const SITE_VISIT_ADDRESS_MIN_LENGTH = 3;
export const SITE_VISIT_ADDRESS_MAX_LENGTH = 100;
/** Hard cap in the drawer input (101st character blocked; valid content is still 3–100). */
export const SITE_VISIT_ADDRESS_INPUT_MAX_LENGTH = 101;

export const SITE_VISIT_CITY_MIN_LENGTH = 3;
export const SITE_VISIT_CITY_MAX_LENGTH = 75;
/** Hard cap in the drawer city input (76th character blocked; valid content is still 3–75). */
export const SITE_VISIT_CITY_INPUT_MAX_LENGTH = 76;

export const SITE_VISIT_CONDUCTED_BY_MIN_LENGTH = 3;
export const SITE_VISIT_CONDUCTED_BY_MAX_LENGTH = 75;
/** Hard cap in the drawer input (76th character blocked; valid content is still 3–75). */
export const SITE_VISIT_CONDUCTED_BY_INPUT_MAX_LENGTH = 76;

/** Text address fields validated for length (3–100 chars). */
export type SiteVisitAddressField = "addressLine1" | "addressLine2" | "city";

const SITE_VISIT_ADDRESS_FIELD_LABELS: Record<SiteVisitAddressField, string> = {
  addressLine1: "Address line 1",
  addressLine2: "Address line 2",
  city: "City",
};

/** Location fields required when adding a site visit (address line 2 stays optional). */
export type SiteVisitLocationField =
  | "name"
  | SiteVisitAddressField
  | "state"
  | "country";

export type SiteVisitAuditField = "auditType" | "auditConductedOn" | "conductedBy";

export type SiteVisitFieldErrors = Partial<
  Record<SiteVisitLocationField | SiteVisitAuditField, string>
>;

export type SiteVisitFormValidationOptions = {
  /** Edit drawer: location + audit fields are all required (address line 2 stays optional). */
  requireAuditFields?: boolean;
};

/** Validates a single address text field (used on change in the drawer). */
export function getSiteVisitAddressFieldError(
  field: SiteVisitAddressField,
  input: UrnSiteVisitInput
): string | undefined {
  const label = SITE_VISIT_ADDRESS_FIELD_LABELS[field];
  const raw = field === "addressLine2" ? (input.addressLine2 ?? "") : input[field];
  const value = raw.trim();
  const required = field !== "addressLine2";

  if (!value) {
    return required ? `${label} is required.` : undefined;
  }

  if (field === "city") {
    if (value.length < SITE_VISIT_CITY_MIN_LENGTH) {
      return `${label} must be at least ${SITE_VISIT_CITY_MIN_LENGTH} characters.`;
    }
    if (value.length > SITE_VISIT_CITY_MAX_LENGTH) {
      return "Only 75 characters are required.";
    }
    return undefined;
  }

  if (value.length < SITE_VISIT_ADDRESS_MIN_LENGTH) {
    return `${label} must be at least ${SITE_VISIT_ADDRESS_MIN_LENGTH} characters.`;
  }
  if (value.length > SITE_VISIT_ADDRESS_MAX_LENGTH) {
    return "Only 100 characters are required.";
  }
  return undefined;
}

export function getSiteVisitConductedByFieldError(
  input: UrnSiteVisitInput,
  options?: { required?: boolean }
): string | undefined {
  const value = (input.conductedBy ?? "").trim();
  const required = options?.required ?? false;

  if (!value) {
    return required ? "Conducted by is required." : undefined;
  }
  if (value.length < SITE_VISIT_CONDUCTED_BY_MIN_LENGTH) {
    return `Conducted by must be at least ${SITE_VISIT_CONDUCTED_BY_MIN_LENGTH} characters.`;
  }
  if (value.length > SITE_VISIT_CONDUCTED_BY_MAX_LENGTH) {
    return "Only 75 characters are required.";
  }
  return undefined;
}

export function getSiteVisitAuditDateFieldError(
  input: UrnSiteVisitInput,
  options?: { required?: boolean }
): string | undefined {
  const auditConductedOn = (input.auditConductedOn ?? "").trim();
  const required = options?.required ?? false;

  if (!auditConductedOn) {
    return required ? "Audit scheduled on is required." : undefined;
  }
  if (isAuditScheduledDateInPast(auditConductedOn)) {
    return "Audit scheduled on cannot be a past date.";
  }
  return undefined;
}

/** Pull a postal / PIN code from address text (e.g. Indian `602 106` in plant location). */
export function extractPostalCodeFromSiteVisitAddress(...addresses: Array<string | undefined>): string {
  const combined = addresses
    .map((value) => String(value ?? "").trim())
    .filter(Boolean)
    .join(" ");
  if (!combined) return "";

  const indiaPin = combined.match(/\b(\d{3}\s*\d{3})\b/);
  if (indiaPin?.[1]) return indiaPin[1].replace(/\s/g, "");

  const trailingDigits = combined.match(/\b(\d{4,6}(?:-\d{4})?)\s*$/);
  if (trailingDigits?.[1]) return trailingDigits[1];

  return "";
}

export function resolveSiteVisitPostalCode(input: UrnSiteVisitInput): string {
  const explicit = (input.postalCode ?? "").trim();
  if (explicit) return explicit;
  return extractPostalCodeFromSiteVisitAddress(input.addressLine1, input.addressLine2);
}

export function getSiteVisitFormFieldErrors(
  input: UrnSiteVisitInput,
  options?: SiteVisitFormValidationOptions
): SiteVisitFieldErrors {
  const errors: SiteVisitFieldErrors = {};
  if (!input.name.trim()) errors.name = "Plant name is required.";

  for (const field of ["addressLine1", "addressLine2", "city"] as const) {
    const message = getSiteVisitAddressFieldError(field, input);
    if (message) errors[field] = message;
  }

  if (!input.state.trim()) errors.state = "State is required.";
  if (!input.country.trim()) errors.country = "Country is required.";

  const requireAudit = Boolean(options?.requireAuditFields);
  const auditDateError = getSiteVisitAuditDateFieldError(input, { required: requireAudit });
  if (auditDateError) errors.auditConductedOn = auditDateError;

  if (requireAudit) {
    if (!(input.auditType ?? "").trim()) errors.auditType = "Audit type is required.";
    const conductedByError = getSiteVisitConductedByFieldError(input, { required: true });
    if (conductedByError) errors.conductedBy = conductedByError;
  } else {
    const conductedByError = getSiteVisitConductedByFieldError(input);
    if (conductedByError) errors.conductedBy = conductedByError;
  }

  return errors;
}

export function validateSiteVisitForm(
  input: UrnSiteVisitInput,
  options?: SiteVisitFormValidationOptions
): string | null {
  const errors = getSiteVisitFormFieldErrors(input, options);
  const first = Object.values(errors).find(Boolean);
  return first ?? null;
}

export function parseUrnSiteVisit(raw: unknown): UrnSiteVisit | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  const id = pickString(row, "_id", "id");
  if (!id) return null;
  return {
    id,
    urnNo: pickString(row, "urnNo", "urn_no"),
    name: pickString(row, "name"),
    addressLine1: pickString(row, "addressLine1", "address_line1", "address1"),
    addressLine2: pickString(row, "addressLine2", "address_line2", "address2"),
    city: pickString(row, "city"),
    state: pickString(row, "state"),
    postalCode: pickString(row, "postalCode", "postal_code", "zip"),
    country: pickString(row, "country"),
    auditType: pickNullableString(row, "auditType", "audit_type"),
    auditConductedOn: pickNullableString(row, "auditConductedOn", "audit_conducted_on"),
    conductedBy: pickNullableString(row, "conductedBy", "conducted_by"),
  };
}

function extractRowsArray(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== "object") return [];
  const obj = payload as Record<string, unknown>;
  for (const key of ["items", "rows", "siteVisits", "site_visits", "data"]) {
    const candidate = obj[key];
    if (Array.isArray(candidate)) return candidate;
  }
  return [];
}

export function parseUrnSiteVisitsListResponse(data: unknown): UrnSiteVisitsListResult {
  const root = data && typeof data === "object" ? (data as Record<string, unknown>) : {};
  const envelope = root.data !== undefined && !Array.isArray(root.data) ? root : root;
  const payload =
    envelope.data !== undefined && typeof envelope.data === "object" && !Array.isArray(envelope.data)
      ? (envelope.data as Record<string, unknown>)
      : envelope;

  const rowsSource = Array.isArray(envelope.data)
    ? envelope.data
    : extractRowsArray(payload);

  const rows = rowsSource
    .map((item) => parseUrnSiteVisit(item))
    .filter((row): row is UrnSiteVisit => row !== null);

  const total = Number(
    root.total ?? payload.total ?? envelope.total ?? rows.length
  );
  const page = Number(root.page ?? payload.page ?? envelope.page ?? 1) || 1;
  const limit = Number(root.limit ?? payload.limit ?? envelope.limit ?? 10) || 10;

  return {
    rows,
    total: Number.isFinite(total) ? total : rows.length,
    page: Number.isFinite(page) ? page : 1,
    limit: Number.isFinite(limit) ? limit : 10,
  };
}

export function parseUrnSiteVisitDetailResponse(data: unknown): UrnSiteVisit | null {
  if (!data || typeof data !== "object") return null;
  const root = data as Record<string, unknown>;
  const payload = root.data ?? root;
  return parseUrnSiteVisit(payload);
}

export function emptyUrnSiteVisitForm(urnNo: string): UrnSiteVisitInput {
  return {
    urnNo,
    name: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    country: "",
    auditType: "",
    auditConductedOn: "",
    conductedBy: "",
  };
}

export function urnSiteVisitToFormInput(visit: UrnSiteVisit): UrnSiteVisitInput {
  return {
    urnNo: visit.urnNo,
    name: visit.name,
    addressLine1: visit.addressLine1,
    addressLine2: visit.addressLine2,
    city: visit.city,
    state: visit.state,
    postalCode: visit.postalCode,
    country: visit.country,
    auditType: visit.auditType ?? "",
    auditConductedOn: normalizeDateInput(visit.auditConductedOn),
    conductedBy: visit.conductedBy ?? "",
  };
}

/** Match a registered manufacturing plant by name (case-insensitive). */
export function findUrnSiteVisitPlantOption(
  options: UrnSiteVisitPlantOption[],
  plantName: string | null | undefined
): UrnSiteVisitPlantOption | null {
  const needle = String(plantName ?? "").trim().toLowerCase();
  if (!needle) return null;
  return (
    options.find((option) => option.plantName.trim().toLowerCase() === needle) ?? null
  );
}

export function parseUrnSiteVisitPlantOptionsResponse(
  data: unknown
): UrnSiteVisitPlantOption[] {
  if (!data || typeof data !== "object") return [];
  const root = data as Record<string, unknown>;
  const payload = root.data ?? root.options ?? root;
  const list = Array.isArray(payload) ? payload : [];
  const out: UrnSiteVisitPlantOption[] = [];
  for (const raw of list) {
    if (!raw || typeof raw !== "object") continue;
    const row = raw as Record<string, unknown>;
    const plantName = pickString(row, "plantName", "plant_name", "name");
    if (!plantName) continue;
    out.push({
      plantName,
      label: pickString(row, "label") || plantName,
      eoiNo: pickString(row, "eoiNo", "eoi_no"),
      plantLocation: pickString(row, "plantLocation", "plant_location"),
      city: pickString(row, "city"),
      stateName: pickString(row, "stateName", "state_name", "state"),
      countryName: pickString(row, "countryName", "country_name", "country"),
    });
  }
  return out;
}

export function buildUrnSiteVisitRequestBody(input: UrnSiteVisitInput, includeUrnNo: boolean) {
  const addressLine1 = input.addressLine1.trim();
  const addressLine2 = (input.addressLine2 ?? "").trim();
  const postalCode = resolveSiteVisitPostalCode(input);

  const body: Record<string, string> = {
    name: input.name.trim(),
    addressLine1,
    addressLine2,
    city: input.city.trim(),
    state: input.state.trim(),
    postalCode,
    country: input.country.trim(),
  };

  if (includeUrnNo) body.urnNo = input.urnNo.trim();

  const auditType = (input.auditType ?? "").trim();
  const conductedBy = (input.conductedBy ?? "").trim();
  const auditConductedOn = (input.auditConductedOn ?? "").trim();
  if (auditType) body.auditType = auditType;
  if (conductedBy) body.conductedBy = conductedBy;
  if (auditConductedOn) body.auditConductedOn = auditConductedOn;

  return body;
}

/** True when API reports duplicate plant name for this URN (409 Conflict). */
export function isSiteVisitNameConflictError(err: unknown): boolean {
  if (!axios.isAxiosError(err)) return false;
  if (err.response?.status !== 409) return false;
  const msg = extractApiMessageFromBody(err.response?.data).toLowerCase();
  return msg.includes("site visit") && msg.includes("already exists");
}

/** Field error for plant name when save returns a duplicate-name conflict. */
export function getSiteVisitNameErrorFromApi(err: unknown): string | null {
  if (!isSiteVisitNameConflictError(err)) return null;
  const message = axios.isAxiosError(err)
    ? extractApiMessageFromBody(err.response?.data).trim()
    : "";
  return message || "A site visit with this name already exists for this URN";
}
