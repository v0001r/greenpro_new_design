'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Clock, Download, RefreshCw, Search } from 'lucide-react';
import MainLayout from '@/components/layout/MainLayout';
import { paymentService, type Payment } from '@/services/payment.service';
import toast from 'react-hot-toast';
import { isAxiosError } from 'axios';
import PaymentFilterPanel, {
  EMPTY_PAYMENT_HISTORY_FILTERS,
  type PaymentHistoryFilters,
} from '@/components/payment-history/PaymentFilterPanel';
import { FilterToggleButton } from '@/components/ds/filter-panel';
import { VendorPaymentsTable } from '@/components/payment-history/VendorPaymentsTable';
import { PageBanner, PageLayout } from '@/components/ds';
import { PortalPagination } from '@/components/portal/portal-pagination';
import { portalListSummary } from '@/components/portal/portal-table';
import { cn } from '@/lib/cn';
import { ds } from '@/lib/design-system/tokens';
import { motion } from '@/lib/motion';
import {
  fetchAllPaymentsForExport,
  formatPaymentCreatedOn,
  paymentHistoryFilterToApi,
  paymentModeLabel,
  paymentStatusLabel,
  paymentTypeLabel,
  type PaymentHistoryFilterStatus,
  VENDOR_PAYMENT_HISTORY_STATUS_FILTER_OPTIONS,
} from '@/lib/paymentsList';

const PAGE_SIZE = 10;

function formatInrAmount(value: number) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '₹0';
  return `₹${n.toLocaleString('en-IN')}`;
}

function sumPaymentsByStatus(payments: Payment[], status: number) {
  return payments
    .filter((p) => (p.paymentStatus ?? 1) === status)
    .reduce((sum, p) => sum + Number(p.quoteTotal ?? p.quoteAmount ?? 0), 0);
}

export default function PaymentHistoryPage() {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    totalCount: 0,
    totalPages: 1,
  });

  const [searchInput, setSearchInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [appliedFilters, setAppliedFilters] = useState<PaymentHistoryFilters>(
    EMPTY_PAYMENT_HISTORY_FILTERS
  );
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [exportLoading, setExportLoading] = useState(false);

  const apiStatus = useMemo(() => {
    if (appliedFilters.status.length !== 1) return undefined;
    return paymentHistoryFilterToApi(appliedFilters.status[0]);
  }, [appliedFilters.status]);

  const activeFilterCount =
    (appliedFilters.paymentType ? 1 : 0) + appliedFilters.status.length;

  const activeStatusFilter =
    appliedFilters.status.length === 1 ? appliedFilters.status[0] : null;

  useEffect(() => {
    const t = window.setTimeout(() => {
      setSearchTerm(searchInput.trim());
      setCurrentPage(1);
    }, 300);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  const loadPayments = useCallback(async () => {
    try {
      setLoading(true);
      setLoadError(null);
      const result = await paymentService.getPayments(currentPage, PAGE_SIZE, {
        search: searchTerm,
        status: apiStatus ?? null,
        paymentType: appliedFilters.paymentType || null,
        sort: 'desc',
      });
      setPayments(result.payments || []);
      setPagination(result.pagination);
    } catch (error: unknown) {
      console.error('Error fetching payments:', error);
      const message = isAxiosError(error)
        ? String(error.response?.data?.message ?? error.message)
        : error instanceof Error
          ? error.message
          : 'Failed to load payments';
      setLoadError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [currentPage, apiStatus, appliedFilters.paymentType, searchTerm]);

  useEffect(() => {
    void loadPayments();
  }, [loadPayments]);

  useEffect(() => {
    setCurrentPage(1);
  }, [appliedFilters, searchTerm]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleFiltersApply = (next: PaymentHistoryFilters) => {
    setAppliedFilters(next);
    setCurrentPage(1);
    setFiltersOpen(false);
  };

  const handleFiltersReset = () => {
    setAppliedFilters(EMPTY_PAYMENT_HISTORY_FILTERS);
    setCurrentPage(1);
    setFiltersOpen(false);
  };

  const handleBannerStatusFilter = (status: PaymentHistoryFilterStatus) => {
    const isActive = activeStatusFilter === status;
    handleFiltersApply({
      ...appliedFilters,
      status: isActive ? [] : [status],
    });
  };

  const totalItems = pagination.totalCount;
  const totalPages = Math.max(1, pagination.totalPages || Math.ceil(totalItems / PAGE_SIZE));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const pageItemCount = payments.length;

  const statusOptions = useMemo(
    () => VENDOR_PAYMENT_HISTORY_STATUS_FILTER_OPTIONS,
    []
  );

  const paymentStats = useMemo(
    () => ({
      paid: sumPaymentsByStatus(payments, 2),
      pending: sumPaymentsByStatus(payments, 1),
      overDue: sumPaymentsByStatus(payments, 0),
    }),
    [payments]
  );

  const handleExport = async () => {
    if (totalItems === 0) {
      toast.error('No payments to export.');
      return;
    }

    setExportLoading(true);
    try {
      const rows = await fetchAllPaymentsForExport({
        search: searchTerm || undefined,
        status: apiStatus ?? undefined,
        paymentType: (appliedFilters.paymentType || undefined) as
          | 'registration'
          | 'certification'
          | 'renew'
          | undefined,
        sort: 'desc',
      });
      if (rows.length === 0) {
        toast.error('No payments to export.');
        return;
      }

      const sheetRows = rows.map((p, idx) => ({
        'S.No': idx + 1,
        'Transaction Id': p.paymentReferenceNo || p.urnNo || '—',
        'Payment For': paymentTypeLabel(p.paymentType),
        Amount: Number(p.quoteTotal ?? p.quoteAmount ?? 0),
        Date: formatPaymentCreatedOn(p.createdDate || p.createdAt),
        Method: paymentModeLabel(p.paymentMode),
        Status: paymentStatusLabel(p.paymentStatus ?? 0),
      }));

      const XLSX = await import('xlsx');
      const ws = XLSX.utils.json_to_sheet(sheetRows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Payments');
      const safeDate = new Date().toISOString().slice(0, 10);
      XLSX.writeFile(wb, `vendor-payments-${safeDate}.xlsx`);
      toast.success('Export downloaded');
    } catch (error: unknown) {
      const message = isAxiosError(error)
        ? String(error.response?.data?.message ?? error.message)
        : error instanceof Error
          ? error.message
          : 'Export failed';
      toast.error(message);
    } finally {
      setExportLoading(false);
    }
  };

  const footerSummary = portalListSummary(startIndex, pageItemCount, totalItems);

  return (
    <MainLayout>
      <PageLayout>
        {loadError ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <span>{loadError}</span>
            <button
              type="button"
              onClick={() => void loadPayments()}
              className="inline-flex items-center gap-1.5 rounded-md border border-red-300 bg-white px-3 py-1.5 text-xs font-medium hover:bg-red-50"
            >
              <RefreshCw size={14} aria-hidden />
              Retry
            </button>
          </div>
        ) : null}

        <PageBanner
          title="Payment History"
          subtitle="Submit offline payment proof for registration and certification fees. Click a stat card to filter the table."
          breadcrumb={['Home', 'Payment History']}
          stats={[
            {
              id: 'paid',
              label: 'Paid',
              value: formatInrAmount(paymentStats.paid),
              icon: CheckCircle2,
              active: activeStatusFilter === 'paid',
              onClick: () => handleBannerStatusFilter('paid'),
            },
            {
              id: 'pending',
              label: 'Pending',
              value: formatInrAmount(paymentStats.pending),
              icon: Clock,
              active: activeStatusFilter === 'pending',
              onClick: () => handleBannerStatusFilter('pending'),
            },
            {
              id: 'over_due',
              label: 'Over Due',
              value: formatInrAmount(paymentStats.overDue),
              icon: AlertCircle,
              active: activeStatusFilter === 'over_due',
              onClick: () => handleBannerStatusFilter('over_due'),
            },
          ]}
        />

        <div className={cn(motion.card, 'overflow-hidden')}>
          <div className={ds.table.toolbar}>
            <div className="min-w-0">
              <h2 className={ds.type.sectionTitle}>All payments</h2>
              <p className={ds.type.caption}>
                {totalItems} {totalItems === 1 ? 'payment' : 'payments'}
                {activeFilterCount > 0 || searchTerm ? ' · filtered' : ''}
                . Click a row to view details.
              </p>
            </div>

            <div className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-2">
              <div className="relative min-w-[12rem] flex-1 sm:max-w-xs" role="search">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
                <input
                  type="search"
                  placeholder="Search by transaction id"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  aria-label="Search by transaction id"
                  className={cn(motion.input, 'pl-9')}
                />
              </div>

              <FilterToggleButton
                active={filtersOpen || activeFilterCount > 0}
                count={activeFilterCount}
                onClick={() => setFiltersOpen((open) => !open)}
              />

              <button
                type="button"
                className={motion.btnOutline}
                disabled={loading || exportLoading || totalItems === 0}
                onClick={() => void handleExport()}
              >
                <Download className="h-4 w-4" />
                {exportLoading ? 'Exporting…' : 'Export'}
              </button>
            </div>
          </div>

          <PaymentFilterPanel
            open={filtersOpen}
            applied={appliedFilters}
            statusOptions={statusOptions}
            onClose={() => setFiltersOpen(false)}
            onClear={handleFiltersReset}
            onApply={handleFiltersApply}
          />

          {loading ? (
            <p className={ds.table.empty}>Loading payments…</p>
          ) : (
            <VendorPaymentsTable payments={payments} startIndex={startIndex} />
          )}

          {totalItems > 0 ? (
            <div
              className={cn(
                ds.table.footer,
                'flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'
              )}
            >
              <p className={ds.type.micro}>{footerSummary}</p>
              <PortalPagination
                currentPage={safePage}
                totalPages={totalPages}
                onPageChange={handlePageChange}
                disabled={loading}
              />
            </div>
          ) : null}
        </div>
      </PageLayout>
    </MainLayout>
  );
}
