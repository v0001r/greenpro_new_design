"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import axios from "axios";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { toast } from "@/lib/toast";
import { PortalListPage } from "@/components/portal/portal-list-page";
import { PortalPage } from "@/components/portal/portal-page";
import type { SubscribersFilters } from "@/components/subscribers/SubscribersFiltersBar";
import { EMPTY_SUBSCRIBERS_FILTERS } from "@/components/subscribers/SubscribersFiltersBar";
import type { SubscriberRow, SubscribersSortDir, SubscribersSortKey } from "@/components/subscribers/SubscribersTable";
import {
  buildCountShareStats,
  countCreatedThisMonth,
  portalStatCardsToBannerStats,
} from "@/lib/portalStatCards";
import { Users } from "lucide-react";
import {
  clearStoredTokens,
  getPublicApiBaseUrl,
  getStoredToken,
  setAuthToken,
} from "@/lib/api";
import { formatApiError } from "@/lib/formatApiError";
import { ensureAdminExportHasData } from "@/lib/adminExportToast";
import { fetchNewsletterSubscribers } from "@/lib/newsletterApi";

const SubscribersFiltersBar = dynamic(
  () => import("@/components/subscribers/SubscribersFiltersBar").then((m) => m.default),
  { ssr: false }
);
const SubscribersCategoryTable = dynamic(
  () =>
    import("@/components/subscribers/SubscribersCategoryTable").then((m) => m.SubscribersCategoryTable),
  { ssr: false }
);

function formatIsoDate(dateStr: string) {
  if (!dateStr) return "—";
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toISOString().slice(0, 10);
}

function formatDmy(dateStr: string) {
  const iso = formatIsoDate(dateStr);
  if (!iso || iso === "—") return iso;
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return iso;
  return `${m[3]}-${m[2]}-${m[1]}`;
}

export default function SubscribersPage() {
  const router = useRouter();
  const [rows, setRows] = useState<SubscriberRow[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [searchDraft, setSearchDraft] = useState("");
  const [searchApplied, setSearchApplied] = useState("");
  const [filtersApplied, setFiltersApplied] = useState<SubscribersFilters>(EMPTY_SUBSCRIBERS_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [sortKey, setSortKey] = useState<SubscribersSortKey>("createdDate");
  const [sortDir, setSortDir] = useState<SubscribersSortDir>("desc");
  const pageSize = 10;

  const fetchSubscribers = useCallback(
    async (opts?: { silent?: boolean }) => {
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
        const list = await fetchNewsletterSubscribers();
        setRows(list);
      } catch (err) {
        if (axios.isAxiosError(err) && err.response?.status === 401) {
          clearStoredTokens();
          setAuthToken(null);
          router.push("/login");
          return;
        }
        if (axios.isAxiosError(err)) toast.error(formatApiError(err));
        setRows([]);
      } finally {
        if (!opts?.silent) setListLoading(false);
      }
    },
    [router]
  );

  useEffect(() => {
    fetchSubscribers();
  }, [fetchSubscribers]);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearchApplied(searchDraft);
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchDraft]);

  const subscriberForOptions = useMemo(() => {
    const unique = Array.from(
      new Set(rows.map((r) => r.subscribeFor.trim()).filter(Boolean))
    );
    return unique.sort().map((v) => ({ value: v, label: v }));
  }, [rows]);

  const activeFilterCount = useMemo(
    () => (filtersApplied.createdOn ? 1 : 0) + (filtersApplied.subscriberFor ? 1 : 0),
    [filtersApplied]
  );

  const filteredRows = useMemo(() => {
    const q = searchApplied.trim().toLowerCase();
    return rows.filter((r) => {
      const matchesSearch = !q
        ? true
        : r.email.toLowerCase().includes(q) ||
          r.subscribeFor.toLowerCase().includes(q) ||
          formatIsoDate(r.createdDate).includes(q) ||
          r.status.toLowerCase().includes(q);

      const matchesCreatedOn =
        !filtersApplied.createdOn || formatIsoDate(r.createdDate) === filtersApplied.createdOn;
      const matchesSubscriberFor =
        !filtersApplied.subscriberFor || r.subscribeFor === filtersApplied.subscriberFor;

      return matchesSearch && matchesCreatedOn && matchesSubscriberFor;
    });
  }, [rows, searchApplied, filtersApplied]);

  useEffect(() => {
    setPage(1);
  }, [filtersApplied, searchApplied]);

  const sortedRows = useMemo(() => {
    const data = filteredRows.map((r, i) => ({ ...r, _index: i }));
    if (!sortKey) return data.map(({ _index: _, ...r }) => r);

    return data
      .sort((a, b) => {
        const getVal = (s: (typeof data)[0]) =>
          sortKey === "index"
            ? s._index
            : sortKey === "email"
              ? s.email
              : sortKey === "subscribeFor"
                ? s.subscribeFor
                : sortKey === "createdDate"
                  ? formatIsoDate(s.createdDate)
                  : s.status === "active"
                    ? 1
                    : 0;

        const aVal = getVal(a);
        const bVal = getVal(b);

        const cmp =
          typeof aVal === "number"
            ? (aVal as number) - (bVal as number)
            : String(aVal).localeCompare(String(bVal), undefined, { numeric: true });

        return sortDir === "asc" ? cmp : -cmp;
      })
      .map(({ _index: _, ...r }) => r);
  }, [filteredRows, sortKey, sortDir]);

  const handleSortChange = (next: { key: SubscribersSortKey; dir: SubscribersSortDir }) => {
    setSortKey(next.key);
    setSortDir(next.dir);
  };

  const totalItems = sortedRows.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const startIndex = (currentPage - 1) * pageSize;
  const paginated = useMemo(
    () => sortedRows.slice(startIndex, startIndex + pageSize),
    [sortedRows, startIndex, pageSize]
  );

  const handleExport = async () => {
    if (!ensureAdminExportHasData(filteredRows.length)) return;

    const exportRows = filteredRows.map((r, idx) => ({
      "S.No": idx + 1,
      Email: r.email,
      "Subscribed For": r.subscribeFor,
    }));
    const XLSX = await import("xlsx");
    const ws = XLSX.utils.json_to_sheet(exportRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Subscribers");
    const safeDate = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(wb, `subscribers-${safeDate}.xlsx`);
  };

  const stats = useMemo(() => {
    const thisMonth = countCreatedThisMonth(rows.map((r) => r.createdDate));
    return buildCountShareStats({
      totalLabel: "Total Subscribers",
      totalIcon: Users,
      total: rows.length,
      segments: [
        {
          label: "This Month Subscribers",
          value: thisMonth,
          icon: Users,
          iconWrapperClassName: "bg-blue-50 dark:bg-blue-950/40",
          iconClassName: "text-blue-600 dark:text-blue-400",
          chartColor: "#2563EB",
          trendPositive: true,
        },
      ],
    });
  }, [rows]);

  return (
    <PortalPage>
      <PortalListPage
      bannerStats={portalStatCardsToBannerStats(stats)}
      breadcrumbLabel="Subscribers"
      title="Subscribers"
      subtitle="Newsletter and subscription management"
      search={searchDraft}
      onSearchChange={setSearchDraft}
      searchPlaceholder="Search by email, subscribed for, date"
      onExport={() => void handleExport()}
      showAdd={false}
      showFilters
      filtersOpen={filtersOpen}
      onFiltersClick={() => setFiltersOpen((v) => !v)}
      filtersActive={activeFilterCount > 0}
      activeFilterCount={activeFilterCount}
      filterPanel={
        <SubscribersFiltersBar
          title="Filter subscribers"
          variant="portal"
          activeFilterCount={activeFilterCount}
          appliedFilters={filtersApplied}
          onApply={(next) => {
            setFiltersApplied(next);
            setPage(1);
          }}
          onReset={() => {
            setFiltersApplied(EMPTY_SUBSCRIBERS_FILTERS);
            setPage(1);
          }}
          subscriberForOptions={subscriberForOptions}
          open={filtersOpen}
          onOpenChange={setFiltersOpen}
          showButton={false}
        />
      }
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
          Loading subscribers…
        </p>
      ) : (
        <SubscribersCategoryTable
          subscribers={paginated}
          startIndex={startIndex}
          sortKey={sortKey as "email" | "subscribeFor" | "createdDate" | null}
          sortDir={sortDir}
          onSortChange={(next) =>
            handleSortChange({ key: next.key as SubscribersSortKey, dir: next.dir })
          }
        />
      )}
    </PortalListPage>
    </PortalPage>
  );
}
