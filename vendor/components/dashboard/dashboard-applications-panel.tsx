'use client';

import { Download, Search } from 'lucide-react';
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
import { Button } from '@/components/ds/button';
import { StatusPill } from '@/components/portal-shell';
import type { ApplicationRow } from '@/lib/vendorDashboardApplications';
import { overallToPillTone } from '@/lib/vendorDashboardBatch';
import { DEFAULT_TABLE_PAGE_SIZE, paginateSlice } from '@/lib/table/pagination';
import { motion } from '@/lib/motion';

export function DashboardApplicationsPanel({
  rows,
  activeUrn,
  loading,
  onExport,
}: {
  rows: ApplicationRow[];
  activeUrn: string;
  loading?: boolean;
  onExport: () => void;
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
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.eoi_no.toLowerCase().includes(q) ||
        r.product_name.toLowerCase().includes(q) ||
        (r.urn_no ?? '').toLowerCase().includes(q)
    );
  }, [rows, search]);

  const pageItems = paginateSlice(filtered, page, pageSize);

  const description = activeUrn
    ? `${filtered.length} record${filtered.length === 1 ? '' : 's'} for ${activeUrn}`
    : `${filtered.length} record${filtered.length === 1 ? '' : 's'} across all URNs`;

  return (
    <DataTable className="h-full">
      <DataTableToolbar>
        <DataTableToolbarTitle title="Applications & URNs" description={description} />
        <DataTableToolbarActions>
          <div className="relative w-full min-w-0 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={qDraft}
              onChange={(e) => setQDraft(e.target.value)}
              placeholder="Search EOI or product"
              className={cnInput()}
              aria-label="Search applications"
            />
          </div>
          <Button variant="outline" size="sm" onClick={onExport} disabled={filtered.length === 0}>
            <Download className="h-4 w-4" strokeWidth={1.75} />
            Export
          </Button>
        </DataTableToolbarActions>
      </DataTableToolbar>

      <DataTableScroll>
        <DataTableElement minWidth={480}>
          <DataTableHeader sticky={false}>
            <DataTableHeaderRow tinted>
              <DataTableHead>URN number</DataTableHead>
              <DataTableHead>EOI</DataTableHead>
              <DataTableHead>Product</DataTableHead>
              <DataTableHead>Status</DataTableHead>
            </DataTableHeaderRow>
          </DataTableHeader>
          <DataTableBody>
            {loading ? (
              <DataTableEmpty colSpan={4}>
                <TableEmptyState compact title="Loading applications…" />
              </DataTableEmpty>
            ) : pageItems.length === 0 ? (
              <DataTableEmpty colSpan={4}>
                <TableEmptyState
                  compact
                  title="No applications found"
                  description={
                    activeUrn
                      ? `No records for ${activeUrn} with the current filters.`
                      : 'No applications match the current search.'
                  }
                />
              </DataTableEmpty>
            ) : (
              pageItems.map((row) => (
                <DataTableRow key={`${row.eoi_no}-${row.product_id}`} interactive>
                  <DataTableCell variant="mono" className="font-medium text-primary">
                    {row.urn_no ?? '—'}
                  </DataTableCell>
                  <DataTableCell variant="mono">{row.eoi_no}</DataTableCell>
                  <DataTableCell>{row.product_name}</DataTableCell>
                  <DataTableCell>
                    <StatusPill tone={overallToPillTone(row.overall_variant)}>{row.overall}</StatusPill>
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

function cnInput() {
  return `${motion.input} h-9 w-full pl-9`;
}
