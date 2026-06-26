'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { RotateCcw } from 'lucide-react';
import MainLayout from '@/components/layout/MainLayout';
import { eoiService, type RenewProduct } from '@/services/product.service';
import { vendorService } from '@/services/vendor.service';
import toast from 'react-hot-toast';
import ActionBar from '@/components/eoi-list/ActionBar';
import RenewFilterPanel from '@/components/renew-certification/RenewFilterPanel';
import VendorRenewCertificationHierarchy from '@/components/renew-certification/VendorRenewCertificationHierarchy';
import { Button, PageBanner, PageLayout } from '@/components/ds';
import { PortalPagination } from '@/components/portal/portal-pagination';
import { portalListSummary } from '@/components/portal/portal-table';
import RightDrawer from '@/components/ui/RightDrawer';
import { cn } from '@/lib/cn';
import { ds } from '@/lib/design-system/tokens';
import { motion } from '@/lib/motion';
import { vendorRoute } from '@/lib/publicPath';
import { vendorUrnKey } from '@/lib/vendorEoiHierarchyUtils';
import { getVendorProfileFormValues } from '@/lib/vendorProfile';
import {
  buildRenewManufacturersFromList,
  enrichRenewHierarchyEoiFromUrnDetails,
  getRenewProductDescription,
  getRenewProductManufacturingUnits,
  getRenewProductManufacturingUnitsFromUrnItem,
  type RenewHierarchyEoi,
} from '@/lib/vendorRenewProductsHierarchy';
import { getCertifiedProductDetailsFromUrnItem } from '@/lib/vendorCertifiedProducts';
import type { RenewListResult, UrnProductDetailsResponseItem } from '@/services/product.service';

const ITEMS_PER_PAGE = 10;

function getCategoryName(product: RenewProduct): string {
  if (product.category?.categoryName) return product.category.categoryName;
  if (product.category?.name) return product.category.name;
  if (product.category?.category_name) return product.category.category_name;
  if (product.categoryName) return product.categoryName;
  if (product.category_name) return product.category_name;
  return 'N/A';
}

function getEDINumber(product: RenewProduct): string {
  return product.eoi_no || product.eoiNo || product.eoiNumber || product.ediNo || 'N/A';
}

function getProductName(product: RenewProduct): string {
  return product.product_name || product.productName || 'N/A';
}

function formatDateForModal(dateString: string): string {
  if (!dateString) return 'N/A';
  try {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  } catch {
    return dateString;
  }
}

function getValidTillDate(product: RenewProduct): string {
  return product.validtill_date || product.validTillDate || '';
}

function readProductUrn(product: RenewProduct): string {
  return String(product.urn_no ?? product.urnNo ?? product.urnNumber ?? '').trim();
}

export default function RenewCertificationPage() {
  const router = useRouter();
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [listResult, setListResult] = useState<RenewListResult | null>(null);
  const [vendorName, setVendorName] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [draftSearchTerm, setDraftSearchTerm] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string[]>([]);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [expandedUrnKey, setExpandedUrnKey] = useState<string | null>(null);
  const [eoiSearch, setEoiSearch] = useState<Record<string, string>>({});
  const [eoiPages, setEoiPages] = useState<Record<string, number>>({});
  const [selectedProduct, setSelectedProduct] = useState<RenewProduct | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [urnDetailsByUrn, setUrnDetailsByUrn] = useState<
    Record<string, UrnProductDetailsResponseItem>
  >({});
  const [drawerView, setDrawerView] = useState<{
    description: string;
    units: number | null;
    loading: boolean;
  }>({ description: '', units: null, loading: false });

  const isFiltersActive = categoryFilter.length > 0 || !!dateFrom || !!dateTo;
  const hasSearchOrFilters = !!searchTerm.trim() || isFiltersActive;

  const labelClassName = 'block text-sm font-medium text-gray-700';
  const valueClassName =
    'h-10 min-h-10 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 flex items-center';
  const valueMultilineClassName =
    'min-h-10 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 whitespace-pre-wrap';

  const loadRenewList = useCallback(async () => {
    setListLoading(true);
    setListError(null);
    try {
      const result = await eoiService.getRenewList();
      setListResult(result);
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } }; message?: string };
      const message =
        err.response?.data?.message || err.message || 'Failed to load products eligible for renewal';
      setListError(message);
      setListResult(null);
      toast.error(message);
    } finally {
      setListLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRenewList();
    void (async () => {
      try {
        const profile = await vendorService.getProfile();
        const values = getVendorProfileFormValues(profile);
        setVendorName(values.companyName || values.contactName || '');
      } catch {
        setVendorName('');
      }
    })();
  }, [loadRenewList]);

  const manufacturers = useMemo(
    () => buildRenewManufacturersFromList(listResult ?? { urns: [], products: [], grouped: false }, vendorName),
    [listResult, vendorName]
  );

  const manufacturersWithDetails = useMemo(
    () =>
      manufacturers.map((mfr) => ({
        ...mfr,
        urns: mfr.urns.map((urn) => {
          const details = urnDetailsByUrn[urn.urn];
          if (!details) return urn;
          return {
            ...urn,
            eois: urn.eois.map((eoi) => enrichRenewHierarchyEoiFromUrnDetails(eoi, details)),
          };
        }),
      })),
    [manufacturers, urnDetailsByUrn]
  );

  useEffect(() => {
    if (!expandedUrnKey) return;
    const urn = expandedUrnKey.trim();
    if (!urn || urnDetailsByUrn[urn]) return;

    let cancelled = false;
    void (async () => {
      try {
        const { item } = await eoiService.getUrnDetails(urn);
        if (cancelled || !item) return;
        setUrnDetailsByUrn((prev) => ({ ...prev, [urn]: item }));
      } catch {
        // List still works with renew-list row data when details fetch fails.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [expandedUrnKey, urnDetailsByUrn]);

  useEffect(() => {
    if (!drawerOpen || !selectedProduct) {
      setDrawerView({ description: '', units: null, loading: false });
      return;
    }

    const urn = readProductUrn(selectedProduct);
    const eoiNo = getEDINumber(selectedProduct);
    const description = getRenewProductDescription(selectedProduct);
    const units = getRenewProductManufacturingUnits(selectedProduct);

    const applyFromUrnItem = (item: UrnProductDetailsResponseItem | null | undefined) => {
      const resolvedDescription =
        description || getCertifiedProductDetailsFromUrnItem(item, eoiNo !== 'N/A' ? eoiNo : undefined);
      const resolvedUnits =
        units > 0
          ? units
          : getRenewProductManufacturingUnitsFromUrnItem(item, eoiNo !== 'N/A' ? eoiNo : undefined);
      setDrawerView({
        description: resolvedDescription,
        units: resolvedUnits > 0 ? resolvedUnits : null,
        loading: false,
      });
    };

    if (description && units > 0) {
      setDrawerView({ description, units, loading: false });
      return;
    }

    const cached = urn ? urnDetailsByUrn[urn] : undefined;
    if (cached) {
      applyFromUrnItem(cached);
      return;
    }

    if (!urn) {
      setDrawerView({
        description,
        units: units > 0 ? units : null,
        loading: false,
      });
      return;
    }

    let cancelled = false;
    setDrawerView({
      description,
      units: units > 0 ? units : null,
      loading: true,
    });
    void (async () => {
      try {
        const { item } = await eoiService.getUrnDetails(urn);
        if (cancelled) return;
        if (item) {
          setUrnDetailsByUrn((prev) => ({ ...prev, [urn]: item }));
        }
        applyFromUrnItem(item);
      } catch {
        if (!cancelled) {
          setDrawerView({
            description,
            units: units > 0 ? units : null,
            loading: false,
          });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [drawerOpen, selectedProduct, urnDetailsByUrn]);

  const filteredManufacturers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const hasDateFilter = !!dateFrom || !!dateTo;
    const hasCategoryFilter = categoryFilter.length > 0;

    return manufacturersWithDetails
      .map((mfr) => {
        const urns = mfr.urns
          .map((urn) => {
            const urnMatch = q && urn.urn.toLowerCase().includes(q);
            const eois = urn.eois.filter((eoi) => {
              const raw = eoi.raw;
              const productDate = String(
                raw.created_date || raw.createdAt || raw.addedOn || ''
              );
              const categoryName = eoi.category;
              const matchSearch =
                !q ||
                urnMatch ||
                eoi.eoiNumber.toLowerCase().includes(q) ||
                eoi.productName.toLowerCase().includes(q) ||
                categoryName.toLowerCase().includes(q);
              const matchCategory =
                !hasCategoryFilter || categoryFilter.includes(categoryName);
              const matchFrom =
                !dateFrom || (productDate && new Date(productDate) >= new Date(dateFrom));
              const matchTo =
                !dateTo || (productDate && new Date(productDate) <= new Date(`${dateTo}T23:59:59`));
              return matchSearch && matchCategory && matchFrom && matchTo;
            });
            if (eois.length === 0) return null;
            return { ...urn, eois, totalEoi: eois.length };
          })
          .filter((u): u is NonNullable<typeof u> => u != null);

        if (urns.length === 0) return null;
        return {
          ...mfr,
          urns,
          totalUrns: urns.length,
          totalEois: urns.reduce((sum, u) => sum + u.eois.length, 0),
        };
      })
      .filter((m): m is NonNullable<typeof m> => m != null);
  }, [manufacturersWithDetails, searchTerm, categoryFilter, dateFrom, dateTo]);

  const urnsForPage = filteredManufacturers[0]?.urns ?? [];
  const totalItems = urnsForPage.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / ITEMS_PER_PAGE));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (safePage - 1) * ITEMS_PER_PAGE;
  const pageItemCount = Math.min(ITEMS_PER_PAGE, Math.max(0, totalItems - startIndex));
  const paginatedUrns = useMemo(
    () => urnsForPage.slice(startIndex, startIndex + ITEMS_PER_PAGE),
    [urnsForPage, startIndex]
  );

  const categoryOptions = useMemo(
    () =>
      Array.from(
        new Set(
          (listResult?.products ?? [])
            .map((p) => getCategoryName(p))
            .filter((name) => name && name !== 'N/A')
        )
      ).sort((a, b) => a.localeCompare(b)),
    [listResult]
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, categoryFilter, dateFrom, dateTo]);

  const handleToggleUrn = (urn: string) => {
    const key = vendorUrnKey(urn);
    setExpandedUrnKey((prev) => (prev === key ? null : key));
  };

  const handleViewEoi = (eoi: RenewHierarchyEoi) => {
    setSelectedProduct(eoi.raw);
    setDrawerOpen(true);
  };

  const handleContinueRenewal = (urn: string) => {
    if (!urn.trim()) {
      toast.error('URN is missing for this product');
      return;
    }
    router.push(vendorRoute(`/renew-process/${encodeURIComponent(urn)}/quick-view`));
  };

  const handleExport = async () => {
    const rows = filteredManufacturers.flatMap((mfr) =>
      mfr.urns.flatMap((urn) =>
        urn.eois.map((eoi) => ({
          URN: urn.urn,
          'EOI No': eoi.eoiNumber,
          'Product Name': eoi.productName,
          Category: eoi.category,
          Units: eoi.units,
          'Valid Till': eoi.validTill,
          Status: eoi.status,
        }))
      )
    );
    if (rows.length === 0) {
      toast.error('No rows available for export.');
      return;
    }
    const XLSX = await import('xlsx');
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Renew Certification');
    XLSX.writeFile(wb, `renew-certification-${new Date().toISOString().slice(0, 10)}.xlsx`);
    toast.success('Exported Excel');
  };

  const handleClearFilters = () => {
    setDraftSearchTerm('');
    setSearchTerm('');
    setCategoryFilter([]);
    setDateFrom('');
    setDateTo('');
    setCurrentPage(1);
  };

  const appliedRenewFilters = useMemo(
    () => ({ category: categoryFilter, dateFrom, dateTo }),
    [categoryFilter, dateFrom, dateTo]
  );

  const activeFilterCount =
    categoryFilter.length + (dateFrom ? 1 : 0) + (dateTo ? 1 : 0);

  return (
    <MainLayout>
      <PageLayout>
        <PageBanner
          title="Renew Certification"
          subtitle="Renew certified products before they expire to maintain GreenPro compliance."
          breadcrumb={['Home', 'Renew Certification']}
        />

        <div className={cn(motion.card, 'overflow-hidden')}>
          <div className={ds.table.toolbar}>
            <div className="min-w-0">
              <h2 className={ds.type.sectionTitle}>Eligible products</h2>
              <p className={ds.type.caption}>
                {totalItems} URN{totalItems === 1 ? '' : 's'}
                {hasSearchOrFilters ? ' · filtered' : ''}. Expand a URN to browse products eligible
                for renewal.
              </p>
            </div>

            <ActionBar
              searchValue={draftSearchTerm}
              searchPlaceholder="Search URN, EOI, or product name"
              onSearchChange={setDraftSearchTerm}
              onToggleFilters={() => setFiltersOpen((v) => !v)}
              filtersOpen={filtersOpen}
              filtersActive={isFiltersActive}
              activeFilterCount={activeFilterCount}
              exportDisabled={listLoading || totalItems === 0}
              exportLoading={false}
              onExport={() => void handleExport()}
            />
          </div>

          <RenewFilterPanel
            open={filtersOpen}
            onClose={() => setFiltersOpen(false)}
            categoryOptions={categoryOptions}
            applied={appliedRenewFilters}
            onClear={handleClearFilters}
            onApply={(next) => {
              setSearchTerm(draftSearchTerm.trim());
              setCategoryFilter(next.category);
              setDateFrom(next.dateFrom);
              setDateTo(next.dateTo);
              setCurrentPage(1);
            }}
          />

          {listLoading ? (
            <p className={cn(ds.table.empty, 'py-14')}>Loading products eligible for renewal…</p>
          ) : listError ? (
            <p className={cn(ds.table.empty, 'py-14 text-destructive')}>{listError}</p>
          ) : totalItems === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
              <div className="grid h-12 w-12 place-items-center rounded-full bg-primary-soft text-primary">
                <RotateCcw className="h-5 w-5" aria-hidden />
              </div>
              <h2 className="mt-4 text-base font-semibold tracking-tight text-foreground">
                No products eligible for renewal
              </h2>
              <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
                {hasSearchOrFilters
                  ? 'No products match your search or filters. Try adjusting them or check back later.'
                  : 'When a certified product approaches its expiry, it will appear here so you can renew it.'}
              </p>
              {hasSearchOrFilters ? (
                <div className="mt-4">
                  <Button variant="outline" size="sm" onClick={handleClearFilters}>
                    Clear filters
                  </Button>
                </div>
              ) : null}
            </div>
          ) : (
            <>
              <VendorRenewCertificationHierarchy
                urns={paginatedUrns}
                expandedUrnKey={expandedUrnKey}
                eoiSearch={eoiSearch}
                eoiPages={eoiPages}
                onToggleUrn={handleToggleUrn}
                onEoiSearchChange={(urnKey, value) =>
                  setEoiSearch((prev) => ({ ...prev, [urnKey]: value }))
                }
                onEoiPageChange={(urnKey, page) =>
                  setEoiPages((prev) => ({ ...prev, [urnKey]: page }))
                }
                onContinueRenewal={handleContinueRenewal}
                onViewEoi={(eoi) => handleViewEoi(eoi)}
              />

              <div
                className={cn(
                  ds.table.footer,
                  'flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'
                )}
              >
                <p className={ds.type.micro}>
                  {portalListSummary(startIndex, pageItemCount, totalItems)}
                </p>
                <PortalPagination
                  currentPage={safePage}
                  totalPages={totalPages}
                  onPageChange={(page) => {
                    setCurrentPage(page);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  disabled={listLoading}
                />
              </div>
            </>
          )}
        </div>

      <RightDrawer
        open={drawerOpen && !!selectedProduct}
        title="Product Details"
        desktopWidthPx={560}
        onClose={() => {
          setDrawerOpen(false);
          setSelectedProduct(null);
        }}
      >
        {selectedProduct ? (
          <div className="space-y-4">
            <div className="space-y-1">
              <label className={labelClassName}>Product Name</label>
              <div className={valueClassName}>{getProductName(selectedProduct) || '—'}</div>
            </div>
            <div className="space-y-1">
              <label className={labelClassName}>Category</label>
              <div className={valueClassName}>{getCategoryName(selectedProduct) || '—'}</div>
            </div>
            <div className="space-y-1">
              <label className={labelClassName}>EOI Number</label>
              <div className={valueClassName}>{getEDINumber(selectedProduct) || '—'}</div>
            </div>
            <div className="space-y-1">
              <label className={labelClassName}>Valid Till</label>
              <div className={valueClassName}>
                {getValidTillDate(selectedProduct)
                  ? formatDateForModal(getValidTillDate(selectedProduct))
                  : '—'}
              </div>
            </div>
            <div className="space-y-1">
              <label className={labelClassName}>Manufacturing Units</label>
              <div className={valueClassName}>
                {drawerView.loading
                  ? 'Loading…'
                  : drawerView.units != null && drawerView.units > 0
                    ? String(drawerView.units)
                    : getRenewProductManufacturingUnits(selectedProduct) > 0
                      ? String(getRenewProductManufacturingUnits(selectedProduct))
                      : '—'}
              </div>
            </div>
            <div className="space-y-1">
              <label className={labelClassName}>Product Description</label>
              <div className={valueMultilineClassName}>
                {drawerView.loading
                  ? 'Loading…'
                  : drawerView.description ||
                    getRenewProductDescription(selectedProduct) ||
                    '—'}
              </div>
            </div>
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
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
      </PageLayout>
    </MainLayout>
  );
}
