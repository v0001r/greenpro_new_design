'use client';

import Link from 'next/link';
import { ArrowRight, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  DataTable,
  DataTableBody,
  DataTableCell,
  DataTableElement,
  DataTableEmpty,
  DataTableFooter,
  DataTableHead,
  DataTableHeader,
  DataTableHeaderRow,
  DataTableRow,
  DataTableScroll,
  DataTableToolbar,
  DataTableToolbarActions,
  DataTableToolbarTitle,
  Pagination,
  TableEmptyState,
} from '@/components/ds';
import { StatusPill } from '@/components/portal-shell';
import type { Payment } from '@/services/payment.service';
import { paymentStatusLabel, paymentTypeLabel } from '@/lib/paymentsList';
import { DEFAULT_TABLE_PAGE_SIZE, paginateSlice } from '@/lib/table/pagination';
import { vendorRoute } from '@/lib/publicPath';
import { motion } from '@/lib/motion';

function paymentPillTone(status: number): 'success' | 'pending' | 'destructive' | 'neutral' {
  if (status === 2) return 'success';
  if (status === 3) return 'destructive';
  if (status === 1) return 'pending';
  return 'neutral';
}

export function DashboardPaymentsPanel({
  payments,
  activeUrn,
  loading,
}: {
  payments: Payment[];
  activeUrn: string;
  loading?: boolean;
}) {
  const [qDraft, setQDraft] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_TABLE_PAGE_SIZE);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setSearch(qDraft.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(t);
  }, [qDraft]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    let list = payments;
    if (activeUrn) list = list.filter((p) => p.urnNo === activeUrn);
    if (!q) return list;
    return list.filter(
      (p) =>
        p.urnNo.toLowerCase().includes(q) ||
        String(p.paymentId ?? '').includes(q) ||
        String(p.productsToBeCertified ?? '').toLowerCase().includes(q)
    );
  }, [payments, activeUrn, search]);

  const pageItems = paginateSlice(filtered, page, pageSize);

  const description = activeUrn
    ? `${filtered.length} payment${filtered.length === 1 ? '' : 's'} for ${activeUrn}`
    : `${filtered.length} payment${filtered.length === 1 ? '' : 's'} across all URNs`;

  return (
    <DataTable className="h-full">
      <DataTableToolbar>
        <DataTableToolbarTitle title="Payment details" description={description} />
        <DataTableToolbarActions>
          <div className="relative w-full min-w-0 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={qDraft}
              onChange={(e) => setQDraft(e.target.value)}
              placeholder="Search URN or payment ID"
              className={`${motion.input} h-9 w-full pl-9`}
              aria-label="Search payments"
            />
          </div>
          <Link
            href={vendorRoute('/payment-history')}
            className="inline-flex h-9 shrink-0 items-center gap-1 rounded-md border border-border-subtle bg-surface px-3 text-sm font-medium text-foreground transition-colors hover:bg-surface-muted"
          >
            View all
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </DataTableToolbarActions>
      </DataTableToolbar>

      <DataTableScroll>
        <DataTableElement minWidth={520}>
          <DataTableHeader sticky={false}>
            <DataTableHeaderRow tinted>
              <DataTableHead>URN</DataTableHead>
              <DataTableHead>Type</DataTableHead>
              <DataTableHead align="right">Amount</DataTableHead>
              <DataTableHead>Status</DataTableHead>
            </DataTableHeaderRow>
          </DataTableHeader>
          <DataTableBody>
            {loading ? (
              <DataTableEmpty colSpan={4}>
                <TableEmptyState compact title="Loading payments…" />
              </DataTableEmpty>
            ) : pageItems.length === 0 ? (
              <DataTableEmpty colSpan={4}>
                <TableEmptyState compact title="No payments found" description="No payment records for this selection." />
              </DataTableEmpty>
            ) : (
              pageItems.map((p) => (
                <DataTableRow key={p._id} interactive>
                  <DataTableCell variant="mono" className="font-medium text-primary">
                    {p.urnNo || '—'}
                  </DataTableCell>
                  <DataTableCell>{paymentTypeLabel(p.paymentType)}</DataTableCell>
                  <DataTableCell variant="right">
                    ₹{Number(p.quoteTotal ?? p.quoteAmount ?? 0).toLocaleString('en-IN')}
                  </DataTableCell>
                  <DataTableCell>
                    <StatusPill tone={paymentPillTone(p.paymentStatus)}>
                      {paymentStatusLabel(p.paymentStatus)}
                    </StatusPill>
                  </DataTableCell>
                </DataTableRow>
              ))
            )}
          </DataTableBody>
        </DataTableElement>
      </DataTableScroll>

      <DataTableFooter>
        <Pagination
          page={page}
          pageSize={pageSize}
          total={filtered.length}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </DataTableFooter>
    </DataTable>
  );
}
