"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell } from "lucide-react";
import { FiBell } from "react-icons/fi";
import axios from "axios";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/cn";
import { formatApiError } from "@/lib/formatApiError";
import {
  dispatchNotificationsUpdated,
  fetchNotifications,
  fetchUnreadNotificationCount,
  isUnread,
  markNotificationSeen,
  NOTIFICATIONS_UPDATED_EVENT,
  notificationDetailPath,
  type NotificationItem,
  type NotificationsUpdatedDetail,
} from "@/lib/notifications";

const PREVIEW_LIMIT = 8;
const POLL_MS = 60_000;
const SYNC_DEBOUNCE_MS = 1_500;

function formatBadgeCount(count: number): string {
  if (count > 99) return "99+";
  return String(count);
}

export function NotificationsDropdown({
  variant = "default",
}: {
  variant?: "default" | "hub" | "vendor";
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refreshUnreadCount = useCallback(async () => {
    try {
      const count = await fetchUnreadNotificationCount();
      setUnreadCount(count);
    } catch {
      setUnreadCount(0);
    }
  }, []);

  const scheduleUnreadSync = useCallback(() => {
    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(() => {
      syncTimerRef.current = null;
      void refreshUnreadCount();
    }, SYNC_DEBOUNCE_MS);
  }, [refreshUnreadCount]);

  useEffect(() => {
    void refreshUnreadCount();
    const interval = window.setInterval(() => void refreshUnreadCount(), POLL_MS);
    const onUpdated = (event: Event) => {
      const detail = (event as CustomEvent<NotificationsUpdatedDetail>).detail;
      if (typeof detail?.unreadCount === "number") {
        setUnreadCount(Math.max(0, detail.unreadCount));
      } else if (typeof detail?.unreadDelta === "number") {
        setUnreadCount((current) => Math.max(0, current + detail.unreadDelta!));
      }
      scheduleUnreadSync();
    };
    window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, onUpdated);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, onUpdated);
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    };
  }, [refreshUnreadCount, scheduleUnreadSync]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    (async () => {
      setLoadingPreview(true);
      try {
        const result = await fetchNotifications({ page: 1, limit: PREVIEW_LIMIT, range: "all" });
        if (cancelled) return;
        setItems(result.items);
        setUnreadCount(result.unreadCount);
      } catch (err) {
        if (cancelled) return;
        setItems([]);
        if (axios.isAxiosError(err)) toast.error(formatApiError(err));
        else toast.error("Failed to load notifications.");
      } finally {
        if (!cancelled) setLoadingPreview(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open]);

  const handleNotificationClick = async (item: NotificationItem) => {
    setOpen(false);
    if (isUnread(item)) {
      setItems((prev) =>
        prev.map((row) => (row._id === item._id ? { ...row, seen: 1 as const } : row)),
      );
      try {
        await markNotificationSeen(item._id);
      } catch (err) {
        dispatchNotificationsUpdated({ unreadDelta: 1 });
        setItems((prev) =>
          prev.map((row) => (row._id === item._id ? { ...row, seen: 0 as const } : row)),
        );
        if (axios.isAxiosError(err)) toast.error(formatApiError(err));
        else toast.error("Failed to mark notification as read.");
      }
    }
    router.push(notificationDetailPath(item._id));
  };

  const badgeLabel =
    unreadCount > 0
      ? `Notifications (${formatBadgeCount(unreadCount)} unread)`
      : "Notifications";

  return (
    <div className="relative shrink-0" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={cn(
          variant === "vendor"
            ? "relative grid h-9 w-9 place-items-center rounded-md border border-border-subtle text-muted-foreground transition-colors hover:bg-active-muted hover:text-active"
            : variant === "hub"
            ? "relative inline-flex h-9 w-9 items-center justify-center rounded-md text-[#8E8E93] transition-colors hover:bg-black/[0.04] hover:text-[#1C1C1E] dark:hover:bg-gray-800 dark:hover:text-gray-100"
            : "relative inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg p-2 text-gray-600 transition-colors hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#28a745] dark:text-gray-400 dark:hover:bg-gray-800 sm:min-h-10 sm:min-w-10",
        )}
        aria-label={badgeLabel}
        aria-expanded={open}
      >
        {variant === "hub" || variant === "vendor" ? (
          <Bell className="h-4 w-4 shrink-0" strokeWidth={variant === "vendor" ? 1.75 : undefined} aria-hidden />
        ) : (
          <FiBell className="h-5 w-5 shrink-0 sm:h-[22px] sm:w-[22px]" aria-hidden />
        )}
        {unreadCount > 0 ? (
          <span
            className={cn(
              "absolute flex items-center justify-center rounded-full font-bold leading-none text-white",
              variant === "vendor"
                ? "right-0.5 top-0.5 h-4 min-w-4 bg-destructive px-1 text-[10px]"
                : variant === "hub"
                ? "right-1 top-1 h-4 w-4 bg-[#FF3B30] text-[10px]"
                : cn(
                    "bg-red-500 font-semibold shadow-sm ring-2 ring-white dark:ring-gray-900",
                    "right-0 top-0 min-h-[16px] min-w-[16px] px-1 text-[9px]",
                    "sm:right-0.5 sm:top-0.5 sm:min-h-[18px] sm:min-w-[18px] sm:px-1.5 sm:text-[10px]",
                  ),
            )}
            aria-hidden
          >
            {formatBadgeCount(unreadCount)}
          </span>
        ) : null}
      </button>

      {open && (
        <div
          className={cn(
            "absolute right-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-900",
            "w-[min(100vw-1.5rem,380px)] max-sm:left-auto max-sm:right-0",
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#28a745] px-3 py-2.5 dark:bg-[#218838] sm:px-4 sm:py-3">
            <h3 className="text-sm font-semibold text-white sm:text-base">Notifications</h3>
            {unreadCount > 0 ? (
              <Link
                href="/dashboard/notifications"
                onClick={() => setOpen(false)}
                className="shrink-0 rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-medium text-white transition-colors hover:bg-white/30 sm:px-3 sm:py-1 sm:text-xs"
              >
                {formatBadgeCount(unreadCount)} NEW
              </Link>
            ) : null}
          </div>

          <div className="max-h-[min(320px,50vh)] overflow-y-auto overscroll-contain">
            {loadingPreview ? (
              <p className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">Loading...</p>
            ) : items.length === 0 ? (
              <p className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">No notifications</p>
            ) : (
              items.map((item) => (
                <button
                  key={item._id}
                  type="button"
                  onClick={() => void handleNotificationClick(item)}
                  className={cn(
                    "block w-full border-b border-gray-100 px-3 py-2.5 text-left transition-colors last:border-b-0 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800/50 sm:px-4 sm:py-3",
                    isUnread(item) && "bg-emerald-50/50 dark:bg-emerald-950/20",
                  )}
                >
                  <p
                    className={cn(
                      "text-sm text-[#2d5a45] dark:text-emerald-400 sm:text-base",
                      isUnread(item) ? "font-bold" : "font-semibold",
                    )}
                  >
                    {item.title} by {item.name} ({item.role})
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-xs text-gray-600 dark:text-gray-400 sm:text-sm">
                    {item.message}
                  </p>
                  <p className="mt-1 text-[10px] text-gray-500 sm:text-xs">{item.time}</p>
                </button>
              ))
            )}
          </div>

          <div className="border-t border-gray-200 bg-gray-50 p-2.5 dark:border-gray-700 dark:bg-gray-800/50 sm:p-3">
            <Link
              href="/dashboard/notifications"
              onClick={() => setOpen(false)}
              className="flex w-full items-center justify-center rounded-md bg-[#28a745] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-[#218838] sm:px-4 sm:py-2.5 sm:text-sm"
            >
              Read all notifications
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
