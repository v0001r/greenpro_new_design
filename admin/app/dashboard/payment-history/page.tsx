"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import { toast } from "@/lib/toast";
import { FiRefreshCw } from "react-icons/fi";
import { CheckCircle2, Clock, CreditCard } from "lucide-react";
import { PortalListPage } from "@/components/portal/portal-list-page";
import { PortalPage } from "@/components/portal/portal-page";
import { buildCountShareStats, portalStatCardsToBannerStats } from "@/lib/portalStatCards";

const PAGE_SIZE = 10;
import type { PaymentSortKey, PaymentSortDir } from "@/components/payment/PaymentHistoryTable";
import { AdminPaymentsTable } from "@/components/payment/AdminPaymentsTable";
import PaymentHistoryFiltersBar, {
  EMPTY_PAYMENT_HISTORY_FILTERS,
  type PaymentHistoryFilters,
} from "@/components/filters/PaymentHistoryFiltersBar";
import {
  clearStoredTokens,
  getPublicApiBaseUrl,
  getStoredToken,
  setAuthToken,
} from "@/lib/api";
import { formatApiError } from "@/lib/formatApiError";
import { ensureAdminExportHasData } from "@/lib/adminExportToast";
import {
  buildAdminPaymentsSort,
  fetchAdminPaymentsList,
  fetchAllAdminPaymentsForExport,
  paymentForTypeLabel,
  paymentHistoryFilterToApi,
  ADMIN_PAYMENT_HISTORY_STATUS_FILTER_OPTIONS,
  type PaymentRow,
} from "@/lib/paymentApi";
import { listManufacturers } from "@/lib/manufacturerApi";

export default function PaymentHistoryPage() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    totalCount: 0,
    totalPages: 1,
  });
  const [sortKey, setSortKey] = useState<PaymentSortKey>("createdOn");
  const [sortDir, setSortDir] = useState<PaymentSortDir>("desc");
  const [page, setPage] = useState(1);

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [appliedFilters, setAppliedFilters] = useState<PaymentHistoryFilters>(
    EMPTY_PAYMENT_HISTORY_FILTERS
  );
  const [manufacturerOptions, setManufacturerOptions] = useState<
    { value: string; label: string }[]
  >([]);
  const [paymentStats, setPaymentStats] = useState({
    total: 0,
    paid: 0,
    pending: 0,
  });
  const [exportBusy, setExportBusy] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setSearchTerm(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await listManufacturers({
          page: 1,
          limit: 200,
          scope: "verified",
          sortBy: "manufacturerName",
          order: "asc",
        });
        if (cancelled) return;
        setManufacturerOptions(
          res.data
            .map((m) => ({
              value: m._id,
              label: m.manufacturerName?.trim() || m.vendor_name?.trim() || m._id,
            }))
            .filter((o) => o.value)
        );
      } catch {
        if (!cancelled) setManufacturerOptions([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const apiStatus = useMemo(() => {
    if (appliedFilters.status.length !== 1) return undefined;
    return paymentHistoryFilterToApi(appliedFilters.status[0]);
  }, [appliedFilters.status]);

  const refreshPaymentStats = useCallback(async () => {
    const base = getPublicApiBaseUrl();
    const token = getStoredToken();
    if (!base || !token) {
      setPaymentStats({ total: 0, paid: 0, pending: 0 });
      return;
    }
    try {
      const [allRes, paidRes] = await Promise.all([
        fetchAdminPaymentsList({ page: 1, limit: 1 }),
        fetchAdminPaymentsList({ page: 1, limit: 1, status: 2 }),
      ]);
      const total = Number(allRes.pagination.totalCount ?? 0);
      const paid = Number(paidRes.pagination.totalCount ?? 0);
      setPaymentStats({
        total,
        paid,
        pending: Math.max(0, total - paid),
      });
    } catch {
      setPaymentStats({ total: 0, paid: 0, pending: 0 });
    }
  }, []);

  const fetchPayments = useCallback(
    async (opts?: { silent?: boolean }) => {
      const base = getPublicApiBaseUrl();
      if (!base) {
        if (!opts?.silent) setListLoading(false);
        setPayments([]);
        return;
      }
      const token = getStoredToken();
      if (!token) {
        if (!opts?.silent) setListLoading(false);
        setPayments([]);
        return;
      }

      if (!opts?.silent) setListLoading(true);
      setLoadError(null);
      try {
        const result = await fetchAdminPaymentsList({
          page,
          limit: PAGE_SIZE,
          search: searchTerm || undefined,
          paymentType: appliedFilters.paymentType || undefined,
          manufacturerId: appliedFilters.manufacturerId.trim() || undefined,
          sort: buildAdminPaymentsSort(sortKey, sortDir),
          status: apiStatus,
        });
        setPayments(result.rows);
        setPagination(result.pagination);
      } catch (err) {
        if (axios.isAxiosError(err) && err.response?.status === 401) {
          clearStoredTokens();
          setAuthToken(null);
          toast.error("Session expired. Please login again.");
          router.push("/login");
          return;
        }
        if (axios.isAxiosError(err) && err.response?.status === 403) {
          const message = formatApiError(err);
          setLoadError(message);
          toast.error(message);
        } else if (axios.isAxiosError(err)) {
          const message = formatApiError(err);
          setLoadError(message);
          toast.error(message);
        } else {
          setLoadError("Could not load payments.");
          toast.error("Could not load payments.");
        }
        setPayments([]);
      } finally {
        if (!opts?.silent) setListLoading(false);
      }
    },
    [
      router,
      page,
      searchTerm,
      appliedFilters.paymentType,
      appliedFilters.manufacturerId,
      apiStatus,
      sortKey,
      sortDir,
    ]
  );

  useEffect(() => {
    void fetchPayments();
  }, [fetchPayments]);

  useEffect(() => {
    void refreshPaymentStats();
  }, [refreshPaymentStats]);

  useEffect(() => {
    setPage(1);
  }, [appliedFilters, searchTerm]);

  const statusOptions = useMemo(
    () => ADMIN_PAYMENT_HISTORY_STATUS_FILTER_OPTIONS,
    []
  );

  const totalItems = pagination.totalCount;
  const totalPages = Math.max(
    1,
    pagination.totalPages || Math.ceil(totalItems / PAGE_SIZE)
  );
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const startIndex = (currentPage - 1) * PAGE_SIZE;

  const activeFilterCount =
    (appliedFilters.manufacturerId.trim() ? 1 : 0) +
    (appliedFilters.paymentType ? 1 : 0) +
    appliedFilters.status.length;

  const stats = buildCountShareStats({
    totalLabel: "Total Transactions",
    totalIcon: CreditCard,
    total: paymentStats.total,
    segments: [
      {
        label: "Paid",
        value: paymentStats.paid,
        icon: CheckCircle2,
        iconWrapperClassName: "bg-blue-50 dark:bg-blue-950/40",
        iconClassName: "text-blue-600 dark:text-blue-400",
        chartColor: "#2563EB",
        trendPositive: true,
      },
      {
        label: "Pending",
        value: paymentStats.pending,
        icon: Clock,
        iconWrapperClassName: "bg-amber-50 dark:bg-amber-950/40",
        iconClassName: "text-amber-600 dark:text-amber-400",
        chartColor: "#D97706",
        trendPositive: paymentStats.pending === 0,
      },
    ],
  });

  const handleExportExcel = async () => {
    if (!ensureAdminExportHasData(totalItems)) return;

    try {
      const result = await fetchAdminPaymentsList({
        page: 1,
        limit: Math.min(500, Math.max(totalItems, 50)),
        search: searchTerm || undefined,
        paymentType: appliedFilters.paymentType || undefined,
        manufacturerId: appliedFilters.manufacturerId.trim() || undefined,
        sort: buildAdminPaymentsSort(sortKey, sortDir),
        status: apiStatus,
      });
      const rows = result.rows.map((p, idx) => ({
        "S.No": idx + 1,
        "URN Number": p.urnNumber,
        Vendor: p.vendor,
        "Vendor Email": p.vendorEmail ?? "",
        For: paymentForTypeLabel(p.forType),
        Mode: p.mode,
        Amount: p.amount,
        Status: p.status.toUpperCase(),
        "Reference No": p.paymentReferenceNo,
        "Quote Amount": p.quoteAmount,
        "Quote GST Amount": p.quoteGstAmount,
        "Quote TDS Amount": p.quoteTdsAmount,
        "Payment Total": p.paymentTotal,
      }));
      const XLSX = await import("xlsx");
      const ws = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Payments");
      const safeDate = new Date().toISOString().slice(0, 10);
      XLSX.writeFile(wb, `admin-payments-${safeDate}.xlsx`);
      toast.success("Export downloaded");
    } catch (err) {
      if (axios.isAxiosError(err)) toast.error(formatApiError(err));
      else toast.error("Export failed");
    }
  };

  const handleSortChange = (next: { key: PaymentSortKey; dir: PaymentSortDir }) => {
    setSortKey(next.key);
    setSortDir(next.dir);
    setPage(1);
  };

  const handleFiltersApply = (next: PaymentHistoryFilters) => {
    setAppliedFilters(next);
    setPage(1);
    setFiltersOpen(false);
  };

  const handleFiltersReset = () => {
    setAppliedFilters(EMPTY_PAYMENT_HISTORY_FILTERS);
    setPage(1);
    setFiltersOpen(false);
  };

  if (!mounted) {
    return <div className="min-w-0 space-y-6" />;
  }

  return (
    <PortalPage>
      <PortalListPage
          bannerStats={portalStatCardsToBannerStats(stats)}
        breadcrumbLabel="Payment History"
        title="Payments"
        subtitle="Payment History"
        search={searchInput}
        onSearchChange={setSearchInput}
        searchPlaceholder="Search by transaction id and manufacturer"
        onExport={() => void handleExportExcel()}
        exportLabel="Export Excel"
        exportLoading={exportBusy}
        showAdd={false}
        showFilters
        filtersOpen={filtersOpen}
        onFiltersClick={() => setFiltersOpen((v) => !v)}
        filtersActive={activeFilterCount > 0}
        activeFilterCount={activeFilterCount}
        filterPanel={
          <PaymentHistoryFiltersBar
            appliedFilters={appliedFilters}
            onApply={handleFiltersApply}
            onReset={handleFiltersReset}
            vendorOptions={manufacturerOptions}
            statusOptions={statusOptions}
            open={filtersOpen}
            onOpenChange={setFiltersOpen}
            showButton={false}
            buttonAlign="end"
            variant="portal"
            activeFilterCount={activeFilterCount}
          />
        }
        beforeCard={
          loadError ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
              <span>{loadError}</span>
              <button
                type="button"
                onClick={() => void fetchPayments()}
                className="inline-flex items-center gap-1.5 rounded-md border border-red-300 bg-white px-3 py-1.5 text-xs font-medium hover:bg-red-50"
              >
                <FiRefreshCw size={14} aria-hidden />
                Retry
              </button>
            </div>
          ) : null
        }
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setPage}
        totalItems={totalItems}
        startIndex={startIndex}
        pageItemCount={payments.length}
        paginationDisabled={listLoading}
      >
        {listLoading ? (
          <p className="px-4 py-12 text-center text-sm text-[#8E8E93] dark:text-gray-400">
            Loading payments…
          </p>
        ) : (
          <AdminPaymentsTable
            payments={payments}
            startIndex={startIndex}
            sortKey={sortKey}
            sortDir={sortDir}
            onSortChange={handleSortChange}
          />
        )}
      </PortalListPage>
    </PortalPage>
  );
}
