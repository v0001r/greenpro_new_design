'use client';

import { Fragment, useState } from 'react';
import { ChevronRight, Eye, Play, Search } from 'lucide-react';
import Link from 'next/link';
import { EOIListUrnGroup, EOIProduct } from '@/services/product.service';
import { PortalActionCell } from '@/components/portal/portal-actions';
import { Tooltip } from '@/components/ui/Tooltip';

const EOI_PER_PAGE = 5;
const TWO_LINE_CELL_TEXT_CLASS =
  'block min-w-0 overflow-hidden text-ellipsis whitespace-normal break-words leading-snug [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:2] [overflow-wrap:anywhere]';

type StatusInfo = { label: string; color: string };

type Props = {
  urns: EOIListUrnGroup[];
  onView: (p: EOIProduct, urn: string) => void;
  getEOINumber: (p: EOIProduct) => string;
  getCategoryName: (p: EOIProduct) => string;
  getManufacturingUnits: (p: EOIProduct) => number;
  formatDate: (d: string) => string;
  getDateField: (p: EOIProduct) => string;
  getStatusInfo: (status: number) => StatusInfo;
  getProductStatus: (p: EOIProduct) => number;
  loading?: boolean;
  readOnly?: boolean;
};

function UrnStatusPill({ status }: { status: EOIListUrnGroup['status'] | string }) {
  const cls =
    status === 'Active' || status === 'Submitted'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : status === 'Pending'
        ? 'bg-amber-50 text-amber-700 border-amber-200'
        : status === 'Rejected'
          ? 'bg-red-50 text-red-700 border-red-200'
          : 'bg-gray-100 text-gray-600 border-gray-300';
  const label = status === 'Active' ? 'Submitted' : status;
  return (
    <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium ${cls}`}>
      {label}
    </span>
  );
}

type ExpandedEoiPanelProps = {
  urn: string;
  filteredEois: EOIProduct[];
  searchValue: string;
  onSearchChange: (value: string) => void;
  eoiPage: number;
  eoiTotalPages: number;
  onEoiPageChange: (page: number) => void;
  onView: (p: EOIProduct, urn: string) => void;
  getEOINumber: (p: EOIProduct) => string;
  getCategoryName: (p: EOIProduct) => string;
  getManufacturingUnits: (p: EOIProduct) => number;
  formatDate: (d: string) => string;
  getDateField: (p: EOIProduct) => string;
  getStatusInfo: (status: number) => StatusInfo;
  getProductStatus: (p: EOIProduct) => number;
  totalEoiCount: number;
  readOnly?: boolean;
};

function ExpandedEoiPanel({
  urn,
  filteredEois,
  searchValue,
  onSearchChange,
  eoiPage,
  eoiTotalPages,
  onEoiPageChange,
  onView,
  getEOINumber,
  getCategoryName,
  getManufacturingUnits,
  formatDate,
  getDateField,
  getStatusInfo,
  getProductStatus,
  totalEoiCount,
  readOnly = false,
}: ExpandedEoiPanelProps) {
  const q = (searchValue || '').trim();
  const safePage = Math.min(Math.max(1, eoiPage), eoiTotalPages);
  const paginatedEois = filteredEois.slice((safePage - 1) * EOI_PER_PAGE, safePage * EOI_PER_PAGE);

  const showingFrom = filteredEois.length === 0 ? 0 : (safePage - 1) * EOI_PER_PAGE + 1;
  const showingTo = Math.min(safePage * EOI_PER_PAGE, filteredEois.length);

  const totalPages = eoiTotalPages;
  const pageNumbers = (() => {
    if (totalPages <= 5) return Array.from({ length: totalPages }, (_, i) => i + 1);
    if (safePage <= 3) return [1, 2, 3, 4, 5];
    if (safePage >= totalPages - 2) {
      return Array.from({ length: 5 }, (_, i) => totalPages - 4 + i);
    }
    return Array.from({ length: 5 }, (_, i) => safePage - 2 + i);
  })();

  const navBtnClass =
    'flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-gray-100 text-gray-500 transition-colors hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-50';

  return (
    <div className="mx-4 my-3 overflow-hidden rounded-lg border border-gray-200">
      <div className="flex flex-col gap-2 border-b border-gray-100 bg-gray-50 p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-xs flex-1">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
          <input
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by EOI Number, Product Name, Category Name"
            disabled={readOnly}
            className="h-8 w-full rounded-md border border-gray-200 bg-white pl-8 pr-2 text-sm outline-none focus:border-[#15803D] focus:ring-1 focus:ring-[#15803D] disabled:cursor-not-allowed disabled:bg-gray-100"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
        <span className="whitespace-nowrap text-right text-sm text-gray-500">
          {q
            ? `${filteredEois.length} match${filteredEois.length === 1 ? '' : 'es'} of ${totalEoiCount} under this URN`
            : `${filteredEois.length} EOI${filteredEois.length === 1 ? '' : 's'} under this URN`}
        </span>
      </div>

      <table className="w-full">
        <thead>
          <tr className="bg-gray-50">
            <th className="w-[18%] p-2.5 text-left text-xs font-semibold text-gray-600">EOI No</th>
            <th className="w-[22%] p-2.5 text-left text-xs font-semibold text-gray-600">Product Name</th>
            <th className="w-[22%] p-2.5 text-left text-xs font-semibold text-gray-600">Category</th>
            <th className="w-[12%] p-2.5 text-left text-xs font-semibold text-gray-600">Date</th>
            <th className="w-[10%] p-2.5 text-left text-xs font-semibold text-gray-600">Units</th>
            <th className="w-[10%] p-2.5 text-left text-xs font-semibold text-gray-600">Status</th>
            {!readOnly ? (
              <th className="w-[6%] p-2.5 pr-3 text-right text-xs font-semibold text-gray-600">Actions</th>
            ) : null}
          </tr>
        </thead>
        <tbody>
          {paginatedEois.map((eoi) => {
            const statusInfo = getStatusInfo(getProductStatus(eoi));
            return (
              <tr key={eoi._id} className="border-b border-gray-100 hover:bg-[#15803D]/5">
                <td className="p-2.5 font-mono font-medium text-gray-800">{getEOINumber(eoi)}</td>
                <td className="min-w-0 p-2.5 font-medium text-gray-800">
                  <span className={TWO_LINE_CELL_TEXT_CLASS} title={eoi.productName || '—'}>
                    {eoi.productName || '—'}
                  </span>
                </td>
                <td className="min-w-0 p-2.5 text-gray-600">
                  <span className={TWO_LINE_CELL_TEXT_CLASS} title={getCategoryName(eoi)}>
                    {getCategoryName(eoi)}
                  </span>
                </td>
                <td className="whitespace-nowrap p-2.5 text-gray-500">{formatDate(getDateField(eoi))}</td>
                <td className="p-2.5 text-gray-700">{getManufacturingUnits(eoi)}</td>
                <td className="p-2.5">
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${statusInfo.color}`}
                  >
                    {statusInfo.label}
                  </span>
                </td>
                {!readOnly ? (
                  <td className="p-2.5 pr-3 text-right" onClick={(e) => e.stopPropagation()}>
                    <Tooltip content="View EOI" side="bottom">
                      <button
                        type="button"
                        onClick={() => onView(eoi, urn)}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-md text-gray-600 hover:bg-gray-100"
                        aria-label="View EOI"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </Tooltip>
                  </td>
                ) : null}
              </tr>
            );
          })}
          {paginatedEois.length === 0 ? (
            <tr>
              <td colSpan={readOnly ? 6 : 7} className="p-6 text-center text-sm text-gray-500">
                No EOIs found.
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>

      {filteredEois.length > 0 ? (
        <div
          className="flex flex-col gap-2 border-t border-gray-100 bg-gray-50 px-3 py-2 sm:flex-row sm:items-center sm:justify-between"
          onClick={(e) => e.stopPropagation()}
        >
          <p className="text-sm text-gray-500">
            Showing {showingFrom} to {showingTo} of {filteredEois.length} entries
            {q ? ` (${totalEoiCount} total under this URN)` : ''}
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              className={navBtnClass}
              disabled={safePage <= 1}
              onClick={(e) => {
                e.stopPropagation();
                onEoiPageChange(1);
              }}
              aria-label="First page"
            >
              «
            </button>
            <button
              type="button"
              className={navBtnClass}
              disabled={safePage <= 1}
              onClick={(e) => {
                e.stopPropagation();
                onEoiPageChange(Math.max(1, safePage - 1));
              }}
              aria-label="Previous page"
            >
              ‹
            </button>
            <div className="flex items-center gap-1">
              {pageNumbers.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onEoiPageChange(p);
                  }}
                  className={`flex h-9 min-w-[36px] items-center justify-center rounded-md px-2 font-medium transition-colors ${
                    p === safePage
                      ? 'bg-[#15803D] text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
            <button
              type="button"
              className={navBtnClass}
              disabled={safePage >= totalPages}
              onClick={(e) => {
                e.stopPropagation();
                onEoiPageChange(Math.min(totalPages, safePage + 1));
              }}
              aria-label="Next page"
            >
              ›
            </button>
            <button
              type="button"
              className={navBtnClass}
              disabled={safePage >= totalPages}
              onClick={(e) => {
                e.stopPropagation();
                onEoiPageChange(totalPages);
              }}
              aria-label="Last page"
            >
              »
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default function EOITableCard({
  urns,
  onView,
  getEOINumber,
  getCategoryName,
  getManufacturingUnits,
  formatDate,
  getDateField,
  getStatusInfo,
  getProductStatus,
  loading,
  readOnly = false,
}: Props) {
  const [expandedUrn, setExpandedUrn] = useState<string | null>(null);
  const [eoiSearch, setEoiSearch] = useState<Record<string, string>>({});
  const [eoiPages, setEoiPages] = useState<Record<string, number>>({});

  const toggleExpand = (urn: string) => {
    setExpandedUrn((prev) => (prev === urn ? null : urn));
  };

  return (
    <div className="w-full overflow-x-auto rounded-xl border border-gray-200 bg-white text-sm shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[980px] table-fixed">
          <thead>
            <tr className="border-b bg-gray-50">
              <th className="w-8 p-2.5" />
              <th className="w-[36%] whitespace-nowrap p-3 text-left text-sm font-semibold text-gray-500">
                URN Number
              </th>
              <th className="w-[14%] whitespace-nowrap p-3 text-left text-sm font-semibold text-gray-500">
                Total EOI
              </th>
              <th className="w-[16%] whitespace-nowrap p-3 text-left text-sm font-semibold text-gray-500">
                Status
              </th>
              <th className="w-[18%] whitespace-nowrap p-3 text-left text-sm font-semibold text-gray-500">
                Created Date
              </th>
              {!readOnly ? (
                <th className="w-[12%] whitespace-nowrap p-3 pr-3 text-right text-sm font-semibold lowercase first-letter:uppercase text-gray-500">
                  Actions
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={readOnly ? 5 : 6} className="p-12 text-center text-gray-500">
                  Loading EOI list...
                </td>
              </tr>
            ) : urns.length === 0 ? (
              <tr>
                <td colSpan={readOnly ? 5 : 6} className="p-12 text-center text-gray-500">
                  No records found matching your search.
                </td>
              </tr>
            ) : (
              urns.map((item) => {
                const isExpanded = expandedUrn === item.urn;
                const q = (eoiSearch[item.urn] || '').toLowerCase();
                const filteredEois = q
                  ? item.eois.filter(
                      (e) =>
                        getEOINumber(e).toLowerCase().includes(q) ||
                        (e.productName || '').toLowerCase().includes(q) ||
                        getCategoryName(e).toLowerCase().includes(q)
                    )
                  : item.eois;
                const eoiTotalPages = Math.max(1, Math.ceil(filteredEois.length / EOI_PER_PAGE));
                const eoiPage = Math.min(eoiPages[item.urn] || 1, eoiTotalPages);

                return (
                  <Fragment key={item.urn}>
                    <tr
                      className="cursor-pointer border-b border-gray-100 transition-colors hover:bg-[#15803D]/5"
                      onClick={() => toggleExpand(item.urn)}
                    >
                      <td className="p-2.5 text-center">
                        <ChevronRight
                          className={`mx-auto h-4 w-4 text-gray-500 transition-transform duration-200 ${
                            isExpanded ? 'rotate-90' : ''
                          }`}
                        />
                      </td>
                      <td className="p-3 font-mono font-semibold text-gray-800">{item.urn}</td>
                      <td className="p-3">
                        <span className="inline-flex h-6 min-w-[28px] items-center justify-center rounded-full bg-gray-100 px-2 text-sm font-bold text-gray-900">
                          {item.totalEoi || item.eois.length}
                        </span>
                      </td>
                      <td className="p-3">
                        <UrnStatusPill status={item.status} />
                      </td>
                      <td className="whitespace-nowrap p-3 text-gray-500">{item.createdDate}</td>
                      {!readOnly ? (
                        <PortalActionCell onClick={(e) => e.stopPropagation()}>
                          <Tooltip content="URN Details" side="bottom">
                            <Link
                              href={`/urn-details/${encodeURIComponent(item.urn)}`}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-md text-[#15803D] hover:bg-emerald-50 transition-colors"
                              aria-label="URN Details"
                            >
                              <Play className="h-4 w-4 fill-current" />
                            </Link>
                          </Tooltip>
                        </PortalActionCell>
                      ) : null}
                    </tr>
                    {isExpanded ? (
                      <tr className="border-b border-gray-100 bg-gray-50/40">
                        <td colSpan={readOnly ? 5 : 6} className="p-0">
                          <ExpandedEoiPanel
                            urn={item.urn}
                            filteredEois={filteredEois}
                            searchValue={eoiSearch[item.urn] || ''}
                            onSearchChange={(value) => {
                              setEoiSearch((prev) => ({ ...prev, [item.urn]: value }));
                              setEoiPages((prev) => ({ ...prev, [item.urn]: 1 }));
                            }}
                            eoiPage={eoiPage}
                            eoiTotalPages={eoiTotalPages}
                            onEoiPageChange={(page) =>
                              setEoiPages((prev) => ({ ...prev, [item.urn]: page }))
                            }
                            onView={onView}
                            getEOINumber={getEOINumber}
                            getCategoryName={getCategoryName}
                            getManufacturingUnits={getManufacturingUnits}
                            formatDate={formatDate}
                            getDateField={getDateField}
                            getStatusInfo={getStatusInfo}
                            getProductStatus={getProductStatus}
                            totalEoiCount={item.eois.length}
                            readOnly={readOnly}
                          />
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
