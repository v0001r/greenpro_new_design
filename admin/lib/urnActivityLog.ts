/** URN activity log row (admin + vendor Quick View). */
export type UrnActivityLogItem = {
  activity?: string;
  status?: string | number;
  activity_status?: string | number;
  responsibility?: string;
  next_activity?: string;
  next_responsibility?: string;
  created_at?: string;
  updated_at?: string;
  createdAt?: string;
  updatedAt?: string;
};

const DEFAULT_ACTIVITY_LOG_PATH = "/activity-log/{urn}";

export function activityLogGetByUrnPath(urnNo: string): string {
  const template =
    (typeof process !== "undefined" && process.env.NEXT_PUBLIC_ACTIVITY_LOG_GET_BY_URN_PATH?.trim()) ||
    DEFAULT_ACTIVITY_LOG_PATH;
  return template.replace(/\{urn(_no)?\}/gi, encodeURIComponent(urnNo.trim()));
}

export function extractActivityLogsPayload(data: unknown): UrnActivityLogItem[] {
  if (!data || typeof data !== "object") return [];
  const root = data as Record<string, unknown>;
  if (Array.isArray(root.data)) return root.data as UrnActivityLogItem[];
  if (
    root.data &&
    typeof root.data === "object" &&
    Array.isArray((root.data as Record<string, unknown>).items)
  ) {
    return (root.data as Record<string, unknown>).items as UrnActivityLogItem[];
  }
  if (Array.isArray(root.items)) return root.items as UrnActivityLogItem[];
  if (Array.isArray(root.allEntries)) return root.allEntries as UrnActivityLogItem[];
  if (Array.isArray(root)) return root as UrnActivityLogItem[];
  return [];
}

/** Backend `GET /activity-log/:urn` may include pre-resolved Quick View row. */
export function extractQuickViewActivityFromResponse(data: unknown): UrnActivityLogItem | null {
  if (!data || typeof data !== "object") return null;
  const root = data as Record<string, unknown>;
  const candidate = root.quickView ?? root.currentActivity;
  if (candidate && typeof candidate === "object" && !Array.isArray(candidate)) {
    return candidate as UrnActivityLogItem;
  }
  return null;
}

function activityLogTimeMs(log: UrnActivityLogItem): number {
  const raw = log.created_at ?? log.createdAt ?? log.updated_at ?? log.updatedAt ?? "";
  const t = Date.parse(String(raw));
  return Number.isFinite(t) ? t : 0;
}

/** Chronological order for full activity history (oldest first). */
export function sortActivityLogsChronologically(logs: UrnActivityLogItem[]): UrnActivityLogItem[] {
  return [...logs].sort((a, b) => activityLogTimeMs(a) - activityLogTimeMs(b));
}
