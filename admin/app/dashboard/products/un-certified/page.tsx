"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Download, Plus, X } from "lucide-react";
import UnCertifiedProductsHierarchy from "@/components/products/uncertified/UnCertifiedProductsHierarchy";
import { PortalListPage } from "@/components/portal/portal-list-page";
import { PortalPage } from "@/components/portal/portal-page";
import { AdminFilterShell } from "@/components/filters/AdminFilterShell";
import { FilterField, FilterGrid } from "@/components/ds/filter-panel";
import {
  type AdminProductsListResponse,
  type UncertifiedEoi,
  type UncertifiedManufacturer,
  type UncertifiedUrn,
  parseAdminProductsListResponse,
  urnExpandKey,
} from "@/lib/adminProductsList";
import { ConfirmActionModal } from "@/components/ui/ConfirmActionModal";
import { useRouter } from "next/navigation";
import { MultiSelectFilter } from "@/components/ui/filters/MultiSelectFilter";
import axios from "axios";
import { api } from "@/lib/api";
import { formatApiError } from "@/lib/formatApiError";
import { toast } from "@/lib/toast";
import {
  getProductNameValidationError,
  normalizeProductNameForSubmit,
  sanitizeProductNameInput,
} from "@/lib/productNameValidation";
import {
  getProductDescriptionValidationError,
  normalizeProductDescriptionForSubmit,
  sanitizeProductDescriptionInput,
} from "@/lib/productDescriptionValidation";
import { isValidMongoObjectId } from "@/lib/productMongoId";
import { buildAdminUpdateEoiBody } from "@/lib/uncertifiedProductWorkflow";
import AdminProductsEoiEditDrawer from "@/components/products/AdminProductsEoiEditDrawer";
import AdminProductsEoiViewModal from "@/components/products/AdminProductsEoiViewModal";
import { SingleSelectDropdown } from "@/components/ui/filters/SingleSelectDropdown";
import { fetchActiveProductCategoryOptions } from "@/lib/activeProductCategoryOptions";
import { fetchSectorMultiselectOptions } from "@/lib/fetchSectorMultiselectOptions";
import { fetchCountriesList } from "@/lib/geographyApi";
import { ensureAdminExportHasData, isAdminNoDataToExportMessage } from "@/lib/adminExportToast";
import {
  appendAdminProductsDateRange,
  mirrorAdminProductsFilterKeysForApi,
  uncertifiedUrnStatusLabelsForApi,
  type UncertifiedProductsUrnFilter,
} from "@/lib/adminProductsListFilters";
import {
  downloadUncertifiedProductsFilteredExportXlsx,
  fetchAllUncertifiedManufacturersForExport,
  filterAndCountUncertifiedProductsForExport,
} from "@/lib/uncertifiedProductsClientExport";
import {
  countUncertifiedExportRows,
  filterUncertifiedManufacturersForDisplay,
} from "@/lib/uncertifiedProductsListClientFilter";
import { resetAdminListSearchAfterAction } from "@/lib/resetAdminListSearchAfterAction";
import {
  categoryChangeConfirmMessage,
  isAdminCategoryChangeApiErrorMessage,
  isEoiCategoryChanged,
  parseCategoryChangeFromUpdateResponse,
  patchManufacturersAfterUrnCategorySync,
} from "@/lib/productCategoryChange";
import { softDeleteEoiProduct } from "@/lib/products/eoiSoftDelete.service";

type EOI = UncertifiedEoi;
type URNRecord = UncertifiedUrn;

type ApiMutationResponse = {
  success?: boolean;
  status?: string;
  message?: string;
  data?: unknown;
};

/** Swagger: PUT /product-registration/{id} — update product name, description, and optional category. */
const UPDATE_PRODUCT_REGISTRATION_PATH = "/product-registration";

function isApiMutationSuccess(data: ApiMutationResponse | undefined): boolean {
  if (!data) return true;
  if (data.success === false) return false;
  if (typeof data.status === "string" && data.status.toLowerCase() !== "success") return false;
  return true;
}

const ITEMS_PER_PAGE = 10;

const URN_STATUS_OPTIONS: { value: UncertifiedProductsUrnFilter; label: string }[] = [
  { value: "Pending", label: "Pending" },
  { value: "Submitted", label: "Submitted" },
];

function isUncertifiedUrnFilter(v: string): v is UncertifiedProductsUrnFilter {
  return v === "Pending" || v === "Submitted";
}

export default function UnCertifiedProductsPage() {
  const router = useRouter();
  const [manufacturers, setManufacturers] = useState<UncertifiedManufacturer[]>([]);
  const [total, setTotal] = useState(0);
  const [listLoading, setListLoading] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<UncertifiedProductsUrnFilter[]>([]);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [expandedManufacturerId, setExpandedManufacturerId] = useState<string | null>(null);
  const [expandedUrnKey, setExpandedUrnKey] = useState<string | null>(null);
  const [viewEoi, setViewEoi] = useState<(EOI & { urn: string; manufacturerName?: string }) | null>(null);
  const [editEoi, setEditEoi] = useState<(EOI & { urn: string }) | null>(null);
  const [deleteEoi, setDeleteEoi] = useState<(EOI & { urn: string }) | null>(null);
  const [deletingEoi, setDeletingEoi] = useState(false);
  const [editProductName, setEditProductName] = useState("");
  const [editProductDetails, setEditProductDetails] = useState("");
  const [editProductCategoryId, setEditProductCategoryId] = useState("");
  const [eoiEditCategoryOptions, setEoiEditCategoryOptions] = useState<
    { value: string; label: string; rawMaterialForms?: string }[]
  >([]);
  const [eoiCategoryOptionsLoading, setEoiCategoryOptionsLoading] = useState(false);
  const [editProductNameError, setEditProductNameError] = useState<string | null>(null);
  const [editProductDetailsError, setEditProductDetailsError] = useState<string | null>(null);
  const [editProductCategoryError, setEditProductCategoryError] = useState<string | null>(null);
  const [editOriginalCategoryId, setEditOriginalCategoryId] = useState("");
  const [categoryChangeConfirmOpen, setCategoryChangeConfirmOpen] = useState(false);
  const [savingEoi, setSavingEoi] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [eoiPages, setEoiPages] = useState<Record<string, number>>({});
  const [eoiSearch, setEoiSearch] = useState<Record<string, string>>({});
  const [urnFiltersOpen, setUrnFiltersOpen] = useState(false);
  /** Draft values inside the filters popover; applied to the table only on Apply. */
  const [statusFilterDraft, setStatusFilterDraft] = useState<UncertifiedProductsUrnFilter[]>([]);
  const [fromDateDraft, setFromDateDraft] = useState("");
  const [toDateDraft, setToDateDraft] = useState("");
  const [categoryFilterIds, setCategoryFilterIds] = useState<string[]>([]);
  const [sectorFilterIds, setSectorFilterIds] = useState<string[]>([]);
  const [countryFilterId, setCountryFilterId] = useState("");
  const [stateFilterText, setStateFilterText] = useState("");
  const [cityFilterText, setCityFilterText] = useState("");
  const [categoryFilterDraft, setCategoryFilterDraft] = useState<string[]>([]);
  const [sectorFilterDraft, setSectorFilterDraft] = useState<string[]>([]);
  const [countryDraft, setCountryDraft] = useState("");
  const [stateDraft, setStateDraft] = useState("");
  const [cityDraft, setCityDraft] = useState("");
  const [filterCategoryOptions, setFilterCategoryOptions] = useState<{ value: string; label: string }[]>([]);
  const [sectorFilterOptions, setSectorFilterOptions] = useState<{ value: string; label: string }[]>([]);
  const [countryFilterOptions, setCountryFilterOptions] = useState<{ value: string; label: string }[]>([
    { value: "", label: "All countries" },
  ]);
  const [countriesLoading, setCountriesLoading] = useState(false);
  const [tableSort, setTableSort] = useState<{
    key: "name" | "totalUrns" | "totalEois" | null;
    dir: "asc" | "desc";
  }>({ key: null, dir: "asc" });

  const prevUrnFiltersOpen = useRef(false);
  useEffect(() => {
    if (urnFiltersOpen && !prevUrnFiltersOpen.current) {
      setStatusFilterDraft([...statusFilter]);
      setFromDateDraft(fromDate);
      setToDateDraft(toDate);
      setCategoryFilterDraft([...categoryFilterIds]);
      setSectorFilterDraft([...sectorFilterIds]);
      setCountryDraft(countryFilterId);
      setStateDraft(stateFilterText);
      setCityDraft(cityFilterText);
    }
    prevUrnFiltersOpen.current = urnFiltersOpen;
  }, [
    urnFiltersOpen,
    statusFilter,
    fromDate,
    toDate,
    categoryFilterIds,
    sectorFilterIds,
    countryFilterId,
    stateFilterText,
    cityFilterText,
  ]);

  useEffect(() => {
    let cancelled = false;
    setCountriesLoading(true);
    void (async () => {
      try {
        const countries = await fetchCountriesList();
        if (cancelled) return;
        setCountryFilterOptions([
          { value: "", label: "All countries" },
          ...countries
            .map((c) => ({ value: c._id, label: c.name || c._id }))
            .sort((a, b) => a.label.localeCompare(b.label)),
        ]);
      } catch (e) {
        if (!cancelled) {
          setCountryFilterOptions([{ value: "", label: "All countries" }]);
          const msg = axios.isAxiosError(e)
            ? formatApiError(e)
            : e instanceof Error
              ? e.message
              : "Failed to load countries";
          toast.error(msg);
        }
      } finally {
        if (!cancelled) setCountriesLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setStatusFilterDraft([]);
    setFromDateDraft("");
    setToDateDraft("");
    setCategoryFilterDraft([]);
    setSectorFilterDraft([]);
    setCountryDraft("");
    setStateDraft("");
    setCityDraft("");
    setStatusFilter([]);
    setFromDate("");
    setToDate("");
    setCategoryFilterIds([]);
    setSectorFilterIds([]);
    setCountryFilterId("");
    setStateFilterText("");
    setCityFilterText("");
    setCurrentPage(1);
    setUrnFiltersOpen(false);
  };

  const handleApplyFilters = () => {
    setStatusFilter(
      statusFilterDraft.filter((v): v is UncertifiedProductsUrnFilter => isUncertifiedUrnFilter(v))
    );
    setFromDate(fromDateDraft);
    setToDate(toDateDraft);
    setCategoryFilterIds([...categoryFilterDraft]);
    setSectorFilterIds([...sectorFilterDraft]);
    setCountryFilterId(countryDraft);
    setStateFilterText(stateDraft.trim());
    setCityFilterText(cityDraft.trim());
    setCurrentPage(1);
    setUrnFiltersOpen(false);
  };

  const filtersActive =
    statusFilter.length > 0 ||
    Boolean(fromDate.trim()) ||
    Boolean(toDate.trim()) ||
    Boolean(categoryFilterIds.length) ||
    Boolean(sectorFilterIds.length) ||
    Boolean(countryFilterId.trim()) ||
    Boolean(stateFilterText.trim()) ||
    Boolean(cityFilterText.trim());

  const getStatusValues = useCallback(() => {
    const hasSubmitted = statusFilter.includes("Submitted");
    const hasPending = statusFilter.includes("Pending");
    // Pending rows are narrowed client-side; fetch both API flags unless user only wants submitted (active) URNs.
    if (hasSubmitted && !hasPending) return [1];
    if (!hasSubmitted && hasPending) return [0, 1];
    return [0, 1];
  }, [statusFilter]);

  const buildRequestPayload = useCallback(
    (page: number, limit: number) => {
      const payload: Record<string, unknown> = {
        status: getStatusValues(),
        product_type: 0,
        manufacturerId: "",
        search: search.trim(),
        page,
        limit,
        sortBy: "createdAt",
        sortOrder: "desc",
      };
      if (categoryFilterIds.length) payload.categoryIds = categoryFilterIds;
      if (sectorFilterIds.length) payload.sectorIds = sectorFilterIds;
      if (countryFilterId.trim()) payload.countryId = countryFilterId.trim();
      if (stateFilterText.trim()) payload.state = stateFilterText.trim();
      if (cityFilterText.trim()) payload.city = cityFilterText.trim();
      appendAdminProductsDateRange(payload, fromDate, toDate);
      const urnLabels = uncertifiedUrnStatusLabelsForApi(statusFilter);
      if (urnLabels) payload.urnStatusLabels = urnLabels;
      mirrorAdminProductsFilterKeysForApi(payload);
      return payload;
    },
    [
      getStatusValues,
      search,
      fromDate,
      toDate,
      statusFilter,
      categoryFilterIds,
      sectorFilterIds,
      countryFilterId,
      stateFilterText,
      cityFilterText,
    ]
  );

  const loadManufacturers = useCallback(async () => {
    setListLoading(true);
    setListError(null);
    try {
      const payload = buildRequestPayload(currentPage, ITEMS_PER_PAGE);
      const { data } = await api.post<AdminProductsListResponse>("/api/admin/products/list", payload);
      if (data?.success === false) {
        throw new Error(data.message || "Failed to load products");
      }
      const parsed = parseAdminProductsListResponse(data);
      setManufacturers(parsed.manufacturers);
      setTotal(parsed.total);
    } catch (e) {
      const msg = axios.isAxiosError(e)
        ? formatApiError(e)
        : e instanceof Error
          ? e.message
          : "Failed to load un-certified products";
      setManufacturers([]);
      setTotal(0);
      setListError(msg);
      toast.error(msg);
    } finally {
      setListLoading(false);
    }
  }, [buildRequestPayload, currentPage]);

  useEffect(() => {
    void loadManufacturers();
  }, [loadManufacturers]);

  const clientFilterInput = useMemo(
    () => ({
      statusFilter,
      fromDate,
      toDate,
      search,
      categoryFilterIds,
      sectorFilterIds,
      stateFilterText,
      cityFilterText,
      filterCategoryOptions,
      sectorFilterOptions,
    }),
    [
      statusFilter,
      fromDate,
      toDate,
      search,
      categoryFilterIds,
      sectorFilterIds,
      stateFilterText,
      cityFilterText,
      filterCategoryOptions,
      sectorFilterOptions,
    ]
  );

  useEffect(() => {
    let cancelled = false;
    setEoiCategoryOptionsLoading(true);
    void (async () => {
      try {
        const [catOpts, secOpts] = await Promise.all([
          fetchActiveProductCategoryOptions(),
          fetchSectorMultiselectOptions(),
        ]);
        if (!cancelled) {
          setEoiEditCategoryOptions(catOpts);
          setFilterCategoryOptions(catOpts);
          setSectorFilterOptions(secOpts);
        }
      } catch (e) {
        if (!cancelled) {
          setEoiEditCategoryOptions([]);
          setFilterCategoryOptions([]);
          setSectorFilterOptions([]);
          const msg = axios.isAxiosError(e)
            ? formatApiError(e)
            : e instanceof Error
              ? e.message
              : "Failed to load filter options";
          toast.error(msg);
        }
      } finally {
        if (!cancelled) setEoiCategoryOptionsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const resolveEoiEditCategoryId = useCallback((eoi: EOI, options: { value: string; label: string }[]) => {
    const id = (eoi.categoryMongoId || "").trim();
    if (id && options.some((o) => o.value === id)) return id;
    const name = (eoi.category || "").trim();
    if (!name || name === "-") return "";
    const exact = options.find((o) => o.label.trim().toLowerCase() === name.toLowerCase());
    return exact?.value ?? "";
  }, []);

  const totalPages = Math.max(1, Math.ceil(total / ITEMS_PER_PAGE));
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;

  const activeFilterCount = useMemo(
    () =>
      statusFilter.length +
      (fromDate.trim() ? 1 : 0) +
      (toDate.trim() ? 1 : 0) +
      (categoryFilterIds.length ? 1 : 0) +
      (sectorFilterIds.length ? 1 : 0) +
      (countryFilterId.trim() ? 1 : 0) +
      (stateFilterText.trim() ? 1 : 0) +
      (cityFilterText.trim() ? 1 : 0),
    [statusFilter, fromDate, toDate, categoryFilterIds, sectorFilterIds, countryFilterId, stateFilterText, cityFilterText]
  );
  const filteredManufacturers = useMemo(
    () => filterUncertifiedManufacturersForDisplay(manufacturers, clientFilterInput),
    [manufacturers, clientFilterInput]
  );

  const sortedManufacturers = useMemo(() => {
    if (!tableSort.key) return filteredManufacturers;
    const dir = tableSort.dir === "asc" ? 1 : -1;
    const copy = [...filteredManufacturers];
    copy.sort((a, b) => {
      const av =
        tableSort.key === "name"
          ? a.name
          : tableSort.key === "totalUrns"
            ? a.totalUrns
            : a.totalEois;
      const bv =
        tableSort.key === "name"
          ? b.name
          : tableSort.key === "totalUrns"
            ? b.totalUrns
            : b.totalEois;

      if (typeof av === "number" && typeof bv === "number") return dir * (av - bv);
      return dir * String(av).localeCompare(String(bv), undefined, { sensitivity: "base", numeric: true });
    });
    return copy;
  }, [filteredManufacturers, tableSort.key, tableSort.dir]);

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
    router.push(`/dashboard/products/un-certified/urn/${encodeURIComponent(urn)}`);
  };

  const populateEditEoiForm = useCallback((eoi: EOI) => {
    setEditProductName(eoi.productName === "-" ? "" : eoi.productName);
    setEditProductDetails(eoi.productDetails);
    setEditProductNameError(null);
    setEditProductDetailsError(null);
    setEditProductCategoryError(null);
  }, []);

  useEffect(() => {
    if (!editEoi) return;
    const resolved = resolveEoiEditCategoryId(editEoi, eoiEditCategoryOptions);
    setEditProductCategoryId(resolved);
    setEditOriginalCategoryId(resolved);
    setEditProductCategoryError(null);
  }, [editEoi, eoiEditCategoryOptions, resolveEoiEditCategoryId]);

  const editCategoryBlockReason = editEoi?.categoryChangeBlockReason ?? null;

  const editUrnEoiCount = useMemo(() => {
    if (!editEoi) return undefined;
    for (const mfr of manufacturers) {
      const urnRow = mfr.urns.find((row) => row.urn === editEoi.urn);
      if (urnRow) return urnRow.eois.length;
    }
    return undefined;
  }, [editEoi, manufacturers]);

  const categoryFieldDisabled =
    savingEoi || eoiCategoryOptionsLoading || !(editEoi?.categoryEditable ?? true);

  const handleEditProductNameChange = (raw: string) => {
    const sanitized = sanitizeProductNameInput(raw);
    setEditProductName(sanitized);
    if (raw !== sanitized) {
      setEditProductNameError(getProductNameValidationError(raw) ?? null);
      return;
    }
    setEditProductNameError(getProductNameValidationError(sanitized) ?? null);
  };

  const handleEditProductDetailsChange = (raw: string) => {
    const sanitized = sanitizeProductDescriptionInput(raw);
    setEditProductDetails(sanitized);
    setEditProductDetailsError(getProductDescriptionValidationError(sanitized) ?? null);
  };

  const openEditEoi = (eoi: EOI, urn: string) => {
    setEditEoi({ ...eoi, urn });
    populateEditEoiForm(eoi);
  };

  useEffect(() => {
    if (!editEoi) return;
    populateEditEoiForm(editEoi);
  }, [editEoi, populateEditEoiForm]);

  const performSaveEditEoi = useCallback(async () => {
    if (!editEoi) return;
    const productId = (editEoi.productMongoId || "").trim();

    if (!productId) {
      toast.error(
        "Cannot update this EOI: the list API did not return a valid product id (_id). Refresh or contact support."
      );
      return;
    }

    const productName = normalizeProductNameForSubmit(editProductName);
    const productDetails = normalizeProductDescriptionForSubmit(editProductDetails);
    const productNameError = getProductNameValidationError(productName);
    const productDetailsError = getProductDescriptionValidationError(productDetails);

    setEditProductName(productName);
    setEditProductDetails(productDetails);
    setEditProductNameError(productNameError ?? null);
    setEditProductDetailsError(productDetailsError ?? null);

    if (productNameError || productDetailsError) {
      return;
    }

    const savedUrn = editEoi.urn.trim();
    const savedEoiNo = editEoi.eoiNumber.trim();

    if (!savedUrn || savedUrn === "-") {
      toast.error("Missing URN for this EOI.");
      return;
    }
    if (!savedEoiNo || savedEoiNo === "-") {
      toast.error("Missing EOI number for this product.");
      return;
    }
    if (eoiEditCategoryOptions.length > 0 && !editProductCategoryId.trim()) {
      setEditProductCategoryError("Please select a product category.");
      return;
    }
    setEditProductCategoryError(null);

    if (!isValidMongoObjectId(productId)) {
      toast.error("Invalid product id. Updates must use the MongoDB _id from the list API.");
      return;
    }

    const categoryId = editProductCategoryId.trim();
    const categoryChanged = isEoiCategoryChanged(editOriginalCategoryId, categoryId);
    if (categoryChanged && editCategoryBlockReason) {
      setEditProductCategoryError(editCategoryBlockReason);
      return;
    }
    const previousCategoryOption = eoiEditCategoryOptions.find(
      (o) => o.value === editOriginalCategoryId.trim()
    );
    const newCategoryOption = eoiEditCategoryOptions.find((o) => o.value === categoryId);
    const categoryLabel =
      newCategoryOption?.label?.trim() || editEoi.category;

    setSavingEoi(true);
    try {
      const { data } = await api.put<ApiMutationResponse>(
        `${UPDATE_PRODUCT_REGISTRATION_PATH}/${encodeURIComponent(productId)}`,
        buildAdminUpdateEoiBody(savedUrn, savedEoiNo, productName, productDetails, {
          categoryId: categoryId || undefined,
          categoryChanged,
          previousCategoryId: editOriginalCategoryId.trim() || undefined,
          previousCategoryRawMaterialForms: previousCategoryOption?.rawMaterialForms,
          newCategoryRawMaterialForms: newCategoryOption?.rawMaterialForms,
        })
      );
      if (!isApiMutationSuccess(data)) {
        throw new Error(data?.message || "Failed to update EOI");
      }

      const categoryChange = parseCategoryChangeFromUpdateResponse(data);
      const urnEoiCount =
        categoryChange?.syncedEoiCount ??
        manufacturers
          .flatMap((mfr) => mfr.urns)
          .find((row) => row.urn === savedUrn)?.eois.length;

      setManufacturers((prev) =>
        patchManufacturersAfterUrnCategorySync(prev, {
          urnNo: savedUrn,
          categoryMongoId: categoryId,
          categoryLabel,
          editedProductMongoId: productId,
          productName,
          productDetails,
          syncedProductIds: categoryChange?.syncedProductIds,
          syncedEoiNos: categoryChange?.syncedEoiNos,
          categorySyncedAcrossUrn: categoryChanged
            ? categoryChange?.categorySyncedAcrossUrn ?? true
            : false,
        })
      );

      setEditEoi(null);
      setCategoryChangeConfirmOpen(false);

      if (categoryChange?.categorySyncedAcrossUrn && categoryChanged) {
        const count = categoryChange.syncedEoiCount ?? urnEoiCount ?? 1;
        toast.success(
          data?.message ||
            `Category updated for ${count} EOI(s) on URN ${savedUrn}`
        );
      } else {
        toast.success(data?.message || "EOI updated successfully");
      }

      if (categoryChange?.listRefreshRequired ?? categoryChanged) {
        await loadManufacturers();
      }
      setExpandedUrnKey((prevKey) => {
        if (!prevKey) return prevKey;
        const parsed = prevKey.includes("::") ? prevKey.split("::")[1] : null;
        if (parsed === savedUrn) return prevKey;
        return prevKey;
      });
    } catch (e) {
      const msg = axios.isAxiosError(e)
        ? formatApiError(e)
        : e instanceof Error
          ? e.message
          : "Failed to update EOI";
      if (isAdminCategoryChangeApiErrorMessage(msg)) {
        setEditProductCategoryError(msg);
      } else {
        toast.error(msg);
      }
    } finally {
      setSavingEoi(false);
    }
  }, [
    editCategoryBlockReason,
    editEoi,
    editOriginalCategoryId,
    editProductCategoryId,
    editProductDetails,
    editProductName,
    eoiEditCategoryOptions,
    loadManufacturers,
    manufacturers,
  ]);

  const handleSaveEditEoi = useCallback(async () => {
    if (!editEoi) return;

    const productName = normalizeProductNameForSubmit(editProductName);
    const productDetails = normalizeProductDescriptionForSubmit(editProductDetails);
    const productNameError = getProductNameValidationError(productName);
    const productDetailsError = getProductDescriptionValidationError(productDetails);

    setEditProductName(productName);
    setEditProductDetails(productDetails);
    setEditProductNameError(productNameError ?? null);
    setEditProductDetailsError(productDetailsError ?? null);

    if (productNameError || productDetailsError) {
      return;
    }

    if (eoiEditCategoryOptions.length > 0 && !editProductCategoryId.trim()) {
      setEditProductCategoryError("Please select a product category.");
      return;
    }

    const categoryChanged = isEoiCategoryChanged(editOriginalCategoryId, editProductCategoryId.trim());
    if (categoryChanged && editCategoryBlockReason) {
      setEditProductCategoryError(editCategoryBlockReason);
      return;
    }

    if (categoryChanged) {
      setCategoryChangeConfirmOpen(true);
      return;
    }

    await performSaveEditEoi();
  }, [
    editCategoryBlockReason,
    editEoi,
    editOriginalCategoryId,
    editProductCategoryId,
    editProductDetails,
    editProductName,
    eoiEditCategoryOptions.length,
    performSaveEditEoi,
  ]);

  const handleDeleteEoi = useCallback(async () => {
    if (!deleteEoi) return;
    const productId = (deleteEoi.productMongoId || "").trim();
    if (!productId || !isValidMongoObjectId(productId)) {
      toast.error("Cannot delete this EOI: missing valid product id (_id) from server.");
      return;
    }

    const deletedUrn = deleteEoi.urn;
    setDeletingEoi(true);
    try {
      const data = await softDeleteEoiProduct(productId);
      if (!isApiMutationSuccess(data)) {
        throw new Error(data?.message || "Failed to delete EOI");
      }

      const deletedId = productId;
      setDeleteEoi(null);
      if (viewEoi?.id === deletedId) setViewEoi(null);
      if (editEoi?.id === deletedId) setEditEoi(null);
      toast.success(data?.message || "EOI deleted successfully");
      await resetAdminListSearchAfterAction(
        { search, setSearch, setCurrentPage },
        () => loadManufacturers()
      );
      setExpandedUrnKey((prev) => prev);
    } catch (e) {
      const msg = axios.isAxiosError(e)
        ? formatApiError(e)
        : e instanceof Error
          ? e.message
          : "Failed to delete EOI";
      toast.error(msg);
    } finally {
      setDeletingEoi(false);
    }
  }, [deleteEoi, editEoi?.id, loadManufacturers, search, viewEoi?.id]);

  const handleExport = useCallback(async () => {
    if (exporting) return;
    const visibleRows = countUncertifiedExportRows(filteredManufacturers);
    if (!ensureAdminExportHasData(visibleRows > 0 ? visibleRows : total)) return;

    setExporting(true);
    try {
      // URN status (Pending/Submitted) is applied client-side only; backend export ignores
      // urnStatusLabels and would include rows hidden in the table (e.g. prior Submitted filter).
      const allManufacturers = await fetchAllUncertifiedManufacturersForExport(buildRequestPayload);
      const { manufacturers: exportManufacturers, rowCount } = filterAndCountUncertifiedProductsForExport(
        allManufacturers,
        clientFilterInput
      );
      if (!ensureAdminExportHasData(rowCount)) return;
      downloadUncertifiedProductsFilteredExportXlsx(exportManufacturers);
      toast.success("Export downloaded");
    } catch (e) {
      const msg =
        e instanceof Error
          ? e.message
          : axios.isAxiosError(e)
            ? formatApiError(e)
            : "Export failed";
      if (isAdminNoDataToExportMessage(msg)) {
        ensureAdminExportHasData(0);
      } else {
        toast.error(msg);
      }
    } finally {
      setExporting(false);
    }
  }, [buildRequestPayload, clientFilterInput, exporting, filteredManufacturers, total]);

  return (
    <>
      <PortalPage>
        <PortalListPage
          breadcrumbLabel="Un-certified Products"
          title="Un-certified Products"
          subtitle="Expand manufacturers to browse URNs and product EOIs"
          search={search}
          onSearchChange={handleSearchChange}
          searchPlaceholder="Search un-certified products..."
          onExport={() => void handleExport()}
          exportLoading={exporting}
          onAdd={() => router.push("/dashboard/products/un-certified/add")}
          addLabel="Add New"
          showFilters
          filtersOpen={urnFiltersOpen}
          onFiltersClick={() => setUrnFiltersOpen((v) => !v)}
          filtersActive={filtersActive}
          activeFilterCount={activeFilterCount}
          filterPanel={
            <AdminFilterShell
              showButton={false}
              open={urnFiltersOpen}
              onOpenChange={setUrnFiltersOpen}
              activeFilterCount={activeFilterCount}
              isActive={filtersActive}
              title="Filter products"
              onClear={handleResetFilters}
              onApply={handleApplyFilters}
            >
              <FilterGrid>
                <FilterField label="Status">
                  <MultiSelectFilter
                    className="w-full min-w-0"
                    label="Select status"
                    values={statusFilterDraft}
                    onChange={(values) => {
                      setStatusFilterDraft(
                        values.filter((v): v is UncertifiedProductsUrnFilter => isUncertifiedUrnFilter(v))
                      );
                    }}
                    options={[...URN_STATUS_OPTIONS]}
                    showSelectAll
                    searchable
                    searchPlaceholder="Search status..."
                    dropdownWidthClassName="w-full min-w-[240px]"
                    minWidthClassName="min-w-0"
                  />
                </FilterField>
                <FilterField label="Category">
                  <MultiSelectFilter
                    className="w-full min-w-0"
                    label="Category"
                    placeholder="All categories"
                    values={categoryFilterDraft}
                    onChange={setCategoryFilterDraft}
                    options={filterCategoryOptions}
                    searchable
                    searchPlaceholder="Search category..."
                    disabled={eoiCategoryOptionsLoading}
                    dropdownWidthClassName="w-full min-w-[240px]"
                    minWidthClassName="min-w-0"
                  />
                </FilterField>
                <FilterField label="Sector">
                  <MultiSelectFilter
                    className="w-full min-w-0"
                    label="Sector"
                    placeholder="All sectors"
                    values={sectorFilterDraft}
                    onChange={setSectorFilterDraft}
                    options={sectorFilterOptions}
                    searchable
                    searchPlaceholder="Search sector (Building, Industries…)"
                    disabled={eoiCategoryOptionsLoading}
                    dropdownWidthClassName="w-full min-w-[240px]"
                    minWidthClassName="min-w-0"
                  />
                </FilterField>
                <FilterField label="Country">
                  <SingleSelectDropdown
                    id="uncert-filter-country"
                    label="Country"
                    variant="form"
                    labelClassName="mb-1 block text-[12px] font-medium normal-case tracking-wide text-slate-600 dark:text-gray-400"
                    value={countryDraft}
                    onChange={setCountryDraft}
                    options={countryFilterOptions}
                    searchable
                    searchPlaceholder="Search country..."
                    listScroll="short"
                    disabled={countriesLoading || eoiCategoryOptionsLoading}
                    dropdownMinWidth="min-w-[280px]"
                  />
                </FilterField>
                <FilterField label="State">
                  <input
                    id="uncert-filter-state"
                    type="text"
                    value={stateDraft}
                    onChange={(e) => setStateDraft(e.target.value)}
                    placeholder="Search State"
                    className="h-10 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-sm outline-none transition-colors placeholder:text-gray-400 focus:border-[#28a745] focus:ring-1 focus:ring-[#28a745] dark:border-gray-700 dark:bg-gray-950 dark:focus:border-emerald-500 dark:focus:ring-emerald-500"
                  />
                </FilterField>
                <FilterField label="City">
                  <input
                    id="uncert-filter-city"
                    type="text"
                    value={cityDraft}
                    onChange={(e) => setCityDraft(e.target.value)}
                    placeholder="Search City"
                    className="h-10 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-sm outline-none transition-colors placeholder:text-gray-400 focus:border-[#28a745] focus:ring-1 focus:ring-[#28a745] dark:border-gray-700 dark:bg-gray-950 dark:focus:border-emerald-500 dark:focus:ring-emerald-500"
                  />
                </FilterField>
                <FilterField label="Date Range" className="sm:col-span-2 lg:col-span-3">
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={fromDateDraft}
                      onChange={(e) => {
                        setFromDateDraft(e.target.value);
                      }}
                      className="h-10 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-sm outline-none transition-colors focus:border-[#28a745] focus:ring-1 focus:ring-[#28a745] dark:border-gray-700 dark:bg-gray-950 dark:focus:border-emerald-500 dark:focus:ring-emerald-500"
                      aria-label="From date"
                    />
                    <input
                      type="date"
                      value={toDateDraft}
                      onChange={(e) => {
                        setToDateDraft(e.target.value);
                      }}
                      className="h-10 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-sm outline-none transition-colors focus:border-[#28a745] focus:ring-1 focus:ring-[#28a745] dark:border-gray-700 dark:bg-gray-950 dark:focus:border-emerald-500 dark:focus:ring-emerald-500"
                      aria-label="To date"
                    />
                  </div>
                </FilterField>
              </FilterGrid>
            </AdminFilterShell>
          }
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          totalItems={total}
          pageItemCount={sortedManufacturers.length}
          startIndex={startIndex}
        >
          <UnCertifiedProductsHierarchy
        manufacturers={sortedManufacturers}
        listLoading={listLoading}
        listError={listError}
        expandedManufacturerId={expandedManufacturerId}
        expandedUrnKey={expandedUrnKey}
        eoiSearch={eoiSearch}
        eoiPages={eoiPages}
        onToggleManufacturer={toggleManufacturer}
        onToggleUrn={toggleUrn}
        onEoiSearchChange={(urnKey, value) => {
          setEoiSearch((prev) => ({ ...prev, [urnKey]: value }));
          setEoiPages((prev) => ({ ...prev, [urnKey]: 1 }));
        }}
        onEoiPageChange={(urnKey, page) => {
          setEoiPages((prev) => ({ ...prev, [urnKey]: page }));
        }}
        onNavigateUrnDetails={navigateToDetails}
        onViewEoi={(eoi, urn, manufacturerName) => setViewEoi({ ...eoi, urn, manufacturerName })}
        onEditEoi={(eoi, urn) => openEditEoi(eoi, urn)}
        onDeleteEoi={(eoi, urn) => setDeleteEoi({ ...eoi, urn })}
          />
        </PortalListPage>
      </PortalPage>

      <AdminProductsEoiEditDrawer
        eoi={editEoi}
        productName={editProductName}
        productDetails={editProductDetails}
        productCategoryId={editProductCategoryId}
        productNameError={editProductNameError}
        productDetailsError={editProductDetailsError}
        productCategoryError={editProductCategoryError}
        categoryOptions={eoiEditCategoryOptions}
        categoryOptionsLoading={eoiCategoryOptionsLoading}
        categoryFieldDisabled={categoryFieldDisabled}
        categoryChangeBlockReason={editCategoryBlockReason}
        saving={savingEoi}
        onClose={() => {
          if (savingEoi) return;
          setEditEoi(null);
        }}
        onSave={() => void handleSaveEditEoi()}
        onProductNameChange={handleEditProductNameChange}
        onProductDetailsChange={handleEditProductDetailsChange}
        onProductCategoryChange={(v) => {
          setEditProductCategoryId(v);
          if (v.trim()) setEditProductCategoryError(null);
        }}
        onProductNameBlur={() =>
          setEditProductNameError(getProductNameValidationError(editProductName) ?? null)
        }
        onProductDetailsBlur={() =>
          setEditProductDetailsError(getProductDescriptionValidationError(editProductDetails) ?? null)
        }
      />

      <ConfirmActionModal
        open={categoryChangeConfirmOpen}
        title="Change product category?"
        description={categoryChangeConfirmMessage(editUrnEoiCount)}
        confirmLabel="Yes, change category"
        confirmVariant="primary"
        isLoading={savingEoi}
        loadingConfirmLabel="Saving..."
        closeOnBackdropClick={!savingEoi}
        overlayClassName="z-[110]"
        onCancel={() => {
          if (savingEoi) return;
          setCategoryChangeConfirmOpen(false);
        }}
        onConfirm={() => void performSaveEditEoi()}
      />

      <ConfirmActionModal
        open={!!deleteEoi}
        title="Delete EOI"
        description={
          deleteEoi ? (
            <>
              Are you sure you want to delete EOI{" "}
              <span className="font-semibold">{deleteEoi.eoiNumber}</span>? This action cannot be undone.
            </>
          ) : null
        }
        confirmLabel="Yes, Delete"
        confirmVariant="danger"
        isLoading={deletingEoi}
        loadingConfirmLabel="Deleting..."
        closeOnBackdropClick={!deletingEoi}
        onCancel={() => {
          if (deletingEoi) return;
          setDeleteEoi(null);
        }}
        onConfirm={() => void handleDeleteEoi()}
      />

      <AdminProductsEoiViewModal eoi={viewEoi} onClose={() => setViewEoi(null)} />
    </>
  );
}
