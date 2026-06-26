"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { toast } from "@/lib/toast";
import { PortalListPage } from "@/components/portal/portal-list-page";
import { PortalPage } from "@/components/portal/portal-page";
import { buildCountShareStats, countCreatedThisMonth, portalStatCardsToBannerStats } from "@/lib/portalStatCards";
import { Mail } from "lucide-react";
import {
  type ContactRow,
} from "@/components/contacts/ContactsTable";
import { ContactReplyDrawer } from "@/components/contacts/ContactReplyDrawer";
import type { ContactsFilters } from "@/components/filters/ContactsFiltersBar";
import {
  api,
  clearStoredTokens,
  getPublicApiBaseUrl,
  getStoredToken,
  refreshAccessToken,
  setAuthToken,
} from "@/lib/api";
import { formatApiError } from "@/lib/formatApiError";
import { ensureAdminExportHasData } from "@/lib/adminExportToast";
import { parseContactListResponse } from "@/lib/contactApi";
import { resetAdminListSearchAfterAction } from "@/lib/resetAdminListSearchAfterAction";
const ContactsCategoryTable = dynamic(
  () => import("@/components/contacts/ContactsCategoryTable").then((m) => m.ContactsCategoryTable),
  { ssr: false }
);
const ContactsFiltersBar = dynamic(
  () => import("@/components/filters/ContactsFiltersBar").then((m) => m.ContactsFiltersBar),
  { ssr: false }
);

function toUtcDayStart(d: Date) {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, 0, 0, 0));
}

function parseDateInputToUtcDay(value: string): Date | null {
  // value is yyyy-mm-dd
  if (!value) return null;
  const [y, m, d] = value.split("-").map((x) => Number(x));
  if (!y || !m || !d) return null;
  return new Date(Date.UTC(y, m - 1, d, 0, 0, 0, 0));
}

function parseCreatedAt(value: unknown): Date | null {
  const raw = String(value ?? "").trim();
  if (!raw) return null;
  const t = Date.parse(raw);
  if (!Number.isFinite(t)) return null;
  return new Date(t);
}

export default function ContactsPage() {
  const router = useRouter();
  const [rows, setRows] = useState<ContactRow[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filtersDraft, setFiltersDraft] = useState<ContactsFilters>({
    hasMessage: "",
    fromDate: "",
    toDate: "",
    sort: "newest",
  });
  const [filtersApplied, setFiltersApplied] = useState<ContactsFilters>({
    hasMessage: "",
    fromDate: "",
    toDate: "",
    sort: "newest",
  });
  const [replyTarget, setReplyTarget] = useState<ContactRow | null>(null);
  const [replyMessage, setReplyMessage] = useState("");
  const [replyError, setReplyError] = useState("");
  const [replySending, setReplySending] = useState(false);
  const [replyHistoryById, setReplyHistoryById] = useState<
    Record<string, Array<{ id: string; text: string; atLabel?: string }>>
  >({});
  const [replyHistoryLoading, setReplyHistoryLoading] = useState(false);
  const pageSize = 10;
  const [tableSort, setTableSort] = useState<{ key: "name" | "email" | "phone" | null; dir: "asc" | "desc" }>({
    key: null,
    dir: "asc",
  });

  const CONTACT_LIST_ENDPOINTS = ["/admin/contact/list"] as const;

  const fetchContacts = useCallback(
    async (opts?: { silent?: boolean; retryOn403?: boolean }) => {
      const base = getPublicApiBaseUrl();
      if (!base) {
        if (!opts?.silent) setListLoading(false);
        setRows([]);
        return;
      }
      const token = getStoredToken();
      if (!token) {
        if (!opts?.silent) setListLoading(false);
        setRows([]);
        return;
      }

      if (!opts?.silent) setListLoading(true);
      try {
        let data: unknown = null;
        let lastErr: unknown = null;
        for (const endpoint of CONTACT_LIST_ENDPOINTS) {
          try {
            const res = await api.get<unknown>(endpoint, {
              headers: { Authorization: `Bearer ${token}` },
            });
            data = res.data;
            lastErr = null;
            break;
          } catch (e) {
            lastErr = e;
          }
        }
        if (lastErr) throw lastErr;
        const parsed = parseContactListResponse(data);
        const hasAnyDate = parsed.some((r) => String(r.createdAt ?? "").trim() !== "");
        // If backend doesn't return createdAt, keep previous UX: newest at top.
        setRows(hasAnyDate ? parsed : parsed.slice().reverse());
      } catch (err) {
        if (axios.isAxiosError(err) && err.response?.status === 401) {
          clearStoredTokens();
          setAuthToken(null);
          router.push("/login");
          return;
        }
        if (axios.isAxiosError(err) && err.response?.status === 403) {
          if (opts?.retryOn403 !== false) {
            const refreshed = await refreshAccessToken();
            if (refreshed) {
              try {
                const tokenAfterRefresh = getStoredToken();
                if (tokenAfterRefresh) {
                  let retryData: unknown = null;
                  let retryErr: unknown = null;
                  for (const endpoint of CONTACT_LIST_ENDPOINTS) {
                    try {
                      const retry = await api.get<unknown>(endpoint, {
                        headers: { Authorization: `Bearer ${tokenAfterRefresh}` },
                      });
                      retryData = retry.data;
                      retryErr = null;
                      break;
                    } catch (e) {
                      retryErr = e;
                    }
                  }
                  if (retryErr) throw retryErr;
                  const parsedRetry = parseContactListResponse(retryData);
                  const hasAnyDateRetry = parsedRetry.some(
                    (r) => String(r.createdAt ?? "").trim() !== ""
                  );
                  setRows(hasAnyDateRetry ? parsedRetry : parsedRetry.slice().reverse());
                  return;
                }
              } catch {
                // fall through to forbidden handling below
              }
            }
          }
          const apiMsg = axios.isAxiosError(err) ? formatApiError(err) : "";
          toast.error(apiMsg || "You don't have permission to access Contacts.");
          router.replace("/dashboard");
          return;
        }
        if (axios.isAxiosError(err)) {
          toast.error(formatApiError(err));
        }
        setRows([]);
      } finally {
        if (!opts?.silent) setListLoading(false);
      }
    },
    [router]
  );

  useEffect(() => {
    fetchContacts();
  }, [fetchContacts]);

  const fetchContactReplies = useCallback(
    async (contactId: string) => {
      const token = getStoredToken();
      if (!token) {
        setReplyHistoryLoading(false);
        return;
      }
      setReplyHistoryLoading(true);
      try {
        const { data } = await api.get<unknown>(
          `/admin/contact/${encodeURIComponent(contactId)}/replies`,
          { headers: { Authorization: `Bearer ${token}` } }
        );

        const root: any = data as any;
        const items: any[] =
          // Common API shapes
          (Array.isArray(root?.data) ? root.data : null) ??
          (Array.isArray(root?.conversations) ? root.conversations : null) ??
          (Array.isArray(root?.replies) ? root.replies : null) ??
          (Array.isArray(root?.result) ? root.result : null) ??
          (Array.isArray(root?.items) ? root.items : null) ??
          // Nested common shapes
          (Array.isArray(root?.data?.conversations) ? root.data.conversations : null) ??
          (Array.isArray(root?.data?.replies) ? root.data.replies : null) ??
          (Array.isArray(root?.data?.items) ? root.data.items : null) ??
          // Direct array fallback
          (Array.isArray(root) ? root : []);

        const mapped = items
          .map((it, idx) => {
            const text = String(
              it?.adminReply ??
                it?.replyMessage ??
                it?.reply ??
                it?.message ??
                it?.text ??
                it?.content ??
                it?.body ??
                ""
            ).trim();
            if (!text) return null;
            const at =
              it?.repliedAt ||
              it?.createdAt ||
              it?.created_at ||
              it?.updatedAt ||
              it?.updated_at
                ? new Date(
                    String(
                      it.repliedAt ??
                        it.createdAt ??
                        it.created_at ??
                        it.updatedAt ??
                        it.updated_at
                    )
                  ).toLocaleString()
                : undefined;
            return { id: String(it?.id ?? it?._id ?? `r-${idx}`), text, atLabel: at };
          })
          .filter(Boolean) as Array<{ id: string; text: string; atLabel?: string }>;

        setReplyHistoryById((prev) => ({ ...prev, [contactId]: mapped }));
      } catch (err) {
        if (axios.isAxiosError(err) && err.response?.status === 401) {
          clearStoredTokens();
          setAuthToken(null);
          toast.error("Session expired. Please login again.");
          router.push("/login");
          return;
        }
        if (axios.isAxiosError(err) && err.response?.status === 403) {
          toast.error("You don't have permission to view contact replies.");
          setReplyTarget(null);
          router.replace("/dashboard");
          return;
        }
        setReplyHistoryById((prev) => ({ ...prev, [contactId]: [] }));
      } finally {
        setReplyHistoryLoading(false);
      }
    },
    [router]
  );

  useEffect(() => {
    if (!replyTarget) return;
    const id = String(replyTarget.id ?? "").trim();
    if (!id) return;
    fetchContactReplies(id);
  }, [replyTarget?.id, fetchContactReplies]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const from = parseDateInputToUtcDay(filtersApplied.fromDate);
    const to = parseDateInputToUtcDay(filtersApplied.toDate);
    const toExclusive = to ? new Date(to.getTime() + 24 * 60 * 60 * 1000) : null;

    return rows.filter((r) => {
      if (filtersApplied.hasMessage === "yes" && !String(r.message ?? "").trim()) return false;
      if (filtersApplied.hasMessage === "no" && String(r.message ?? "").trim()) return false;

      if (from || toExclusive) {
        const created = parseCreatedAt(r.createdAt);
        // If we can't parse a date, we can't reliably filter; exclude from date-filtered views.
        if (!created) return false;
        const day = toUtcDayStart(created);
        if (from && day.getTime() < from.getTime()) return false;
        if (toExclusive && day.getTime() >= toExclusive.getTime()) return false;
      }

      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        String(r.subject ?? "").toLowerCase().includes(q) ||
        r.phone.replace(/\s/g, "").toLowerCase().includes(q.replace(/\s/g, "")) ||
        r.message.toLowerCase().includes(q)
      );
    });
  }, [
    rows,
    search,
    filtersApplied.hasMessage,
    filtersApplied.fromDate,
    filtersApplied.toDate,
  ]);

  const sortedRows = useMemo(() => {
    const data = filteredRows.map((r, i) => ({ ...r, _index: i }));
    const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

    const getCreated = (r: (typeof data)[0]) => parseCreatedAt(r.createdAt)?.getTime() ?? 0;

    return data
      .sort((a, b) => {
        // Table header sort overrides dropdown sort.
        if (tableSort.key) {
          const cmp =
            tableSort.key === "name"
              ? collator.compare(a.name, b.name)
              : tableSort.key === "email"
                ? collator.compare(a.email, b.email)
                : collator.compare(a.phone, b.phone);
          return tableSort.dir === "asc" ? cmp : -cmp;
        }

        switch (filtersApplied.sort) {
          case "oldest":
            return getCreated(a) - getCreated(b) || a._index - b._index;
          case "name_asc":
            return collator.compare(a.name, b.name) || a._index - b._index;
          case "name_desc":
            return collator.compare(b.name, a.name) || a._index - b._index;
          case "email_asc":
            return collator.compare(a.email, b.email) || a._index - b._index;
          case "email_desc":
            return collator.compare(b.email, a.email) || a._index - b._index;
          case "phone_asc":
            return collator.compare(a.phone, b.phone) || a._index - b._index;
          case "phone_desc":
            return collator.compare(b.phone, a.phone) || a._index - b._index;
          case "newest":
          default:
            return getCreated(b) - getCreated(a) || a._index - b._index;
        }
      })
      .map(({ _index: _, ...r }) => r);
  }, [filteredRows, filtersApplied.sort, tableSort.dir, tableSort.key]);

  const totalItems = sortedRows.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const startIndex = (currentPage - 1) * pageSize;
  const paginated = useMemo(
    () => sortedRows.slice(startIndex, startIndex + pageSize),
    [sortedRows, startIndex, pageSize]
  );

  const handleSendReply = async () => {
    if (!replyTarget || replySending) return;
    const currentTarget = replyTarget;

    const base = getPublicApiBaseUrl();
    if (!base) {
      toast.error(
        "API URL is not configured. Set NEXT_PUBLIC_API_BASE_URL (or NEXT_PUBLIC_API_URL) and restart the dev server."
      );
      return;
    }
    const token = getStoredToken();
    if (!token) {
      clearStoredTokens();
      setAuthToken(null);
      toast.error("Please login again.");
      router.push("/login");
      return;
    }

    const to = String(currentTarget.email ?? "").trim();
    const body = replyMessage.trim();
    if (!to) {
      toast.error("Recipient email is missing.");
      return;
    }
    if (!body) {
      setReplyError("Reply message is required");
      return;
    }
    setReplyError("");

    setReplySending(true);
    // Close drawer immediately after clicking Send; keep request running.
    setReplyTarget(null);
    setReplyMessage("");
    try {
      const contactId = String(currentTarget.id ?? "").trim();
      if (!contactId) {
        toast.error("Contact id is missing.");
        return;
      }

      const formattedReply = body;

      await api.post(
        `/admin/contact/${encodeURIComponent(contactId)}/reply`,
        {
          replyMessage: formattedReply,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      // Keep it visible even if backend replies API is eventually consistent.
      setReplyHistoryById((prev) => {
        const existing = prev[contactId] ?? [];
        return {
          ...prev,
          [contactId]: [
            ...existing,
            { id: `local-${Date.now()}`, text: formattedReply, atLabel: "Now" },
          ],
        };
      });

      // Refresh drawer history (GET) after sending
      await fetchContactReplies(contactId);

      await resetAdminListSearchAfterAction(
        { search, setSearch, setPage },
        () => fetchContacts({ silent: true })
      );
      toast.success("Reply sent successfully");
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        clearStoredTokens();
        setAuthToken(null);
        toast.error("Session expired. Please login again.");
        router.push("/login");
        return;
      }
      if (axios.isAxiosError(err) && err.response?.status === 403) {
        toast.error("You don't have permission to send replies.");
        setReplyTarget(null);
        router.replace("/dashboard");
        return;
      }
      if (axios.isAxiosError(err)) toast.error(formatApiError(err));
      else toast.error("Could not send reply. Please try again.");
    } finally {
      setReplySending(false);
    }
  };

  const handleExport = async () => {
    if (!ensureAdminExportHasData(filteredRows.length)) return;

    const exportRows = filteredRows.map((r, idx) => ({
      "S.No": idx + 1,
      Name: r.name,
      Email: r.email,
      "Phone No": r.phone,
      Subject: r.subject ?? "",
      Message: r.message,
    }));
    const XLSX = await import("xlsx");
    const ws = XLSX.utils.json_to_sheet(exportRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Contacts");
    const safeDate = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(wb, `contacts-${safeDate}.xlsx`);
  };

  const stats = useMemo(() => {
    const thisMonth = countCreatedThisMonth(rows.map((r) => r.createdAt));
    return buildCountShareStats({
      totalLabel: "Total Inquiries",
      totalIcon: Mail,
      total: rows.length,
      segments: [
        {
          label: "This Month",
          value: thisMonth,
          icon: Mail,
          iconWrapperClassName: "bg-blue-50 dark:bg-blue-950/40",
          iconClassName: "text-blue-600 dark:text-blue-400",
          chartColor: "#2563EB",
          trendPositive: true,
        },
      ],
    });
  }, [rows]);

  const activeFilterCount =
    (filtersApplied.hasMessage ? 1 : 0) +
    (filtersApplied.fromDate ? 1 : 0) +
    (filtersApplied.toDate ? 1 : 0) +
    (filtersApplied.sort !== "newest" ? 1 : 0);

  return (
    <>
      <PortalPage>
        <PortalListPage
          bannerStats={portalStatCardsToBannerStats(stats)}
        breadcrumbLabel="Contacts"
        title="Contacts"
        subtitle="View and manage contact inquiries"
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search by name, email, phone, message"
        onExport={() => void handleExport()}
        showFilters
        filtersOpen={filtersOpen}
        onFiltersClick={() => setFiltersOpen((v) => !v)}
        filtersActive={activeFilterCount > 0}
        activeFilterCount={activeFilterCount}
        filterPanel={
          <ContactsFiltersBar
            open={filtersOpen}
            onOpenChange={(open) => {
              setFiltersOpen(open);
              if (open) setFiltersDraft(filtersApplied);
            }}
            showButton={false}
            showPanel
            value={filtersDraft}
            onChange={(next) => {
              setFiltersDraft(next);
            }}
            onSearch={() => {
              setFiltersApplied(filtersDraft);
              setTableSort({ key: null, dir: "asc" });
              setPage(1);
              setFiltersOpen(false);
            }}
            onReset={() => {
              setFiltersDraft({
                hasMessage: "",
                fromDate: "",
                toDate: "",
                sort: "newest",
              });
              setFiltersApplied({
                hasMessage: "",
                fromDate: "",
                toDate: "",
                sort: "newest",
              });
              setTableSort({ key: null, dir: "asc" });
              setPage(1);
              setFiltersOpen(false);
            }}
          />
        }
        showAdd={false}
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setPage}
        totalItems={totalItems}
        startIndex={startIndex}
        pageItemCount={paginated.length}
        paginationDisabled={listLoading}
      >
        {listLoading ? (
          <p className="px-4 py-12 text-center text-sm text-[#8E8E93] dark:text-gray-400">
            Loading contacts…
          </p>
        ) : (
          <ContactsCategoryTable
            rows={paginated}
            startIndex={startIndex}
            onReply={(row) => {
              setReplyTarget(row);
              setReplyMessage("");
              setReplyError("");
              setReplyHistoryLoading(true);
              const id = String(row.id ?? "").trim();
              if (id) void fetchContactReplies(id);
            }}
            sortKey={tableSort.key}
            sortDir={tableSort.dir}
            onSortChange={(next) => {
              setTableSort(next);
              setPage(1);
            }}
          />
        )}
      </PortalListPage>
      </PortalPage>

      <ContactReplyDrawer
        open={!!replyTarget}
        target={
          replyTarget
            ? {
                id: replyTarget.id,
                name: replyTarget.name,
                email: replyTarget.email,
                message: replyTarget.message,
              }
            : null
        }
        history={
          replyTarget
            ? replyHistoryById[String(replyTarget.id ?? "").trim()] ?? []
            : []
        }
        historyLoading={replyHistoryLoading}
        replyMessage={replyMessage}
        replyError={replyError}
        onChangeReplyMessage={(next) => {
          setReplyMessage(next);
          if (next.trim()) setReplyError("");
        }}
        onClose={() => {
          if (!replySending) {
            setReplyTarget(null);
            setReplyMessage("");
            setReplyError("");
          }
        }}
        onSend={handleSendReply}
        sending={replySending}
      />
    </>
  );
}
