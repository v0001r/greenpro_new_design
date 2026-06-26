"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FiHome } from "react-icons/fi";
import { PortalPagination } from "@/components/portal/portal-pagination";
import axios from "axios";
import { toast } from "@/lib/toast";
import { NotificationRow } from "@/components/ui/NotificationRow";
import { SelectFilter } from "@/components/ui/filters/SelectFilter";
import { formatApiError } from "@/lib/formatApiError";
import {
  fetchNotifications,
  isRead,
  isUnread,
  markAllNotificationsSeen,
  markNotificationSeen,
  type NotificationItem,
  type NotificationTimeFilter,
} from "@/lib/notifications";

const TIME_FILTER_OPTIONS: { value: NotificationTimeFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "today", label: "Today" },
  { value: "week", label: "This Week" },
  { value: "30d", label: "In 30 Days" },
  { value: "90d", label: "In 90 Days" },
];

export default function NotificationsPage() {
  const searchParams = useSearchParams();
  const highlightId = searchParams.get("id")?.trim() || null;

  const [timeFilter, setTimeFilter] = useState<NotificationTimeFilter>("all");
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [markingId, setMarkingId] = useState<string | null>(null);

  const rowRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const markedAllOnVisitRef = useRef(false);

  useEffect(() => {
    setPage(1);
  }, [timeFilter]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        if (!markedAllOnVisitRef.current) {
          markedAllOnVisitRef.current = true;
          await markAllNotificationsSeen();
        }
        if (cancelled) return;
        const parsed = await fetchNotifications({ range: timeFilter, page, limit });
        if (cancelled) return;
        setItems(parsed.items);
        setTotalCount(parsed.totalCount);
        setTotalPages(parsed.totalPages);
      } catch (err) {
        if (cancelled) return;
        setItems([]);
        setTotalCount(0);
        setTotalPages(1);
        if (axios.isAxiosError(err)) toast.error(formatApiError(err));
        else toast.error("Failed to load notifications.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [timeFilter, page, limit]);

  const handleMarkSeen = useCallback(
    async (_id: string) => {
      const item = items.find((row) => row._id === _id);
      if (!item || isRead(item)) return;

      setMarkingId(_id);
      setItems((prev) =>
        prev.map((row) => (row._id === _id ? { ...row, seen: 1 as const } : row)),
      );

      try {
        await markNotificationSeen(_id);
      } catch (err) {
        setItems((prev) =>
          prev.map((row) => (row._id === _id ? { ...row, seen: 0 as const } : row)),
        );
        if (axios.isAxiosError(err)) toast.error(formatApiError(err));
        else toast.error("Failed to mark notification as read.");
      } finally {
        setMarkingId(null);
      }
    },
    [items],
  );

  useEffect(() => {
    if (!highlightId || loading || items.length === 0) return;
    const el = rowRefs.current[highlightId];
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [highlightId, items, loading]);

  const showingFrom = useMemo(
    () => (totalCount ? (page - 1) * limit + 1 : 0),
    [page, limit, totalCount],
  );
  const showingTo = useMemo(
    () => (totalCount ? Math.min(page * limit, totalCount) : 0),
    [page, limit, totalCount],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
        <h1 className="text-xl font-semibold text-[#2d5a45] dark:text-emerald-700">
          Notifications
        </h1>
        <span className="hidden text-gray-400 sm:inline">|</span>
        <nav className="flex items-center gap-1.5 text-sm text-gray-500" aria-label="Breadcrumb">
          <Link
            href="/dashboard"
            className="text-gray-500 transition-colors hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
          >
            <FiHome size={16} />
          </Link>
          <span className="text-gray-400">&gt;</span>
          <Link
            href="/dashboard/notifications"
            className="text-gray-500 transition-colors hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
          >
            Notifications
          </Link>
        </nav>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white px-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <div className="flex flex-wrap items-center gap-3 border-b border-gray-200 py-3 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
            All Notifications
          </h2>
          <SelectFilter
            label="Filter"
            value={timeFilter}
            onChange={(v) => setTimeFilter(v as NotificationTimeFilter)}
            options={TIME_FILTER_OPTIONS}
            searchable={false}
            valueFont="normal"
            hideLabel
            dropdownWidthClassName="min-w-[180px]"
          />
        </div>
        <div role="list">
          {loading ? (
            <p className="py-6 text-sm text-gray-500 dark:text-gray-400">Loading notifications...</p>
          ) : items.length === 0 ? (
            <p className="py-6 text-sm text-gray-500 dark:text-gray-400">No notifications found.</p>
          ) : (
            items.map((item) => (
              <div
                key={item._id}
                ref={(node) => {
                  rowRefs.current[item._id] = node;
                }}
              >
                <NotificationRow
                  name={item.name}
                  role={item.role}
                  title={item.title}
                  message={item.message}
                  time={item.time}
                  seen={item.seen}
                  onClick={
                    markingId === item._id || isRead(item)
                      ? undefined
                      : () => void handleMarkSeen(item._id)
                  }
                />
              </div>
            ))
          )}
        </div>
      </div>

      <div className="flex flex-col gap-3 pt-1.5 text-sm text-gray-500 dark:text-gray-400 sm:flex-row sm:items-center sm:justify-between">
        <p>
          Showing {showingFrom} to {showingTo} of {totalCount} notifications
        </p>
        <PortalPagination
          currentPage={page}
          totalPages={totalPages}
          onPageChange={setPage}
          disabled={loading}
        />
      </div>
    </div>
  );
}
