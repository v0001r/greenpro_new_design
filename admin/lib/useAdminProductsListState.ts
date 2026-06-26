"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import axios from "axios";
import { toast } from "@/lib/toast";
import { api } from "@/lib/api";
import { formatApiError } from "@/lib/formatApiError";
import type { MultiSelectFilterOption } from "@/components/ui/filters/MultiSelectFilter";
import {
  type CertifiedListFilters,
  EMPTY_CERTIFIED_LIST_FILTERS,
  buildCertifiedListPayload,
  fetchCertifiedProductsFilterOptions,
  filterManufacturersByCertifiedValidTillDate,
  hasActiveCertifiedFilters,
  parseCertifiedFiltersFromSearchParams,
  serializeCertifiedFiltersToSearchParams,
} from "@/lib/certifiedProductsListFilters";
import { fetchCountriesList } from "@/lib/geographyApi";
import {
  type AdminProductsListResponse,
  type UncertifiedEoi,
  type UncertifiedManufacturer,
  type UncertifiedUrn,
  type UncertifiedUrnStatus,
  applyExpiredListStatusLabels,
  parseAdminProductsListResponse,
  urnExpandKey,
} from "@/lib/adminProductsList";
import { appendAdminProductsDateRange } from "@/lib/adminProductsListFilters";
import { resetAdminListSearchAfterAction } from "@/lib/resetAdminListSearchAfterAction";
import {
  removeExpiredReactivatedProductsFromManufacturers,
  type ExpiredReactivateRemovalScope,
} from "@/lib/expiredReactivateList";
import {
  applyCertifiedProductEditToManufacturers,
  type CertifiedProductListEditPatch,
} from "@/lib/certifiedProductListPatch";

export const ITEMS_PER_PAGE = 10;
/** Max `limit` for list/export so one request can return the full filtered dataset (backend may cap lower). */
export const ADMIN_PRODUCTS_EXPORT_LIMIT_CAP = 50_000;

export type AdminProductsTabSegment = "un-certified" | "certified" | "rejected" | "expired";

export type UseAdminProductsListOptions = {
  /** API `status` array for POST /api/admin/products/list */
  apiStatus: number[];
  loadErrorMessage: string;
  urnDetailsSegment: AdminProductsTabSegment;
  /** Client-side URN status filter (un-certified); omit for other tabs */
  enableUrnStatusFilter?: boolean;
  /** Enable certified-only backend filters + sort controls. */
  enableCertifiedFilters?: boolean;
};

export function useAdminProductsListState({
  apiStatus,
  loadErrorMessage,
  urnDetailsSegment,
  enableUrnStatusFilter = false,
  enableCertifiedFilters = false,
}: UseAdminProductsListOptions) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [manufacturers, setManufacturers] = useState<UncertifiedManufacturer[]>([]);
  const [total, setTotal] = useState(0);
  const [listLoading, setListLoading] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [searchDebounced, setSearchDebounced] = useState("");
  const [statusFilter, setStatusFilter] = useState<UncertifiedUrnStatus[]>([]);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [certifiedFilters, setCertifiedFilters] = useState<CertifiedListFilters>(
    EMPTY_CERTIFIED_LIST_FILTERS
  );
  const [certifiedFilterOptions, setCertifiedFilterOptions] = useState<{
    categoryOptions: MultiSelectFilterOption[];
    manufacturerOptions: MultiSelectFilterOption[];
  }>({
    categoryOptions: [],
    manufacturerOptions: [],
  });
  const [certifiedFilterOptionsLoading, setCertifiedFilterOptionsLoading] = useState(false);
  const [countryOptions, setCountryOptions] = useState<MultiSelectFilterOption[]>([]);
  /** Drives state/city dropdown options while editing filters (may differ until Search is clicked). */
  const [certifiedFilterOptionsCountryId, setCertifiedFilterOptionsCountryId] = useState("");
  const [expandedManufacturerId, setExpandedManufacturerId] = useState<string | null>(null);
  const [expandedUrnKey, setExpandedUrnKey] = useState<string | null>(null);
  const [viewEoi, setViewEoi] = useState<(UncertifiedEoi & { urn: string; manufacturerName?: string }) | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [eoiPages, setEoiPages] = useState<Record<string, number>>({});
  const [eoiSearch, setEoiSearch] = useState<Record<string, string>>({});
  const requestAbortRef = useRef<AbortController | null>(null);
  const didInitFromQueryRef = useRef(false);
  const didInitPageResetRef = useRef(false);

  useEffect(() => {
    const t = window.setTimeout(() => setSearchDebounced(search.trim()), 400);
    return () => window.clearTimeout(t);
  }, [search]);

  useEffect(() => {
    if (didInitFromQueryRef.current) return;
    didInitFromQueryRef.current = true;
    const qp = searchParams;
    if (!qp) return;
    setCurrentPage(Math.max(1, Number(qp.get("page") || "1") || 1));
    setSearch(qp.get("search") || "");
    if (enableCertifiedFilters) {
      setCertifiedFilters(parseCertifiedFiltersFromSearchParams(qp));
    }
  }, [searchParams, enableCertifiedFilters]);

  useEffect(() => {
    if (!didInitFromQueryRef.current) return;
    const params = new URLSearchParams();
    if (currentPage > 1) params.set("page", String(currentPage));
    if (searchDebounced) params.set("search", searchDebounced);
    if (enableCertifiedFilters) {
      serializeCertifiedFiltersToSearchParams(certifiedFilters, params);
    }
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [pathname, router, currentPage, searchDebounced, enableCertifiedFilters, certifiedFilters]);

  useEffect(() => {
    if (!didInitPageResetRef.current) {
      didInitPageResetRef.current = true;
      return;
    }
    setCurrentPage(1);
  }, [searchDebounced, fromDate, toDate, certifiedFilters]);

  const loadCertifiedFilterOptions = useCallback(async (countryId?: string) => {
    if (!enableCertifiedFilters) return;
    setCertifiedFilterOptionsLoading(true);
    try {
      const options = await fetchCertifiedProductsFilterOptions(countryId);
      setCertifiedFilterOptions(options);
    } catch (e) {
      const msg = axios.isAxiosError(e)
        ? formatApiError(e)
        : e instanceof Error
          ? e.message
          : "Failed to load filter options";
      toast.error(msg);
    } finally {
      setCertifiedFilterOptionsLoading(false);
    }
  }, [enableCertifiedFilters]);

  useEffect(() => {
    if (!enableCertifiedFilters) return;
    void (async () => {
      try {
        const countries = await fetchCountriesList();
        setCountryOptions(
          countries
            .map((c) => ({ value: c._id, label: c.name }))
            .sort((a, b) => a.label.localeCompare(b.label))
        );
      } catch (e) {
        const msg = axios.isAxiosError(e)
          ? formatApiError(e)
          : e instanceof Error
            ? e.message
            : "Failed to load countries";
        toast.error(msg);
      }
    })();
  }, [enableCertifiedFilters]);

  useEffect(() => {
    if (!enableCertifiedFilters) return;
    setCertifiedFilterOptionsCountryId(certifiedFilters.countryId);
  }, [enableCertifiedFilters, certifiedFilters.countryId]);

  useEffect(() => {
    if (!enableCertifiedFilters) return;
    void loadCertifiedFilterOptions(certifiedFilterOptionsCountryId || undefined);
  }, [enableCertifiedFilters, certifiedFilterOptionsCountryId, loadCertifiedFilterOptions]);

  const previewCertifiedFilterCountry = useCallback((countryId: string) => {
    setCertifiedFilterOptionsCountryId(countryId);
  }, []);

  const applyCertifiedFilters = useCallback((filters: CertifiedListFilters) => {
    setCertifiedFilters(filters);
    setCertifiedFilterOptionsCountryId(filters.countryId);
    setCurrentPage(1);
  }, []);

  const resetCertifiedFilters = useCallback(() => {
    setCertifiedFilters(EMPTY_CERTIFIED_LIST_FILTERS);
    setCertifiedFilterOptionsCountryId("");
    setCurrentPage(1);
  }, []);

  const buildRequestPayload = useCallback(
    (page: number, limit: number) => {
      if (enableCertifiedFilters) {
        return buildCertifiedListPayload(
          certifiedFilters,
          page,
          limit,
          searchDebounced
        );
      }
      const payload: Record<string, unknown> = { status: apiStatus, page, limit };
      payload.product_type = 0;
      if (searchDebounced) payload.search = searchDebounced;
      payload.sortBy = "createdAt";
      payload.sortOrder = "desc";
      appendAdminProductsDateRange(payload, fromDate, toDate);
      return payload;
    },
    [apiStatus, enableCertifiedFilters, searchDebounced, fromDate, toDate, certifiedFilters]
  );

  const loadManufacturers = useCallback(async (opts?: { searchOverride?: string; pageOverride?: number }) => {
    requestAbortRef.current?.abort();
    const controller = new AbortController();
    requestAbortRef.current = controller;
    setListLoading(true);
    setListError(null);
    try {
      const page = opts?.pageOverride ?? currentPage;
      const payload = buildRequestPayload(page, ITEMS_PER_PAGE);
      if (opts?.searchOverride !== undefined) {
        if (enableCertifiedFilters) {
          Object.assign(
            payload,
            buildCertifiedListPayload(certifiedFilters, page, ITEMS_PER_PAGE, opts.searchOverride)
          );
        } else if (opts.searchOverride) {
          payload.search = opts.searchOverride;
        } else {
          delete payload.search;
        }
      }
      const { data } = await api.post<AdminProductsListResponse>("/api/admin/products/list", payload, {
        signal: controller.signal,
      });
      if (data?.success === false) {
        throw new Error(data.message || "Failed to load products");
      }
      const parsed = parseAdminProductsListResponse(data);
      const manufacturers =
        urnDetailsSegment === "expired"
          ? applyExpiredListStatusLabels(parsed.manufacturers)
          : parsed.manufacturers;
      setManufacturers(manufacturers);
      setTotal(parsed.total);
    } catch (e) {
      if (axios.isCancel(e) || (e as { name?: string })?.name === "CanceledError") {
        return;
      }
      const msg = axios.isAxiosError(e)
        ? formatApiError(e)
        : e instanceof Error
          ? e.message
          : loadErrorMessage;
      setManufacturers([]);
      setTotal(0);
      setListError(msg);
      toast.error(msg);
    } finally {
      setListLoading(false);
    }
  }, [
    buildRequestPayload,
    certifiedFilters,
    currentPage,
    enableCertifiedFilters,
    loadErrorMessage,
    urnDetailsSegment,
  ]);

  useEffect(() => {
    void loadManufacturers();
  }, [loadManufacturers]);

  useEffect(() => {
    return () => requestAbortRef.current?.abort();
  }, []);

  const totalPages = Math.max(1, Math.ceil(total / ITEMS_PER_PAGE));
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;

  const filteredManufacturers = useMemo(() => {
    const fromTs = fromDate ? new Date(fromDate).getTime() : 0;
    const toEndTs = toDate
      ? (() => {
          const d = new Date(toDate);
          d.setHours(23, 59, 59, 999);
          return d.getTime();
        })()
      : 0;

    const filtered = manufacturers
      .map((mfr) => {
        const urns = mfr.urns.filter((row) => {
          if (enableUrnStatusFilter && statusFilter.length > 0 && !statusFilter.includes(row.status)) {
            return false;
          }
          const t = new Date(row.createdDateIso).getTime();
          if (fromDate && Number.isFinite(t) && t < fromTs) return false;
          if (toDate && Number.isFinite(t) && t > toEndTs) return false;
          return true;
        });
        const totalEois = urns.reduce((sum, u) => sum + u.eois.length, 0);
        return { ...mfr, urns, totalUrns: urns.length, totalEois };
      })
      .filter((mfr) => mfr.urns.length > 0);

    if (enableCertifiedFilters && certifiedFilters.validTillDate.trim()) {
      return filterManufacturersByCertifiedValidTillDate(
        filtered,
        certifiedFilters.validTillDate
      );
    }

    return filtered;
  }, [manufacturers, statusFilter, fromDate, toDate, enableUrnStatusFilter, enableCertifiedFilters, certifiedFilters.validTillDate]);

  const toggleManufacturer = (manufacturerId: string) => {
    setExpandedManufacturerId((prev) => {
      const next = prev === manufacturerId ? null : manufacturerId;
      if (next !== manufacturerId) setExpandedUrnKey(null);
      return next;
    });
  };

  const toggleUrn = (manufacturerId: string, urn: string) => {
    const key = urnExpandKey(manufacturerId, urn);
    setExpandedManufacturerId(manufacturerId);
    setExpandedUrnKey((prev) => (prev === key ? null : key));
  };

  const navigateToDetails = (urn: string) => {
    router.push(`/dashboard/products/${urnDetailsSegment}/urn/${encodeURIComponent(urn)}`);
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setCurrentPage(1);
  };

  const resetSearchAfterListMutation = useCallback(async () => {
    await resetAdminListSearchAfterAction(
      {
        search: [search, searchDebounced],
        setSearch: (value) => {
          setSearch(value);
          setSearchDebounced(value);
        },
        setCurrentPage,
      },
      async ({ cleared }) => {
        await loadManufacturers(cleared ? { searchOverride: "", pageOverride: 1 } : undefined);
      }
    );
  }, [loadManufacturers, search, searchDebounced]);

  const applyExpiredReactivateRemoval = useCallback((scope: ExpiredReactivateRemovalScope) => {
    setManufacturers((prev) =>
      removeExpiredReactivatedProductsFromManufacturers(prev, scope).manufacturers
    );
  }, []);

  const applyCertifiedProductEdit = useCallback((patch: CertifiedProductListEditPatch) => {
    setManufacturers((prev) => applyCertifiedProductEditToManufacturers(prev, patch));
  }, []);

  return {
    manufacturers: filteredManufacturers,
    total,
    listLoading,
    listError,
    search,
    setSearch: handleSearchChange,
    statusFilter,
    setStatusFilter,
    fromDate,
    setFromDate,
    toDate,
    setToDate,
    certifiedFilters,
    applyCertifiedFilters,
    previewCertifiedFilterCountry,
    resetCertifiedFilters,
    hasActiveCertifiedFilters: hasActiveCertifiedFilters(certifiedFilters),
    certifiedFilterOptions,
    certifiedFilterOptionsLoading,
    countryOptions,
    expandedManufacturerId,
    expandedUrnKey,
    viewEoi,
    setViewEoi,
    currentPage,
    setCurrentPage,
    eoiPages,
    setEoiPages,
    eoiSearch,
    setEoiSearch,
    totalPages,
    startIndex,
    toggleManufacturer,
    toggleUrn,
    navigateToDetails,
    loadManufacturers,
    buildRequestPayload,
    resetSearchAfterListMutation,
    applyExpiredReactivateRemoval,
    applyCertifiedProductEdit,
  };
}

export type { UncertifiedEoi, UncertifiedManufacturer, UncertifiedUrn };
export type { CertifiedListFilters } from "@/lib/certifiedProductsListFilters";
