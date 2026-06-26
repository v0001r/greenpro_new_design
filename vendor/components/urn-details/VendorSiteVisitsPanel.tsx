'use client';

import { useEffect, useMemo, useState } from 'react';
import { Eye, Loader2, MapPin, X } from 'lucide-react';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { formatUrnSiteVisitDate, type UrnSiteVisit } from '@/lib/urnSiteVisits';

type TableRow = UrnSiteVisit & { serialNo: number };

const PAGE_SIZE = 10;

type VendorSiteVisitsPanelProps = {
  urnNo: string;
  /** From `GET /products/details/{urn}` → `siteVisits` */
  visits: UrnSiteVisit[];
  loading?: boolean;
};

function ViewDetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 border-b border-gray-100 py-2 last:border-0 sm:flex-row sm:gap-3">
      <span className="min-w-[140px] text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</span>
      <span className="text-sm text-foreground">{value || '—'}</span>
    </div>
  );
}

function VisitDetailsDialog({
  visit,
  onClose,
}: {
  visit: UrnSiteVisit | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!visit) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [visit, onClose]);

  if (!visit) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-gray-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="vendor-site-visit-view-title"
      >
        <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
          <h2 id="vendor-site-visit-view-title" className="text-base font-semibold text-gray-900">
            Site visit schedule
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-4">
          <ViewDetailRow label="Name" value={visit.name} />
          <ViewDetailRow
            label="Address"
            value={[visit.addressLine1, visit.addressLine2].filter(Boolean).join(', ')}
          />
          <ViewDetailRow label="City" value={visit.city} />
          <ViewDetailRow label="State" value={visit.state} />
          <ViewDetailRow label="Postal code" value={visit.postalCode} />
          <ViewDetailRow label="Country" value={visit.country} />
          <ViewDetailRow label="Audit type" value={visit.auditType ?? ''} />
          <ViewDetailRow
            label="Audit scheduled on"
            value={formatUrnSiteVisitDate(visit.auditConductedOn)}
          />
          <ViewDetailRow label="Conducted by" value={visit.conductedBy ?? ''} />
        </div>
      </div>
    </div>
  );
}

export default function VendorSiteVisitsPanel({
  urnNo,
  visits,
  loading = false,
}: VendorSiteVisitsPanelProps) {
  const [page, setPage] = useState(1);
  const [viewVisit, setViewVisit] = useState<UrnSiteVisit | null>(null);

  useEffect(() => {
    setPage(1);
  }, [visits]);

  const totalPages = Math.max(1, Math.ceil(visits.length / PAGE_SIZE));
  const currentPage = Math.min(Math.max(1, page), totalPages);

  useEffect(() => {
    if (page !== currentPage) setPage(currentPage);
  }, [page, currentPage]);

  const tableRows: TableRow[] = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return visits.slice(start, start + PAGE_SIZE).map((row, index) => ({
      ...row,
      serialNo: start + index + 1,
    }));
  }, [visits, currentPage]);

  const totalItems = visits.length;
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const rangeStart = totalItems === 0 ? 0 : startIndex + 1;
  const rangeEnd = Math.min(startIndex + PAGE_SIZE, totalItems);

  const columns: DataTableColumn<TableRow>[] = [
    { header: 'S.No', accessor: 'serialNo', widthClassName: 'w-16', align: 'center' },
    { header: 'Name', accessor: 'name', widthClassName: 'min-w-[160px]' },
    {
      header: 'Audit type',
      accessor: 'auditType',
      render: (v) => (typeof v === 'string' && v ? v : '—'),
    },
    {
      header: 'Audit scheduled on',
      accessor: 'auditConductedOn',
      render: (v) => formatUrnSiteVisitDate(typeof v === 'string' ? v : null),
    },
    {
      header: 'Conducted by',
      accessor: 'conductedBy',
      render: (v) => (typeof v === 'string' && v ? v : '—'),
    },
  ];

  if (!urnNo.trim()) {
    return (
      <p className="rounded-lg border border-dashed border-border-subtle bg-surface-muted/30 px-4 py-8 text-center text-sm text-muted-foreground">
        URN is required to view the site visit schedule.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-[#15803D]">
        <MapPin className="h-5 w-5" />
        <h3 className="text-base font-semibold text-gray-900">Site visit schedule</h3>
      </div>
      <p className="text-sm text-gray-500">
        Scheduled site visits for this URN are managed by GreenPro. This view is read-only.
      </p>

      <div className="relative rounded-xl border border-gray-200 bg-white">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-gray-500">
            <Loader2 className="h-5 w-5 animate-spin" />
            Loading schedule…
          </div>
        ) : (
          <DataTable<TableRow>
            columns={columns}
            data={tableRows}
            getRowKey={(row) => row.id}
            emptyLabel="No site visits scheduled yet."
            actions={[
              {
                label: 'View',
                onClick: (row) => setViewVisit(row),
                icon: <Eye className="h-4 w-4 text-gray-600" />,
              },
            ]}
          />
        )}
      </div>

      {!loading && totalItems > 0 ? (
        <div className="flex flex-col gap-3 pt-1.5 sm:flex-row sm:items-center sm:justify-between text-sm text-gray-600">
          <p className="text-gray-500">
            Showing {rangeStart} to {rangeEnd} of {totalItems} entries
          </p>
          {totalPages > 1 ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-gray-200 px-3 py-1.5 disabled:opacity-50"
              >
                Previous
              </button>
              <span className="tabular-nums">
                {currentPage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-lg border border-gray-200 px-3 py-1.5 disabled:opacity-50"
              >
                Next
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      <VisitDetailsDialog visit={viewVisit} onClose={() => setViewVisit(null)} />
    </div>
  );
}
