/** URN activity log row (vendor + admin Quick View timeline). */
export type UrnActivityLogItem = {
  activity?: string;
  status?: string | number;
  activity_status?: string | number;
  responsibility?: string;
  next_activity?: string;
  next_responsibility?: string;
  created_at?: string;
  updated_at?: string;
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
  if (root.data && typeof root.data === "object" && Array.isArray((root.data as Record<string, unknown>).items)) {
    return (root.data as Record<string, unknown>).items as UrnActivityLogItem[];
  }
  if (Array.isArray(root.items)) return root.items as UrnActivityLogItem[];
  if (Array.isArray(root)) return root as UrnActivityLogItem[];
  return [];
}
