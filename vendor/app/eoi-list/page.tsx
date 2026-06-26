'use client';

import { Suspense, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CheckCircle2, Clock, FileText, Layers } from 'lucide-react';
import MainLayout from '@/components/layout/MainLayout';
import {
  eoiService,
  type Country,
  EOIListUrnGroup,
  EOIProduct,
  PaginationInfo,
} from '@/services/product.service';
import toast from 'react-hot-toast';
import ActionBar from '@/components/eoi-list/ActionBar';
import FilterPanel from '@/components/eoi-list/FilterPanel';
import VendorEoiHierarchy from '@/components/eoi-list/VendorEoiHierarchy';
import { PageBanner, PageLayout } from '@/components/ds';
import { PortalPagination } from '@/components/portal/portal-pagination';
import { portalListSummary } from '@/components/portal/portal-table';
import { vendorRoute } from '@/lib/publicPath';
import { cn } from '@/lib/cn';
import { ds } from '@/lib/design-system/tokens';
import { motion } from '@/lib/motion';
import {
  getManufacturingUnitsCount,
  resolveUrnDisplayStatus,
  sortEoiProductsAscending,
  vendorUrnKey,
} from '@/lib/vendorEoiHierarchyUtils';
import { exportExcel, type EOIExportRow } from '@/components/eoi-list/exportUtils';
import RightDrawer from '@/components/ui/RightDrawer';

// Status mapping
const getStatusInfo = (status: number) => {
  switch (status) {
    case 0:
      return { label: 'Pending', color: 'bg-yellow-100 text-yellow-800' };
    case 1:
      return { label: 'Submitted', color: 'bg-blue-100 text-blue-800' };
    case 2:
      return { label: 'Certified', color: 'bg-green-100 text-green-800' };
    case 3:
      return { label: 'Rejected', color: 'bg-red-100 text-red-800' };
    case 4:
      return { label: 'Expired', color: 'bg-gray-100 text-gray-700' };
    default:
      return { label: 'Pending', color: 'bg-yellow-100 text-yellow-800' };
  }
};

// Format date
const formatDate = (dateString: string) => {
  if (!dateString) return 'N/A';
  try {
    const date = new Date(dateString);
    const dd = String(date.getDate()).padStart(2, '0');
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const yyyy = String(date.getFullYear());
    return `${dd}-${mm}-${yyyy}`;
  } catch {
    return dateString;
  }
};

// Get category name
const getCategoryName = (product: EOIProduct): string => {
  if (product.category?.categoryName) return product.category.categoryName;
  if (product.category?.name) return product.category.name;
  if (product.category?.category_name) return product.category.category_name;
  if (product.categoryName) return product.categoryName;
  if (product.category_name) return product.category_name;
  return 'N/A';
};

// Get EOI number
const getEOINumber = (product: EOIProduct): string => {
  return product.eoiNo || product.eoiNumber || 'N/A';
};

// Get URN number
const getURNNumber = (product: EOIProduct): string => {
  return product.urnNo || product.urnNumber || 'N/A';
};

const readProductDescriptionFromAny = (value: unknown): string => {
  if (!value || typeof value !== 'object') return '';
  const row = value as Record<string, unknown>;
  const description = String(
    row.productDetails ?? row.product_details ?? row.description ?? row.productDescription ?? ''
  ).trim();
  return description;
};

const parseOptionalStatusCode = (value: unknown): number | null => {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const numeric = Number(trimmed);
    if (Number.isFinite(numeric)) return numeric;
  }
  return null;
};

// Get product status (robustly across API naming variants)
const getProductStatus = (product: EOIProduct): number => {
  const statusCandidates: unknown[] = [
    product.productStatus,
    (product as Record<string, unknown>).product_status,
    (product as Record<string, unknown>).productstatus,
    product.status,
    (product as Record<string, unknown>).product_details &&
    typeof (product as Record<string, unknown>).product_details === 'object'
      ? ((product as Record<string, unknown>).product_details as Record<string, unknown>).productStatus
      : undefined,
    (product as Record<string, unknown>).product_details &&
    typeof (product as Record<string, unknown>).product_details === 'object'
      ? ((product as Record<string, unknown>).product_details as Record<string, unknown>).product_status
      : undefined,
  ];

  for (const candidate of statusCandidates) {
    const parsed = parseOptionalStatusCode(candidate);
    if (parsed !== null) return parsed;
  }
  return 0;
};

// Get date field
const getDateField = (product: EOIProduct): string => {
  return product.addedOn || product.createdAt || product.createdDate || '';
};

// Format date for EOI details drawer (dd-mm-yyyy)
const formatDateForModal = (dateString: string): string => {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return dateString;
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = String(date.getFullYear());
  return `${dd}-${mm}-${yyyy}`;
};

// Get product details/description
const getProductDetails = (product: EOIProduct): string => {
  const direct = String(product.productDetails ?? product.description ?? '').trim();
  if (direct) return direct;

  const nested = readProductDescriptionFromAny(
    (product as Record<string, unknown>).product_details
  );
  return nested || 'N/A';
};

export default function EOIListPage() {
  return (
    <Suspense
      fallback={
        <MainLayout>
          <PageLayout>
            <div className={cn(motion.card, 'overflow-hidden px-5 py-16 text-center text-sm text-muted-foreground')}>
              Loading EOI list…
            </div>
          </PageLayout>
        </MainLayout>
      }
    >
      <EOIListPageContent />
    </Suspense>
  );
}

function EOIListPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const focusEoiNo = (searchParams.get('eoiNo') ?? searchParams.get('eoi_no') ?? '').trim();
  const focusUrn = (searchParams.get('urn') ?? searchParams.get('urnNo') ?? searchParams.get('urn_no') ?? '').trim();
  const deepLinkHandledRef = useRef(false);

  const [loading, setLoading] = useState(true);
  const [exportLoading, setExportLoading] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [urns, setUrns] = useState<EOIListUrnGroup[]>([]);
  const [pagination, setPagination] = useState<PaginationInfo>({
    page: 1,
    limit: 10,
    totalCount: 0,
    totalPages: 1,
  });
  // Applied filters (used for API call)
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<number[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<string[]>([]);
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [countryIdFilter, setCountryIdFilter] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [cityFilter, setCityFilter] = useState('');

  // Draft search (toolbar)
  const [draftSearchTerm, setDraftSearchTerm] = useState('');
  const [countries, setCountries] = useState<Country[]>([]);
  const [countriesLoading, setCountriesLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [selectedProduct, setSelectedProduct] = useState<EOIProduct | null>(null);
  const [selectedProductDescription, setSelectedProductDescription] = useState<string>('');
  const [eoiDetailsDrawerOpen, setEoiDetailsDrawerOpen] = useState(false);
  const [expandedManufacturerId, setExpandedManufacturerId] = useState<string | null>(null);
  const [expandedUrnKey, setExpandedUrnKey] = useState<string | null>(null);
  const [eoiSearch, setEoiSearch] = useState<Record<string, string>>({});
  const [eoiPages, setEoiPages] = useState<Record<string, number>>({});

  const labelClassName = 'block text-sm font-medium text-gray-700';
  const valueClassName =
    'h-10 min-h-10 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 flex items-center';
  const valueMultilineClassName =
    'min-h-10 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 whitespace-pre-wrap';

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setCountriesLoading(true);
      try {
        const { countries: rows } = await eoiService.getEOIListFilterOptions();
        if (!cancelled) setCountries(rows);
      } catch (error: unknown) {
        if (!cancelled) {
          const err = error as { response?: { data?: { message?: string } }; message?: string };
          toast.error(
            err?.response?.data?.message || err?.message || 'Failed to load filter options'
          );
          setCountries([]);
        }
      } finally {
        if (!cancelled) setCountriesLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const fetchEOIList = useCallback(
    async (page: number, limit: number) => {
      try {
        setLoading(true);
        const result = await eoiService.getEOIList(page, limit, {
          search: searchTerm || undefined,
          productStatusList: statusFilter.length > 0 ? statusFilter : undefined,
          countryId: countryIdFilter || undefined,
          state: stateFilter || undefined,
          city: cityFilter || undefined,
          sort: 'asc',
        });
        const listUrns = (result.grouped
          ? result.urns
          : result.products.reduce<EOIListUrnGroup[]>((acc, product) => {
              const urnNo = getURNNumber(product);
              let group = acc.find((g) => g.urn === urnNo);
              if (!group) {
                const created = getDateField(product);
                group = {
                  urn: urnNo,
                  createdDate: formatDate(created),
                  createdDateIso: created,
                  status: 'Pending',
                  totalEoi: 0,
                  eois: [],
                };
                acc.push(group);
              }
              group.eois.push(product);
              group.totalEoi = group.eois.length;
              return acc;
            }, [])
        ).map((group) => ({
          ...group,
          eois: sortEoiProductsAscending(group.eois),
        }));
        setUrns(listUrns);
        setPagination(result.pagination);
      } catch (error: any) {
        console.error('Error fetching EOI list:', error);
        toast.error(error.response?.data?.message || error.message || 'Failed to load EOI list');
        setUrns([]);
      } finally {
        setLoading(false);
      }
    },
    [searchTerm, statusFilter, countryIdFilter, stateFilter, cityFilter]
  );

  useEffect(() => {
    void fetchEOIList(currentPage, itemsPerPage);
  }, [currentPage, itemsPerPage, fetchEOIList]);

  useEffect(() => {
    if (!focusEoiNo || deepLinkHandledRef.current) return;

    if (searchTerm !== focusEoiNo) {
      setDraftSearchTerm(focusEoiNo);
      setSearchTerm(focusEoiNo);
      setCurrentPage(1);
      return;
    }

    if (loading) return;

    for (const urnGroup of urns) {
      if (focusUrn && vendorUrnKey(urnGroup.urn) !== vendorUrnKey(focusUrn)) continue;
      const match = urnGroup.eois.find((product) => getEOINumber(product) === focusEoiNo);
      if (!match) continue;
      setExpandedUrnKey(vendorUrnKey(urnGroup.urn));
      setSelectedProduct(match);
      setEoiDetailsDrawerOpen(true);
      deepLinkHandledRef.current = true;
      router.replace(vendorRoute('/eoi-list'), { scroll: false });
      return;
    }
  }, [focusEoiNo, focusUrn, searchTerm, loading, urns, router]);

  useEffect(() => {
    const timer = setTimeout(() => {
      const normalized = draftSearchTerm.trim();
      if (normalized !== searchTerm) {
        setSearchTerm(normalized);
        setCurrentPage(1);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [draftSearchTerm, searchTerm]);

  useEffect(() => {
    if (!selectedProduct || !eoiDetailsDrawerOpen) {
      setSelectedProductDescription('');
      return;
    }

    const immediateDescription = getProductDetails(selectedProduct);
    if (immediateDescription && immediateDescription !== 'N/A') {
      setSelectedProductDescription(immediateDescription);
      return;
    }

    const urn = getURNNumber(selectedProduct);
    const eoiNo = getEOINumber(selectedProduct);
    if (!urn || urn === 'N/A' || !eoiNo || eoiNo === 'N/A') {
      setSelectedProductDescription('');
      return;
    }

    let cancelled = false;
    void (async () => {
      try {
        const details = await eoiService.getUrnDetails(urn);
        const item = details.item as unknown as Record<string, unknown> | null;
        if (!item || cancelled) return;

        const fromCurrent = readProductDescriptionFromAny(item.product_details);
        if (
          fromCurrent &&
          String(
            (item.product_details as Record<string, unknown> | undefined)?.eoiNo ??
              (item.product_details as Record<string, unknown> | undefined)?.eoi_no ??
              ''
          ).trim() === eoiNo
        ) {
          setSelectedProductDescription(fromCurrent);
          return;
        }

        const list = Array.isArray(item.product_details_list) ? item.product_details_list : [];
        for (const row of list) {
          const record = row as Record<string, unknown>;
          const rowEoi = String(record.eoiNo ?? record.eoi_no ?? '').trim();
          if (rowEoi !== eoiNo) continue;
          const fromList = readProductDescriptionFromAny(record);
          if (fromList) {
            setSelectedProductDescription(fromList);
            return;
          }
        }
      } catch {
        // Keep fallback N/A when URN details call fails.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [selectedProduct, eoiDetailsDrawerOpen]);

  const filteredUrns = useMemo(() => {
    const hasFilters =
      statusFilter.length > 0 || categoryFilter.length > 0 || !!dateFrom || !!dateTo;
    if (!hasFilters) return urns;

    return urns
      .map((urn) => {
        const eois = urn.eois.filter((p) => {
          const statusOk = statusFilter.length === 0 || statusFilter.includes(getProductStatus(p));
          const categoryName = getCategoryName(p);
          const categoryOk = categoryFilter.length === 0 || categoryFilter.includes(categoryName);
          const d = getDateField(p);
          const fromOk = !dateFrom || (d && new Date(d) >= new Date(dateFrom));
          const toOk = !dateTo || (d && new Date(d) <= new Date(`${dateTo}T23:59:59`));
          return statusOk && categoryOk && fromOk && toOk;
        });
        return { ...urn, eois, totalEoi: eois.length };
      })
      .filter((urn) => urn.eois.length > 0);
  }, [urns, statusFilter, categoryFilter, dateFrom, dateTo]);

  const exportProducts = useMemo(
    () => filteredUrns.flatMap((u) => u.eois),
    [filteredUrns]
  );

  const categoryOptions = Array.from(
    new Set(
      urns
        .flatMap((u) => u.eois)
        .map((p) => getCategoryName(p))
        .filter((name) => name && name !== 'N/A')
    )
  ).sort((a, b) => a.localeCompare(b));

  const toExportRows = (rows: EOIProduct[]): EOIExportRow[] =>
    rows.map((p) => ({
      urnNo: getURNNumber(p),
      eoiNo: getEOINumber(p),
      productName: p.productName || '',
      category: getCategoryName(p),
      units: getManufacturingUnitsCount(p),
      status: getStatusInfo(getProductStatus(p)).label,
    }));

  // Handle page change
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    // Scroll to top when page changes
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Handle items per page change
  const handleItemsPerPageChange = (limit: number) => {
    setItemsPerPage(limit);
    setCurrentPage(1); // Reset to first page when changing items per page
  };

  const countrySelectOptions = useMemo(
    () => countries.map((c) => ({ id: c._id, name: c.name })),
    [countries]
  );

  const isFiltersActive =
    statusFilter.length > 0 ||
    categoryFilter.length > 0 ||
    !!dateFrom ||
    !!dateTo ||
    !!countryIdFilter ||
    !!stateFilter ||
    !!cityFilter;

  const activeFilterCount =
    statusFilter.length +
    categoryFilter.length +
    (dateFrom ? 1 : 0) +
    (dateTo ? 1 : 0) +
    (countryIdFilter ? 1 : 0) +
    (stateFilter ? 1 : 0) +
    (cityFilter ? 1 : 0);

  const appliedFilters = useMemo(
    () => ({
      status: statusFilter,
      category: categoryFilter,
      dateFrom,
      dateTo,
      countryId: countryIdFilter,
      state: stateFilter,
      city: cityFilter,
    }),
    [statusFilter, categoryFilter, dateFrom, dateTo, countryIdFilter, stateFilter, cityFilter]
  );

  const handleClearFilters = () => {
    setDraftSearchTerm('');
    setSearchTerm('');
    setStatusFilter([]);
    setCategoryFilter([]);
    setDateFrom('');
    setDateTo('');
    setCountryIdFilter('');
    setStateFilter('');
    setCityFilter('');
    setCurrentPage(1);
  };

  const totalItems = pagination.totalCount;
  const pageSize = itemsPerPage || 10;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, pagination.page), totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const pageItemCount = filteredUrns.length;

  const totalEoisOnPage = useMemo(
    () => filteredUrns.reduce((sum, u) => sum + (u.totalEoi || u.eois.length), 0),
    [filteredUrns]
  );

  const bannerStats = useMemo(() => {
    const totalEois = urns.reduce((sum, u) => sum + (u.totalEoi || u.eois.length), 0);
    const pendingBatches = urns.filter(
      (u) => resolveUrnDisplayStatus(u, getProductStatus) === 'Pending'
    ).length;
    const activeBatches = urns.filter((u) => {
      const status = resolveUrnDisplayStatus(u, getProductStatus);
      return status === 'Active' || status === 'Certified' || status === 'Submitted';
    }).length;

    return {
      totalBatches: pagination.totalCount || urns.length,
      activeBatches,
      pendingBatches,
      totalEois,
    };
  }, [urns, pagination.totalCount]);

  return (
    <MainLayout>
      <PageLayout>
        <PageBanner
          title="URN Management"
          subtitle="Manage URN batches and EOI product applications. Expand a batch to view individual EOIs."
          breadcrumb={['Home', 'EOI List']}
          stats={[
            {
              id: 'batches',
              label: 'Batches',
              value: String(bannerStats.totalBatches),
              icon: Layers,
            },
            {
              id: 'active',
              label: 'Active',
              value: String(bannerStats.activeBatches),
              icon: CheckCircle2,
            },
            {
              id: 'pending',
              label: 'Pending',
              value: String(bannerStats.pendingBatches),
              icon: Clock,
            },
            {
              id: 'eois',
              label: 'EOIs',
              value: String(bannerStats.totalEois),
              icon: FileText,
            },
          ]}
        />

        <div className={cn(motion.card, 'overflow-hidden')}>
          <div className={ds.table.toolbar}>
            <div className="min-w-0">
              <h2 className={ds.type.sectionTitle}>URN batches</h2>
              <p className={ds.type.caption}>
                {filteredUrns.length} batch{filteredUrns.length === 1 ? '' : 'es'} · {totalEoisOnPage}{' '}
                EOI application{totalEoisOnPage === 1 ? '' : 's'}
                {isFiltersActive ? ' · filtered' : ''}. Expand a row to view EOIs.
              </p>
            </div>

            <ActionBar
              searchValue={draftSearchTerm}
              searchPlaceholder="Search by EOI Number, Product Name, Category Name"
              onSearchChange={setDraftSearchTerm}
              onToggleFilters={() => setFiltersOpen((v) => !v)}
              filtersOpen={filtersOpen}
              filtersActive={isFiltersActive}
              activeFilterCount={activeFilterCount}
              exportDisabled={loading || exportProducts.length === 0}
              exportLoading={exportLoading}
              onExport={() => {
                setExportLoading(true);
                try {
                  exportExcel(toExportRows(exportProducts), `eoi-list-${new Date().toISOString().slice(0, 10)}.xlsx`);
                  toast.success('Exported Excel');
                } finally {
                  setExportLoading(false);
                }
              }}
            />
          </div>

          <FilterPanel
            open={filtersOpen}
            onClose={() => setFiltersOpen(false)}
            categoryOptions={categoryOptions}
            countryOptions={countrySelectOptions}
            countriesLoading={countriesLoading}
            applied={appliedFilters}
            onClear={handleClearFilters}
            onApply={(next) => {
              setSearchTerm(draftSearchTerm.trim());
              setStatusFilter(next.status);
              setCategoryFilter(next.category);
              setDateFrom(next.dateFrom);
              setDateTo(next.dateTo);
              setCountryIdFilter(next.countryId);
              setStateFilter(next.state.trim());
              setCityFilter(next.city.trim());
              setCurrentPage(1);
            }}
          />

          <VendorEoiHierarchy
          urns={filteredUrns}
          listLoading={loading}
          expandedUrnKey={expandedUrnKey}
          eoiSearch={eoiSearch}
          eoiPages={eoiPages}
          onToggleUrn={(urn) => {
            const key = vendorUrnKey(urn);
            setExpandedUrnKey((prev) => (prev === key ? null : key));
          }}
          onEoiSearchChange={(urnKey, value) => {
            setEoiSearch((prev) => ({ ...prev, [urnKey]: value }));
            setEoiPages((prev) => ({ ...prev, [urnKey]: 1 }));
          }}
          onEoiPageChange={(urnKey, page) => {
            setEoiPages((prev) => ({ ...prev, [urnKey]: page }));
          }}
          onView={(p) => {
            setSelectedProduct(p);
            setEoiDetailsDrawerOpen(true);
          }}
          getEOINumber={getEOINumber}
          getCategoryName={getCategoryName}
          formatDate={formatDate}
          getDateField={getDateField}
          getStatusInfo={getStatusInfo}
          getProductStatus={getProductStatus}
          />

          {totalItems > 0 ? (
            <div className={cn(ds.table.footer, 'flex-col gap-2 sm:flex-row sm:justify-between')}>
              <p className={ds.type.caption}>{portalListSummary(startIndex, pageItemCount, totalItems)}</p>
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

      <RightDrawer
        open={eoiDetailsDrawerOpen && !!selectedProduct}
        title="EOI Details"
        desktopWidthPx={560}
        onClose={() => {
          setEoiDetailsDrawerOpen(false);
          setSelectedProduct(null);
        }}
      >
        {selectedProduct ? (
          <div className="space-y-4">
            <div className="space-y-1">
              <label className={labelClassName}>Product Name</label>
              <div className={valueClassName}>{selectedProduct.productName || '—'}</div>
            </div>

            <div className="space-y-1">
              <label className={labelClassName}>Category</label>
              <div className={valueClassName}>{getCategoryName(selectedProduct) || '—'}</div>
            </div>

            <div className="space-y-1">
              <label className={labelClassName}>EOI Number</label>
              <div className={valueClassName}>{getEOINumber(selectedProduct) || '—'}</div>
            </div>

            <div className="space-y-1">
              <label className={labelClassName}>URN Number</label>
              <div className={valueClassName}>{getURNNumber(selectedProduct) || '—'}</div>
            </div>

            <div className="space-y-1">
              <label className={labelClassName}>Status</label>
              <div className={valueClassName}>{getStatusInfo(getProductStatus(selectedProduct)).label}</div>
            </div>

            <div className="space-y-1">
              <label className={labelClassName}>Manufacturing Units</label>
              <div className={valueClassName}>{String(getManufacturingUnitsCount(selectedProduct) ?? '—')}</div>
            </div>

            <div className="space-y-1">
              <label className={labelClassName}>Created On</label>
              <div className={valueClassName}>{formatDateForModal(getDateField(selectedProduct)) || '—'}</div>
            </div>

            <div className="space-y-1">
              <label className={labelClassName}>Product Description</label>
              <div className={valueMultilineClassName}>
                {selectedProductDescription || getProductDetails(selectedProduct) || '—'}
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setEoiDetailsDrawerOpen(false);
                  setSelectedProduct(null);
                }}
                className="h-10 inline-flex items-center justify-center rounded-lg border border-gray-300 bg-white px-6 text-sm font-medium text-gray-800 hover:bg-gray-50 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        ) : null}
      </RightDrawer>
    </MainLayout>
  );
}
