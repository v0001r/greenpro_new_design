import axios from "axios";
import { api } from "@/lib/api";

export type NotificationTimeFilter = "all" | "today" | "week" | "30d" | "90d";

/** API list row — `seen` is numeric: 0 = unseen, 1 = seen. */
export type AdminNotification = {
  _id: string;
  id: string;
  title: string;
  message: string;
  name: string;
  role: string;
  type: string;
  source: string;
  seen: 0 | 1;
  seenAt: string | null;
  createdAt: string;
  referenceType?: string | null;
  referenceId?: string | null;
  actorName?: string | null;
};

/** Normalized row for UI (includes relative `time`). */
export type NotificationItem = AdminNotification & {
  time: string;
};

export type NotificationsListResult = {
  items: NotificationItem[];
  totalCount: number;
  currentPage: number;
  totalPages: number;
  unreadCount: number;
};

export const NOTIFICATIONS_UPDATED_EVENT = "gp-admin-notifications-updated";

const ADMIN_NOTIFICATIONS_BASE = "/admin/notifications";

export type NotificationsUpdatedDetail = {
  unreadDelta?: number;
  unreadCount?: number;
};

export function normalizeSeen(raw: unknown): 0 | 1 {
  if (raw === 1 || raw === "1" || raw === true) return 1;
  return 0;
}

export function isUnread(n: { seen: number }): boolean {
  return n.seen === 0;
}

export function isRead(n: { seen: number }): boolean {
  return n.seen === 1;
}

export function dispatchNotificationsUpdated(detail?: NotificationsUpdatedDetail) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent<NotificationsUpdatedDetail>(NOTIFICATIONS_UPDATED_EVENT, {
        detail: detail ?? {},
      }),
    );
  }
}

export function notificationDetailPath(id: string): string {
  return `/dashboard/notifications?id=${encodeURIComponent(id)}`;
}

export function formatRelativeTime(input?: string): string {
  if (!input) return "Just now";
  const dt = new Date(input);
  if (Number.isNaN(dt.getTime())) return "Just now";
  const diffMs = Date.now() - dt.getTime();
  const sec = Math.floor(diffMs / 1000);
  const min = Math.floor(sec / 60);
  const hrs = Math.floor(min / 60);
  const days = Math.floor(hrs / 24);
  if (sec < 60) return "Just now";
  if (min < 60) return `${min} minute${min === 1 ? "" : "s"} ago`;
  if (hrs < 24) return `${hrs} hour${hrs === 1 ? "" : "s"} ago`;
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

function normalizeNotificationRow(row: Record<string, unknown>, idx: number): NotificationItem {
  const mongoId = String(row._id ?? row.id ?? row.notificationId ?? idx);
  const createdAt = String(row.createdAt ?? row.created_at ?? row.date ?? "").trim();
  const name =
    String(row.name ?? row.actorName ?? row.userName ?? row.senderName ?? "System").trim() ||
    "System";
  const role = String(row.role ?? row.userRole ?? row.actorRole ?? "User").trim() || "User";
  const title = String(row.title ?? row.notificationTitle ?? "Notification").trim() || "Notification";
  const message = String(row.message ?? row.description ?? row.body ?? "").trim() || title;

  return {
    _id: mongoId,
    id: mongoId,
    title,
    message,
    name,
    role,
    type: String(row.type ?? "").trim(),
    source: String(row.source ?? "").trim(),
    seen: normalizeSeen(row.seen ?? row.isSeen ?? row.is_seen ?? row.read),
    seenAt:
      row.seenAt != null || row.seen_at != null
        ? String(row.seenAt ?? row.seen_at)
        : null,
    createdAt: createdAt || new Date().toISOString(),
    referenceType:
      row.referenceType != null ? String(row.referenceType) : row.reference_type != null ? String(row.reference_type) : null,
    referenceId:
      row.referenceId != null ? String(row.referenceId) : row.reference_id != null ? String(row.reference_id) : null,
    actorName: row.actorName != null ? String(row.actorName) : null,
    time: formatRelativeTime(createdAt),
  };
}

/**
 * Parse global interceptor body:
 * `{ success, data: AdminNotification[], totalCount, currentPage, totalPages, unreadCount }`
 */
export function parseNotificationsListResponse(raw: unknown): NotificationsListResult {
  const o = raw as Record<string, unknown>;
  const list = Array.isArray(o?.data) ? (o.data as Record<string, unknown>[]) : [];
  const items = list.map((row, idx) => normalizeNotificationRow(row, idx));

  const totalCount = Number(o?.totalCount ?? o?.total ?? items.length) || items.length;
  const currentPage = Number(o?.currentPage ?? o?.page ?? 1) || 1;
  const totalPages = Number(o?.totalPages ?? o?.pages ?? 1) || 1;

  const rootUnread = Number(o?.unreadCount ?? o?.unread_count);
  const unreadCount = Number.isFinite(rootUnread)
    ? rootUnread
    : items.filter((item) => isUnread(item)).length;

  return {
    items,
    totalCount,
    currentPage,
    totalPages: Math.max(1, totalPages),
    unreadCount: Math.max(0, unreadCount),
  };
}

export type FetchNotificationsParams = {
  page?: number;
  limit?: number;
  range?: NotificationTimeFilter;
};

export async function fetchNotifications(
  params: FetchNotificationsParams = {},
): Promise<NotificationsListResult> {
  const { page = 1, limit = 20, range = "all" } = params;
  const { data } = await api.get(ADMIN_NOTIFICATIONS_BASE, {
    params: { range, page, limit },
  });
  return parseNotificationsListResponse(data);
}

/** Bell badge — root `unreadCount` from GET (no `seen` query param). */
export async function fetchUnreadNotificationCount(): Promise<number> {
  const result = await fetchNotifications({ page: 1, limit: 50, range: "all" });
  return result.unreadCount;
}

export async function markNotificationSeen(_id: string): Promise<void> {
  await api.patch(`${ADMIN_NOTIFICATIONS_BASE}/${encodeURIComponent(_id)}/seen`);
  dispatchNotificationsUpdated({ unreadDelta: -1 });
}

export async function markAllNotificationsSeen(): Promise<void> {
  try {
    await api.patch(`${ADMIN_NOTIFICATIONS_BASE}/seen-all`);
    dispatchNotificationsUpdated({ unreadCount: 0 });
    return;
  } catch (err) {
    const status = axios.isAxiosError(err) ? err.response?.status : undefined;
    if (status !== 404 && status !== 405) {
      throw err;
    }
  }

  let page = 1;
  const maxPages = 20;
  while (page <= maxPages) {
    const batch = await fetchNotifications({ page, limit: 50, range: "all" });
    const unread = batch.items.filter((item) => isUnread(item));
    for (const item of unread) {
      await api.patch(`${ADMIN_NOTIFICATIONS_BASE}/${encodeURIComponent(item._id)}/seen`);
    }
    if (batch.items.length === 0 || page >= batch.totalPages) break;
    page += 1;
  }

  dispatchNotificationsUpdated({ unreadCount: 0 });
}
