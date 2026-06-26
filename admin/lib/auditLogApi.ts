import { api } from "@/lib/api";

export type AuditLogOutcome = "success" | "failure";

type AuditValuePayload = Record<string, unknown> | unknown[] | string | number | boolean | null;

export type AuditLogEntry = {
  _id: string;
  created_at?: string;
  createdAt?: string;
  occurred_at?: string;
  action?: string;
  outcome?: AuditLogOutcome | string;
  module?: string;
  module_name?: string;
  moduleName?: string;
  module_label?: string;
  moduleLabel?: string;
  module_display?: string;
  moduleDisplay?: string;
  product_name?: string | null;
  productName?: string | null;
  product?: {
    name?: string | null;
    productName?: string | null;
    product_name?: string | null;
  } | null;
  action_type?: string;
  entity_name?: string;
  description?: string;
  performed_by?: {
    user_id?: string;
    name?: string;
    email?: string;
  };
  http_method?: string;
  route?: string;
  status_code?: number;
  actor?: {
    user_id?: string;
    role?: string;
    vendor_id?: string;
    manufacturer_id?: string;
  };
  resource?: {
    type?: string;
    id?: string;
    urn_no?: string;
    name?: string;
    product_name?: string;
    productName?: string;
  };
  request?: {
    correlation_id?: string;
    correlationId?: string;
    request_id?: string;
    requestId?: string;
    ip?: string;
    user_agent?: string;
  };
  old_values?: Record<string, unknown> | null;
  new_values?: Record<string, unknown> | null;
  changes?: Record<string, unknown> | null;
  transformed_old_values?: AuditValuePayload;
  transformed_new_values?: AuditValuePayload;
  transformed_changes?: AuditValuePayload;
  transformed_deleted_values?: AuditValuePayload;
  transformedOldValues?: AuditValuePayload;
  transformedNewValues?: AuditValuePayload;
  transformedChanges?: AuditValuePayload;
  transformedDeletedValues?: AuditValuePayload;
  old_values_transformed?: AuditValuePayload;
  new_values_transformed?: AuditValuePayload;
  changes_transformed?: AuditValuePayload;
  deleted_values_transformed?: AuditValuePayload;
  oldValuesTransformed?: AuditValuePayload;
  newValuesTransformed?: AuditValuePayload;
  changesTransformed?: AuditValuePayload;
  deletedValuesTransformed?: AuditValuePayload;
  deleted_values?: AuditValuePayload;
  deletedValues?: AuditValuePayload;
  display_values?: {
    old_values?: AuditValuePayload;
    new_values?: AuditValuePayload;
    changes?: AuditValuePayload;
    deleted_values?: AuditValuePayload;
  };
  displayValues?: {
    oldValues?: AuditValuePayload;
    newValues?: AuditValuePayload;
    changes?: AuditValuePayload;
    deletedValues?: AuditValuePayload;
  };
  metadata?: Record<string, unknown>;
  user_display?: string | null;
  action_display?: string | null;
  related_entries?: AuditLogEntry[];
  related_count?: number;
};

export type AuditLogFilters = {
  page?: number;
  limit?: number;
  action?: string;
  module?: string;
  action_type?: string;
  actor_user_id?: string;
  resource_type?: string;
  resource_id?: string;
  urn_no?: string;
  from?: string;
  to?: string;
  search?: string;
};

const AUDIT_TIMELINE_PAGE_SIZE = 100;

export type AuditLogListResponse = {
  data: AuditLogEntry[];
  meta: {
    total: number;
    page: number;
    limit: number;
    pages: number;
    from?: string;
    to?: string;
  };
};

export type AuditLogModuleOption = {
  value: string;
  label: string;
};

type AuditLogApiResponse = {
  success?: boolean;
  message?: string;
  data?: AuditLogEntry[];
  meta?: Partial<AuditLogListResponse["meta"]> & {
    totalCount?: number;
    totalPages?: number;
  };
  pagination?: {
    totalCount?: number;
    total?: number;
    page?: number;
    limit?: number;
    totalPages?: number;
    pages?: number;
  };
  totalCount?: number;
  total?: number;
  totalPages?: number;
};

function compactParams(filters: AuditLogFilters): Record<string, string | number> {
  const params: Record<string, string | number> = {};
  Object.entries(filters).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    if (typeof value === "string" && !value.trim()) return;
    params[key] = typeof value === "string" ? value.trim() : value;
  });
  return params;
}

function parseAuditTimestampMs(row: AuditLogEntry): number {
  const value = row.created_at ?? row.createdAt ?? row.occurred_at ?? "";
  const timestamp = new Date(value).getTime();
  return Number.isNaN(timestamp) ? 0 : timestamp;
}

function cleanedLabel(value?: string | null): string {
  return String(value ?? "").trim();
}

function formatAuditLabel(value: string): string {
  return value
    .split("_")
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : part))
    .join(" ");
}

export function auditLogCreatedAt(row: AuditLogEntry): string | undefined {
  return row.created_at ?? row.createdAt ?? row.occurred_at;
}

export function sortAuditLogEntriesDescending(rows: AuditLogEntry[]): AuditLogEntry[] {
  return [...rows].sort((a, b) => parseAuditTimestampMs(b) - parseAuditTimestampMs(a));
}

function auditGroupKey(row: AuditLogEntry): string {
  const request = row.request;
  const requestKey =
    request?.correlation_id ?? request?.correlationId ?? request?.request_id ?? request?.requestId;
  return String(requestKey ?? "").trim();
}

export function consolidateAuditLogEntries(rows: AuditLogEntry[]): AuditLogEntry[] {
  const sortedRows = sortAuditLogEntriesDescending(rows);
  const groups = new Map<string, AuditLogEntry[]>();
  const standalone: AuditLogEntry[] = [];

  sortedRows.forEach((row) => {
    const key = auditGroupKey(row);
    if (!key) {
      standalone.push(row);
      return;
    }
    const group = groups.get(key) ?? [];
    group.push(row);
    groups.set(key, group);
  });

  const groupedRows = Array.from(groups.values()).map((group) => {
    if (group.length === 1) return group[0]!;
    return {
      ...group[0]!,
      related_entries: group,
      related_count: group.length,
    };
  });

  return sortAuditLogEntriesDescending([...standalone, ...groupedRows]);
}

export function auditLogModuleLabel(row: AuditLogEntry): string {
  const apiModuleLabel =
    cleanedLabel(row.module_name) ||
    cleanedLabel(row.moduleName) ||
    cleanedLabel(row.module_label) ||
    cleanedLabel(row.moduleLabel) ||
    cleanedLabel(row.module_display) ||
    cleanedLabel(row.moduleDisplay);
  if (apiModuleLabel) return apiModuleLabel;

  const moduleKey = cleanedLabel(row.module);
  const normalizedModuleKey = moduleKey.replace(/[-_\s]/g, "").toLowerCase();
  if (["category", "categories"].includes(normalizedModuleKey)) return "Category";
  if (["sector", "sectors", "managesectors"].includes(normalizedModuleKey)) return "Sector";
  if (["standard", "standards", "managestandards"].includes(normalizedModuleKey)) return "Standard";
  if (moduleKey && moduleKey.toLowerCase() !== "other") return formatAuditLabel(moduleKey);

  return "Other";
}

function auditLogModuleValue(row: AuditLogEntry): string {
  return cleanedLabel(row.module);
}

function flattenAuditRows(rows: AuditLogEntry[]): AuditLogEntry[] {
  return rows.flatMap((row) => (row.related_entries?.length ? row.related_entries : [row]));
}

export function buildAuditLogModuleOptions(rows: AuditLogEntry[]): AuditLogModuleOption[] {
  const options = new Map<string, string>();

  flattenAuditRows(rows).forEach((row) => {
    const value = auditLogModuleValue(row);
    if (!value) return;
    const label = auditLogModuleLabel(row);
    if (!options.has(value) || options.get(value) === "Other") {
      options.set(value, label);
    }
  });

  return Array.from(options, ([value, label]) => ({ value, label })).sort((a, b) =>
    a.label.localeCompare(b.label)
  );
}

export function isAuditDeleteAction(row: AuditLogEntry): boolean {
  const candidates = [row.action_type, row.action, row.action_display];
  return candidates.some((value) => String(value ?? "").trim().toLowerCase().includes("delete"));
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function normalizeAuditValues(value: unknown): Record<string, unknown> | null {
  if (value == null) return null;
  if (isPlainRecord(value)) return value;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed || trimmed.toLowerCase() === "null") return null;
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (parsed == null) return null;
      return isPlainRecord(parsed) ? parsed : { value: parsed };
    } catch {
      return { value: trimmed };
    }
  }
  if (Array.isArray(value)) return value.length === 0 ? null : { items: value };
  return { value };
}

export function safeAuditDisplayValue(value: unknown): string {
  if (value === null || value === undefined) return "null";
  if (typeof value === "string") return value.trim() === "[object Object]" ? "No displayable details" : value;
  if (typeof value === "number" || typeof value === "boolean" || typeof value === "bigint") {
    return String(value);
  }
  return meaningfulNestedDisplay(value) ?? "No displayable details";
}

function readStringField(record: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

function fileNameFromPath(value: string): string {
  const withoutQuery = value.split(/[?#]/)[0] ?? "";
  const parts = withoutQuery.split(/[\\/]/).filter(Boolean);
  try {
    return decodeURIComponent(parts[parts.length - 1] ?? "");
  } catch {
    return parts[parts.length - 1] ?? "";
  }
}

function looksLikeFileKey(key: string): boolean {
  return /(file|document|attachment|certificate|image|pdf|doc|passport|upload)/i.test(key);
}

function fileDisplayName(value: unknown, keyHint = ""): string | null {
  if (value === null || value === undefined) {
    return looksLikeFileKey(keyHint) ? "File unavailable" : null;
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return looksLikeFileKey(keyHint) ? "File unavailable" : null;
    return looksLikeFileKey(keyHint) ? fileNameFromPath(trimmed) || trimmed : null;
  }

  if (Array.isArray(value)) {
    if (!looksLikeFileKey(keyHint) && !value.some((item) => fileDisplayName(item))) return null;
    const names = Array.from(
      new Set(
        value
          .map((item) => fileDisplayName(item, keyHint))
          .filter((name): name is string => Boolean(name && name !== "File unavailable"))
      )
    );
    return names.length > 0 ? names.join(", ") : "File unavailable";
  }

  if (!isPlainRecord(value)) return null;

  const explicitName = readStringField(value, [
    "fileName",
    "filename",
    "file_name",
    "originalName",
    "originalname",
    "original_name",
    "displayName",
    "display_name",
    "title",
  ]);
  if (explicitName) return explicitName;

  const path = readStringField(value, [
    "fileUrl",
    "file_url",
    "url",
    "path",
    "location",
    "key",
    "href",
  ]);
  if (path) return fileNameFromPath(path) || path;

  const hasFileMetadata = Object.keys(value).some((key) =>
    /^(file|fileName|filename|file_name|fileUrl|file_url|url|path|location|key|href|mime|mimeType|mimetype|size|originalName|originalname|original_name|displayName|display_name)$/i.test(
      key
    )
  );
  return hasFileMetadata || looksLikeFileKey(keyHint) ? "File unavailable" : null;
}

function primitiveDisplayValue(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed === "[object Object]" ? "" : trimmed;
  }
  if (typeof value === "number" || typeof value === "boolean" || typeof value === "bigint") {
    return String(value);
  }
  return "";
}

function meaningfulNestedDisplay(value: unknown, depth = 0): string | null {
  if (isEmptyAuditValue(value)) return null;

  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean" || typeof value === "bigint") {
    return primitiveDisplayValue(value) || null;
  }

  if (Array.isArray(value)) {
    const rendered = Array.from(
      new Set(
        value
          .map((item) => meaningfulNestedDisplay(item, depth + 1))
          .filter((item): item is string => Boolean(item))
      )
    );
    return rendered.length > 0 ? rendered.join(", ") : null;
  }

  if (!isPlainRecord(value)) return null;

  const fileName = fileDisplayName(value);
  if (fileName && fileName !== "File unavailable") return fileName;

  const directLabel = readStringField(value, [
    "label",
    "name",
    "title",
    "displayName",
    "display_name",
    "productName",
    "product_name",
    "manufacturerName",
    "manufacturer_name",
    "vendorName",
    "vendor_name",
    "email",
  ]);
  if (directLabel) return directLabel;

  if (depth >= 2) return null;

  const fields = Object.entries(value)
    .filter(([key, fieldValue]) => !looksLikeSystemCalculatedKey(key) && !looksLikeStatusLabelKey(key) && !isEmptyAuditValue(fieldValue))
    .flatMap(([key, fieldValue]) => {
      if (looksLikeIdentifierKey(key)) return [];
      const rendered = meaningfulNestedDisplay(fieldValue, depth + 1);
      if (!rendered || looksLikeIdentifierValue(rendered)) return [];
      return [`${formatAuditLabel(key)}: ${rendered}`];
    });

  return fields.length > 0 ? fields.join(", ") : null;
}

function auditDisplayValue(key: string, value: unknown): string {
  return fileDisplayName(value, key) ?? safeAuditDisplayValue(value);
}

function looksLikeStatusKey(key: string): boolean {
  return /status$/i.test(key.trim());
}

function looksLikeStatusLabelKey(key: string): boolean {
  const trimmed = key.trim();
  return (
    /^status[_-]?(label|name|display|text)$/i.test(trimmed) ||
    /status(Label|Name|Display|Text)$/i.test(trimmed) ||
    /status[_-](label|name|display|text)$/i.test(trimmed)
  );
}

function statusLabelForKey(record: Record<string, unknown>, key: string): string {
  const candidates = [
    `${key}_label`,
    `${key}_name`,
    `${key}_display`,
    `${key}_text`,
    `${key}Label`,
    `${key}Name`,
    `${key}Display`,
    `${key}Text`,
  ];

  if (key === "status") {
    candidates.push("status_label", "status_name", "status_display", "status_text", "statusLabel");
  }

  for (const candidate of candidates) {
    const value = record[candidate];
    if (typeof value === "string" && value.trim()) return value.trim();
  }

  const value = record[key];
  if (isPlainRecord(value)) {
    const label = readStringField(value, ["label", "name", "display", "text", "title"]);
    if (label) return label;
  }

  return "";
}

function isNumericStatusValue(value: unknown): boolean {
  return typeof value === "number" || (typeof value === "string" && /^\d+$/.test(value.trim()));
}

function isEmptyAuditValue(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === "string") return value.trim() === "";
  if (Array.isArray(value)) return value.length === 0;
  if (isPlainRecord(value)) return Object.keys(value).length === 0;
  return false;
}

export function safeAuditText(value: unknown, fallback = "-"): string {
  if (value === null || value === undefined) return fallback;
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed || fallback;
  }
  if (typeof value === "number" || typeof value === "boolean" || typeof value === "bigint") {
    return String(value);
  }
  return meaningfulNestedDisplay(value) ?? fallback;
}

function recordFieldText(record: Record<string, unknown> | undefined, keys: string[]): string {
  if (!record) return "";
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

export function auditLogProductName(row: AuditLogEntry): string {
  const metadata = isPlainRecord(row.metadata) ? row.metadata : undefined;
  const product = isPlainRecord(row.product) ? row.product : undefined;
  return (
    safeAuditText(row.product_name, "") ||
    safeAuditText(row.productName, "") ||
    recordFieldText(product, ["productName", "product_name", "name"]) ||
    recordFieldText(row.resource, ["productName", "product_name", "name"]) ||
    recordFieldText(metadata, ["productName", "product_name", "product"]) ||
    ""
  );
}

export function auditLogDescription(row: AuditLogEntry): string {
  const productName = auditLogProductName(row);
  if (productName) return productName;

  const description = safeAuditText(row.description, "");
  if (description) return description;

  const entityName = safeAuditText(row.entity_name, "");
  if (entityName) return entityName;

  const moduleLabel = auditLogModuleLabel(row).toLowerCase();
  const resourceType = safeAuditText(row.resource?.type, "").toLowerCase();
  if (moduleLabel.includes("product") || resourceType.includes("product")) {
    return "Product name unavailable";
  }

  return "-";
}

export function auditLogValueEntries(values: unknown): [string, string][] {
  const normalized = normalizeAuditValues(values);
  if (!normalized) return [];
  try {
    const fileName = fileDisplayName(normalized);
    if (fileName) return [["file", fileName]];

    return Object.entries(normalized).flatMap(([key, value]) => {
      if (looksLikeStatusLabelKey(key)) return [];

      if (looksLikeStatusKey(key)) {
        const label = statusLabelForKey(normalized, key);
        if (label) return [[key, label]];
        if (isEmptyAuditValue(value)) return [];
        if (isNumericStatusValue(value)) return [];
      }

      return [[key, auditDisplayValue(key, value)]];
    });
  } catch {
    return [];
  }
}

function looksLikeIdentifierKey(key: string): boolean {
  const trimmed = key.trim();
  const normalized = trimmed.toLowerCase();
  return (
    normalized === "id" ||
    normalized === "_id" ||
    /(?:^|[_-])id$/i.test(trimmed) ||
    /Id$/.test(trimmed)
  );
}

function looksLikeIdentifierValue(value: string): boolean {
  const trimmed = value.trim();
  return /^[a-f0-9]{24}$/i.test(trimmed);
}

function looksLikeSystemCalculatedKey(key: string): boolean {
  const trimmed = key.trim();
  const normalized = trimmed.replace(/[-_\s]/g, "").toLowerCase();
  return (
    looksLikeIdentifierKey(trimmed) ||
    normalized === "__v" ||
    normalized === "v" ||
    normalized === "createdat" ||
    normalized === "updatedat" ||
    normalized === "deletedat" ||
    normalized === "modifiedat" ||
    normalized === "createdon" ||
    normalized === "updatedon" ||
    normalized === "deletedon" ||
    normalized === "createddate" ||
    normalized === "updateddate" ||
    normalized === "deleteddate" ||
    normalized === "timestamp" ||
    normalized === "timestamps" ||
    normalized === "createdby" ||
    normalized === "updatedby" ||
    normalized === "deletedby" ||
    normalized === "modifiedby"
  );
}

function meaningfulAuditValueEntries(values: unknown): [string, string][] {
  return auditLogValueEntries(values).filter(
    ([key, value]) => !looksLikeSystemCalculatedKey(key) && !looksLikeIdentifierValue(value)
  );
}

function humanReadableAuditValueEntries(values: unknown): [string, string][] {
  return meaningfulAuditValueEntries(values);
}

function firstAuditValueEntries(values: unknown[]): [string, string][] {
  for (const value of values) {
    const entries = meaningfulAuditValueEntries(value);
    if (entries.length > 0) return entries;
  }
  return [];
}

function filterUnchangedComparisonEntries(
  oldEntries: [string, string][],
  newEntries: [string, string][]
): {
  oldEntries: [string, string][];
  newEntries: [string, string][];
} {
  const oldMap = new Map(oldEntries);
  const newMap = new Map(newEntries);
  const allKeys = new Set([...oldMap.keys(), ...newMap.keys()]);
  const changedKeys = new Set(
    [...allKeys].filter((key) => oldMap.get(key) !== newMap.get(key))
  );

  return {
    oldEntries: oldEntries.filter(([key]) => changedKeys.has(key)),
    newEntries: newEntries.filter(([key]) => changedKeys.has(key)),
  };
}

function relatedAuditEntries(row: AuditLogEntry): AuditLogEntry[] {
  return row.related_entries?.length ? row.related_entries : [row];
}

function actionEntryPrefix(row: AuditLogEntry, index: number): string {
  const label = safeAuditText(row.action_display || row.action_type || row.action, "");
  return label ? `${formatAuditLabel(label)} ${index + 1}` : `Event ${index + 1}`;
}

function combineRelatedEntries(
  row: AuditLogEntry,
  pickEntries: (entry: AuditLogEntry) => [string, string][]
): [string, string][] {
  const related = relatedAuditEntries(row);
  if (related.length === 1) return pickEntries(related[0]!);

  return related.flatMap((entry, index) =>
    pickEntries(entry).map(
      ([key, value]): [string, string] => [`${actionEntryPrefix(entry, index)} - ${key}`, value]
    )
  );
}

function baseAuditLogOldValueEntries(row: AuditLogEntry): [string, string][] {
  const transformedEntries = firstAuditValueEntries([
    row.transformed_old_values,
    row.transformedOldValues,
    row.old_values_transformed,
    row.oldValuesTransformed,
    row.display_values?.old_values,
    row.displayValues?.oldValues,
  ]);
  return transformedEntries.length > 0 ? transformedEntries : humanReadableAuditValueEntries(row.old_values);
}

export function auditLogOldValueEntries(row: AuditLogEntry): [string, string][] {
  return combineRelatedEntries(row, baseAuditLogOldValueEntries);
}

function baseAuditLogNewValueEntries(row: AuditLogEntry): [string, string][] {
  const transformedEntries = firstAuditValueEntries([
    row.transformed_new_values,
    row.transformedNewValues,
    row.new_values_transformed,
    row.newValuesTransformed,
    row.display_values?.new_values,
    row.displayValues?.newValues,
  ]);
  return transformedEntries.length > 0 ? transformedEntries : humanReadableAuditValueEntries(row.new_values);
}

export function auditLogNewValueEntries(row: AuditLogEntry): [string, string][] {
  return combineRelatedEntries(row, baseAuditLogNewValueEntries);
}

export function auditLogComparisonEntries(row: AuditLogEntry): {
  oldEntries: [string, string][];
  newEntries: [string, string][];
} {
  return filterUnchangedComparisonEntries(
    auditLogOldValueEntries(row),
    auditLogNewValueEntries(row)
  );
}

function baseAuditLogChangeEntries(row: AuditLogEntry): [string, string][] {
  const transformedEntries = firstAuditValueEntries([
    row.transformed_changes,
    row.transformedChanges,
    row.changes_transformed,
    row.changesTransformed,
    row.display_values?.changes,
    row.displayValues?.changes,
  ]);
  return transformedEntries.length > 0 ? transformedEntries : humanReadableAuditValueEntries(row.changes);
}

export function auditLogChangeEntries(row: AuditLogEntry): [string, string][] {
  return combineRelatedEntries(row, baseAuditLogChangeEntries);
}

function baseAuditLogDeletedValueEntries(row: AuditLogEntry): [string, string][] {
  const transformedEntries = firstAuditValueEntries([
    row.transformed_deleted_values,
    row.transformedDeletedValues,
    row.deleted_values_transformed,
    row.deletedValuesTransformed,
    row.display_values?.deleted_values,
    row.displayValues?.deletedValues,
  ]);
  if (transformedEntries.length > 0) return transformedEntries;

  const explicitDeletedEntries = humanReadableAuditValueEntries(row.deleted_values ?? row.deletedValues);
  if (explicitDeletedEntries.length > 0) return explicitDeletedEntries;

  return isAuditDeleteAction(row) ? baseAuditLogOldValueEntries(row) : [];
}

export function auditLogDeletedValueEntries(row: AuditLogEntry): [string, string][] {
  return combineRelatedEntries(row, baseAuditLogDeletedValueEntries);
}

export function auditLogHasDetailValues(row: AuditLogEntry): boolean {
  return (
    auditLogDeletedValueEntries(row).length > 0 ||
    auditLogOldValueEntries(row).length > 0 ||
    auditLogNewValueEntries(row).length > 0 ||
    auditLogChangeEntries(row).length > 0
  );
}

export async function fetchAuditLogEntries(
  filters: AuditLogFilters
): Promise<AuditLogListResponse> {
  const page = Math.max(1, filters.page ?? 1);
  const limit = Math.min(100, Math.max(1, filters.limit ?? 20));
  const { data } = await api.get<AuditLogApiResponse>("/admin/audit-log", {
    params: compactParams({ ...filters, page, limit }),
  });

  const rawRows = Array.isArray(data.data) ? data.data : [];
  const rows = consolidateAuditLogEntries(sortAuditLogEntriesDescending(rawRows));
  const meta = data.meta ?? {};
  const pagination = data.pagination ?? {};
  const total = Number(
    meta.total ?? meta.totalCount ?? pagination.totalCount ?? pagination.total ?? data.totalCount ?? data.total ?? rows.length
  );
  const safeLimit = Number(meta.limit ?? pagination.limit ?? limit) || limit;
  const pages =
    Number(
      meta.pages ?? meta.totalPages ?? pagination.pages ?? pagination.totalPages ?? data.totalPages
    ) || Math.ceil(total / safeLimit) || 1;

  return {
    data: rows,
    meta: {
      total,
      page: Number(meta.page ?? pagination.page ?? page) || page,
      limit: safeLimit,
      pages: Math.max(1, pages),
      from: typeof meta.from === "string" ? meta.from : undefined,
      to: typeof meta.to === "string" ? meta.to : undefined,
    },
  };
}

export async function fetchCompleteAuditLogTimeline(
  filters: Omit<AuditLogFilters, "page" | "limit">
): Promise<AuditLogListResponse> {
  const first = await fetchAuditLogEntries({
    ...filters,
    page: 1,
    limit: AUDIT_TIMELINE_PAGE_SIZE,
  });
  const pages = Math.max(1, first.meta.pages);

  if (pages === 1) {
    return {
      data: consolidateAuditLogEntries(first.data),
      meta: {
        ...first.meta,
        page: 1,
        limit: first.data.length || first.meta.limit,
        pages: 1,
        total: first.meta.total || first.data.length,
      },
    };
  }

  const rest = await Promise.all(
    Array.from({ length: pages - 1 }, (_, index) =>
      fetchAuditLogEntries({
        ...filters,
        page: index + 2,
        limit: AUDIT_TIMELINE_PAGE_SIZE,
      })
    )
  );
  const allRows = consolidateAuditLogEntries([
    ...first.data,
    ...rest.flatMap((result) => result.data),
  ]);

  return {
    data: allRows,
    meta: {
      ...first.meta,
      page: 1,
      limit: allRows.length || first.meta.limit,
      pages: 1,
      total: first.meta.total || allRows.length,
    },
  };
}
