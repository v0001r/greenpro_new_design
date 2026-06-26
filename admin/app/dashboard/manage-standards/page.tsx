"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import axios from "axios";
import { Button } from "@/components/ui/Button";
import { PortalListPage } from "@/components/portal/portal-list-page";
import { PortalPage } from "@/components/portal/portal-page";
import { buildTotalActiveInactiveStats, portalStatCardsToBannerStats } from "@/lib/portalStatCards";
import { BookOpen } from "lucide-react";
import { ConfirmActionModal } from "@/components/ui/ConfirmActionModal";
import {
  AddStandardDrawer,
  type AddStandardFormValues,
} from "@/components/standards/AddStandardDrawer";
import StandardsFiltersBar, {
  type StandardsFilters,
} from "@/components/filters/StandardsFiltersBar";
import { api } from "@/lib/api";
import { createStandardMultipart, updateStandardMultipart } from "@/lib/standardsApi";
import {
  parseStandardDuplicateNameApiError,
  StandardDuplicateNameError,
} from "@/lib/standardSaveErrors";
import { validateStandardPdfFile } from "@/lib/standardPdfValidation";
import { formatApiError } from "@/lib/formatApiError";
import { ensureAdminExportHasData } from "@/lib/adminExportToast";
import {
  downloadStandardsCsv,
  type StandardExportRow,
} from "@/lib/standardsExport";
import {
  buildStandardFileViewUrl,
  openStandardFileById,
  pickStandardFileRef,
} from "@/lib/standardFileUrl";
import { toast } from "@/lib/toast";
import { useModuleActions } from "@/hooks/useModuleActions";
import { fetchSectorMultiselectOptions } from "@/lib/fetchSectorMultiselectOptions";
import { resetAdminListSearchAfterAction } from "@/lib/resetAdminListSearchAfterAction";
import {
  appendSectorsToFormData,
  filterMultiselectOptionsForStandardsSectors,
  pickSectorIdsFromApi,
} from "@/lib/standardsSectors";
import {
  StandardsCategoryTable,
  type StandardsRow as EventsLikeStandardsRow,
} from "@/components/standards/StandardsCategoryTable";

const STANDARDS_API = "/api/standards";

/** Dropdown values match API query (e.g. resource_standard_type=Energy). */
const RESOURCE_STANDARD_TYPE_FILTER_OPTIONS = [
  { value: "Environmental", label: "Environmental" },
  { value: "Energy", label: "Energy" },
  { value: "Material", label: "Material" },
  { value: "Other", label: "Other" },
];

const FORM_VALUE_TO_API_LABEL: Record<string, string> = {
  environmental: "Environmental",
  energy: "Energy",
  material: "Material",
  other: "Other",
};

function formValueToApiResourceType(v: string): string {
  const t = v.trim().toLowerCase();
  return FORM_VALUE_TO_API_LABEL[t] ?? v.trim();
}

function apiResourceTypeToFormValue(api: string): string {
  const k = api.trim().toLowerCase();
  const hit = Object.entries(FORM_VALUE_TO_API_LABEL).find(
    ([, label]) => label.toLowerCase() === k
  );
  return hit ? hit[0] : "";
}

type StandardRow = {
  id: string;
  name: string;
  description?: string;
  resourceStandardType: string;
  status: boolean;
  pdfFilename?: string | null;
  /** Present when list/detail API returns one or more sector ids */
  sectorIds?: number[];
  /** From API timestamps; used to show newest standards first (0 = unknown). */
  createdAtMs?: number;
};

type StandardsSortKey = "index" | "name" | "resourceStandardType" | "status" | null;
type StandardsSortDir = "asc" | "desc";

type ApiStandardItem = {
  id: number | string;
  name: string;
  description?: string;
  resource_standard_type: string;
  status: number;
  filename?: string;
  file?: string;
  pdf?: string;
  pdf_filename?: string;
  created_at?: string;
  createdAt?: string;
  updated_at?: string;
  updatedAt?: string;
  sector_id?: number | string;
  sectorId?: number | string;
  sector_ids?: Array<number | string>;
  sectorIds?: Array<number | string>;
  sectors?: Array<number | string | Record<string, unknown>>;
};

function parseStandardDetailPayload(raw: unknown): Record<string, unknown> {
  if (raw == null || typeof raw !== "object") return {};
  const o = raw as Record<string, unknown>;
  const data = o.data;
  if (data != null && typeof data === "object") {
    const d = data as Record<string, unknown>;
    if (d.standard != null && typeof d.standard === "object") {
      return d.standard as Record<string, unknown>;
    }
    return d;
  }
  if (o.standard != null && typeof o.standard === "object") {
    return o.standard as Record<string, unknown>;
  }
  return o;
}

function parseApiDateToMs(v: unknown): number {
  if (v == null) return 0;
  if (typeof v === "number" && Number.isFinite(v)) {
    if (v > 0 && v < 1e11) return Math.round(v * 1000);
    if (v >= 1e12) return Math.round(v);
    return 0;
  }
  const s = String(v).trim();
  if (!s) return 0;
  const t = Date.parse(s);
  return Number.isFinite(t) ? t : 0;
}

function parseStandardCreatedAtMs(record: Record<string, unknown>): number {
  const candidates = [
    record.created_at,
    record.createdAt,
    record.updated_at,
    record.updatedAt,
  ];
  for (const c of candidates) {
    const ms = parseApiDateToMs(c);
    if (ms > 0) return ms;
  }
  return 0;
}

function mapApiToRow(item: ApiStandardItem): StandardRow {
  const sectorIds = pickSectorIdsFromApi(item as Record<string, unknown>);
  const record = item as Record<string, unknown>;
  const createdAtMs = parseStandardCreatedAtMs(record);
  return {
    id: String(item.id),
    name: item.name,
    description: item.description,
    resourceStandardType: item.resource_standard_type,
    status: item.status === 1,
    pdfFilename: pickStandardFileRef(record),
    ...(sectorIds.length ? { sectorIds } : {}),
    ...(createdAtMs > 0 ? { createdAtMs } : {}),
  };
}

/** Newest first within the current result set (page slice or full export list). */
function orderStandardsNewestFirst(rows: StandardRow[]): StandardRow[] {
  return [...rows].sort((a, b) => {
    const ta = a.createdAtMs ?? 0;
    const tb = b.createdAtMs ?? 0;
    if (ta !== tb) return tb - ta;
    const na = Number(a.id);
    const nb = Number(b.id);
    if (Number.isFinite(na) && Number.isFinite(nb) && na !== nb) return nb - na;
    return String(b.id).localeCompare(String(a.id), undefined, { numeric: true });
  });
}

function parseListResponse(raw: unknown): { rows: StandardRow[]; total: number } {
  if (raw == null || typeof raw !== "object") {
    return { rows: [], total: 0 };
  }
  const o = raw as Record<string, unknown>;
  if (o.success === false) {
    const msg =
      typeof o.message === "string"
        ? o.message
        : Array.isArray(o.message)
          ? o.message.map(String).join(", ")
          : "Failed to load standards";
    throw new Error(msg);
  }
  const data = o.data;
  const items = Array.isArray(data) ? (data as ApiStandardItem[]) : [];
  const total = typeof o.total === "number" ? o.total : items.length;
  return { rows: items.map(mapApiToRow), total };
}

function buildStandardsExportQueryParams(
  search: string,
  resourceStandardTypes: string[],
  statusFilter: ("active" | "inactive")[]
): Record<string, string | number> {
  const params: Record<string, string | number> = {};
  if (search) params.search = search;
  if (resourceStandardTypes.length === 1) {
    params.resource_standard_type = resourceStandardTypes[0];
  } else if (resourceStandardTypes.length > 1) {
    params.resource_standard_types = resourceStandardTypes.join(",");
  }
  const hasActive = statusFilter.includes("active");
  const hasInactive = statusFilter.includes("inactive");
  if (hasActive && !hasInactive) params.status = 1;
  else if (!hasActive && hasInactive) params.status = 0;
  return params;
}

async function fetchAllStandardsForExport(
  baseParams: Record<string, string | number>
): Promise<StandardRow[]> {
  const all: StandardRow[] = [];
  let pageNum = 1;
  const pageLimit = 200;
  let total = Number.POSITIVE_INFINITY;

  while (all.length < total) {
    const { data: raw } = await api.get<unknown>(STANDARDS_API, {
      params: {
        ...baseParams,
        page: pageNum,
        limit: pageLimit,
        sortBy: "id",
        order: "desc",
      },
    });
    const { rows, total: t } = parseListResponse(raw);
    total = t;
    if (!rows.length) break;
    all.push(...rows);
    if (rows.length < pageLimit) break;
    pageNum += 1;
    if (pageNum > 100) break;
  }
  return orderStandardsNewestFirst(all);
}

function sortStandardsForExport(
  rows: StandardRow[],
  sortKey: StandardsSortKey,
  sortDir: StandardsSortDir
): StandardExportRow[] {
  const data = [...rows];
  if (sortKey && sortKey !== "index") {
    data.sort((a, b) => {
      const aVal =
        sortKey === "name"
          ? a.name
          : sortKey === "resourceStandardType"
            ? a.resourceStandardType
            : a.status
              ? 1
              : 0;
      const bVal =
        sortKey === "name"
          ? b.name
          : sortKey === "resourceStandardType"
            ? b.resourceStandardType
            : b.status
              ? 1
              : 0;
      const cmp =
        typeof aVal === "number" && typeof bVal === "number"
          ? aVal - bVal
          : String(aVal).localeCompare(String(bVal), undefined, { numeric: true });
      return sortDir === "asc" ? cmp : -cmp;
    });
  }
  return data.map(({ name, description, resourceStandardType, status }) => ({
    name,
    description,
    resourceStandardType,
    status,
  }));
}

export default function ManageStandardsPage() {
  const { can: canStandard } = useModuleActions("manage-standards");
  const [standardList, setStandardList] = useState<StandardRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exportBusy, setExportBusy] = useState(false);
  const [totalFromApi, setTotalFromApi] = useState(0);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingStandard, setEditingStandard] = useState<StandardRow | null>(null);
  const [standardSectorOptions, setStandardSectorOptions] = useState<
    { value: string; label: string }[]
  >([]);
  const [sectorsLoading, setSectorsLoading] = useState(false);
  const [editSectorIds, setEditSectorIds] = useState<string[]>([]);
  const [pendingDeactivate, setPendingDeactivate] = useState<StandardRow | null>(null);
  const [pendingActivate, setPendingActivate] = useState<StandardRow | null>(null);
  const [pendingDeleteRow, setPendingDeleteRow] = useState<StandardRow | null>(null);
  const [updatingStandardStatus, setUpdatingStandardStatus] = useState(false);
  const [deletingStandard, setDeletingStandard] = useState(false);

  const [page, setPage] = useState(1);
  const limit = 10;

  const [searchQuery, setSearchQuery] = useState("");
  const [search, setSearch] = useState("");

  const [resource_standard_type, setResource_standard_type] = useState<string[]>([]);
  const [statusFilter, setStatusFilter] = useState<("active" | "inactive")[]>([]);

  /** null = preserve API / newest-first order (see orderStandardsNewestFirst). */
  const [sortKey, setSortKey] = useState<StandardsSortKey>(null);
  const [sortDir, setSortDir] = useState<StandardsSortDir>("desc");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const apiDisabled = loading || saving || exportBusy;

  const handleSearchQueryChange = useCallback((v: string) => {
    setSearchQuery(v);
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setSearch(searchQuery.trim());
    }, 500);
    return () => window.clearTimeout(t);
  }, [searchQuery]);

  useEffect(() => {
    setPage(1);
  }, [search]);

  const loadStandards = useCallback(
    async (pageOverride?: number, opts?: { searchOverride?: string }) => {
      const listPage = pageOverride ?? page;
      setLoading(true);
      try {
        const params: Record<string, string | number> = {
          page: listPage,
          limit,
        };
        const effectiveSearch = opts?.searchOverride !== undefined ? opts.searchOverride : search;
        if (effectiveSearch) params.search = effectiveSearch;
        if (resource_standard_type.length === 1) {
          params.resource_standard_type = resource_standard_type[0];
        } else if (resource_standard_type.length > 1) {
          params.resource_standard_types = resource_standard_type.join(",");
        }
        const hasActive = statusFilter.includes("active");
        const hasInactive = statusFilter.includes("inactive");
        if (hasActive && !hasInactive) params.status = 1;
        else if (!hasActive && hasInactive) params.status = 0;

        // Match sectors list style; backend may use this for global order across pages.
        params.sortBy = "id";
        params.order = "desc";

        const { data: raw } = await api.get<unknown>(STANDARDS_API, { params });
        const { rows, total } = parseListResponse(raw);
        setStandardList(orderStandardsNewestFirst(rows));
        setTotalFromApi(total);
      } catch (e) {
        const msg = axios.isAxiosError(e)
          ? formatApiError(e)
          : e instanceof Error
            ? e.message
            : "Failed to load standards";
        toast.error(msg);
        setStandardList([]);
        setTotalFromApi(0);
      } finally {
        setLoading(false);
      }
    },
    [page, limit, search, resource_standard_type, statusFilter]
  );

  useEffect(() => {
    void loadStandards();
  }, [loadStandards]);

  useEffect(() => {
    if (!drawerOpen) return;
    let cancelled = false;
    setSectorsLoading(true);
    void (async () => {
      try {
        const opts = await fetchSectorMultiselectOptions();
        if (!cancelled) setStandardSectorOptions(filterMultiselectOptionsForStandardsSectors(opts));
      } catch (e) {
        const msg = axios.isAxiosError(e)
          ? formatApiError(e)
          : e instanceof Error
            ? e.message
            : "Failed to load sectors";
        toast.error(msg);
        if (!cancelled) setStandardSectorOptions([]);
      } finally {
        if (!cancelled) setSectorsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [drawerOpen]);

  useEffect(() => {
    if (!drawerOpen || !editingStandard) {
      setEditSectorIds([]);
      return;
    }
    const fromRow = (editingStandard.sectorIds ?? []).map((id) => String(id));
    setEditSectorIds(fromRow);
    let cancelled = false;
    void (async () => {
      try {
        const { data: raw } = await api.get<unknown>(
          `${STANDARDS_API}/${editingStandard.id}`
        );
        const detail = parseStandardDetailPayload(raw);
        const ids = pickSectorIdsFromApi(detail).map(String);
        if (!cancelled && ids.length) setEditSectorIds(ids);
      } catch {
        /* keep list-row sector ids when detail fetch fails */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [drawerOpen, editingStandard?.id]);

  const totalItems = totalFromApi;
  const totalPages = Math.max(1, Math.ceil(totalItems / limit));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const startIndex = (currentPage - 1) * limit;

  useEffect(() => {
    if (totalItems > 0 && page > totalPages) {
      setPage(totalPages);
    }
  }, [totalItems, totalPages, page]);

  const activeFilterCount = resource_standard_type.length + statusFilter.length;

  const appliedStandardsFilters = useMemo(
    (): StandardsFilters => ({
      standardType: resource_standard_type,
      status: statusFilter,
    }),
    [resource_standard_type, statusFilter]
  );

  const sortedStandards = useMemo(() => {
    const data = standardList.map((s, i) => ({ ...s, _index: i }));
    if (!sortKey) return data.map(({ _index: _, ...s }) => s);
    return data
      .sort((a, b) => {
        const getVal = (s: (typeof data)[0]) =>
          sortKey === "index"
            ? s._index
            : sortKey === "name"
              ? s.name
              : sortKey === "resourceStandardType"
                ? s.resourceStandardType
                : s.status
                  ? 1
                  : 0;
        const aVal = getVal(a);
        const bVal = getVal(b);
        const cmp =
          typeof aVal === "number"
            ? (aVal as number) - (bVal as number)
            : String(aVal).localeCompare(String(bVal), undefined, { numeric: true });
        return sortDir === "asc" ? cmp : -cmp;
      })
      .map(({ _index: _, ...s }) => s);
  }, [standardList, sortKey, sortDir]);

  const handleToggleStatus = (row: StandardRow) => {
    if (row.status) {
      setPendingActivate(null);
      setPendingDeactivate(row);
    } else {
      setPendingDeactivate(null);
      setPendingActivate(row);
    }
  };

  const handleConfirmDeactivate = async () => {
    if (!pendingDeactivate || updatingStandardStatus) return;
    setUpdatingStandardStatus(true);
    try {
      await api.patch(`${STANDARDS_API}/${pendingDeactivate.id}/status`, {
        status: 0,
      });
      setStandardList((prev) =>
        prev.map((s) =>
          s.id === pendingDeactivate.id ? { ...s, status: false } : s
        )
      );
      await resetAdminListSearchAfterAction(
        { search: [searchQuery, search], setSearchQuery, setSearch, setPage },
        ({ cleared }) => loadStandards(1, cleared ? { searchOverride: "" } : undefined)
      );
      setPendingDeactivate(null);
      toast.success("Standard set to inactive");
    } catch (e) {
      const msg = axios.isAxiosError(e)
        ? formatApiError(e)
        : e instanceof Error
          ? e.message
          : "Update failed";
      toast.error(msg);
    } finally {
      setUpdatingStandardStatus(false);
    }
  };

  const handleCancelDeactivate = () => {
    setPendingDeactivate(null);
  };

  const handleConfirmActivate = async () => {
    if (!pendingActivate || updatingStandardStatus) return;
    setUpdatingStandardStatus(true);
    try {
      await api.patch(`${STANDARDS_API}/${pendingActivate.id}/status`, {
        status: 1,
      });
      setStandardList((prev) =>
        prev.map((s) =>
          s.id === pendingActivate.id ? { ...s, status: true } : s
        )
      );
      await resetAdminListSearchAfterAction(
        { search: [searchQuery, search], setSearchQuery, setSearch, setPage },
        ({ cleared }) => loadStandards(1, cleared ? { searchOverride: "" } : undefined)
      );
      setPendingActivate(null);
      toast.success("Standard set to active");
    } catch (e) {
      const msg = axios.isAxiosError(e)
        ? formatApiError(e)
        : e instanceof Error
          ? e.message
          : "Update failed";
      toast.error(msg);
    } finally {
      setUpdatingStandardStatus(false);
    }
  };

  const handleCancelActivate = () => {
    setPendingActivate(null);
  };

  const handleRequestDelete = (row: StandardRow) => {
    setPendingDeleteRow(row);
  };

  const handleConfirmDelete = async () => {
    if (!pendingDeleteRow || deletingStandard) return;
    setDeletingStandard(true);
    try {
      await api.delete(`${STANDARDS_API}/${pendingDeleteRow.id}`);
      setPendingDeleteRow(null);
      toast.success("Standard deleted");
      await resetAdminListSearchAfterAction(
        { search: [searchQuery, search], setSearchQuery, setSearch, setPage },
        ({ cleared }) => loadStandards(1, cleared ? { searchOverride: "" } : undefined)
      );
    } catch (e) {
      const msg = axios.isAxiosError(e)
        ? formatApiError(e)
        : e instanceof Error
          ? e.message
          : "Delete failed";
      toast.error(msg);
    } finally {
      setDeletingStandard(false);
    }
  };

  const handleCancelDelete = () => {
    if (deletingStandard) return;
    setPendingDeleteRow(null);
  };

  const handleSaveStandard = async (values: AddStandardFormValues) => {
    const apiType = formValueToApiResourceType(values.resourceStandardType);
    if (!apiType) {
      toast.error("Please select a resource standard type.");
      throw new Error("Validation");
    }
    const name = values.name.trim();
    if (!name) {
      toast.error("Please enter a name.");
      throw new Error("Validation");
    }
    const sectorIds = Array.from(
      new Set((values.sectorIds ?? []).map((id) => String(id ?? "").trim()).filter(Boolean))
    );
    if (!sectorIds.length) {
      toast.error("Please select at least one sector.");
      throw new Error("Validation");
    }
    if (values.file) {
      const pdfErr = validateStandardPdfFile(values.file);
      if (pdfErr) {
        toast.error(pdfErr);
        throw new Error("Validation");
      }
    }

    setSaving(true);
    try {
      if (editingStandard) {
        if (!values.file && values.removeExistingFile) {
          toast.error("Upload a new document to replace the current file.");
          throw new Error("Validation");
        }
        const fd = new FormData();
        fd.append("name", name);
        fd.append("description", String(values.description ?? "").trim());
        fd.append("resource_standard_type", apiType);
        appendSectorsToFormData(fd, sectorIds);
        fd.append("status", values.status ? "1" : "0");
        if (values.file) {
          fd.append("file", values.file);
        } else if (values.removeExistingFile) {
          fd.append("remove_file", "1");
          fd.append("delete_file", "1");
        }
        await updateStandardMultipart(editingStandard.id, fd);
        toast.success("Standard updated");
      } else {
        if (!values.file) {
          throw new Error("Validation");
        }
        const fd = new FormData();
        fd.append("name", name);
        fd.append("description", String(values.description ?? "").trim());
        fd.append("resource_standard_type", apiType);
        appendSectorsToFormData(fd, sectorIds);
        fd.append("status", values.status ? "1" : "0");
        fd.append("file", values.file);
        await createStandardMultipart(fd);
        toast.success("Standard created");
      }
      await resetAdminListSearchAfterAction(
        { search: [searchQuery, search], setSearchQuery, setSearch, setPage },
        ({ cleared }) => loadStandards(1, cleared ? { searchOverride: "" } : undefined)
      );
    } catch (e) {
      if (e instanceof Error && e.message === "Validation") {
        throw e;
      }
      const duplicateNameMsg = parseStandardDuplicateNameApiError(e);
      if (duplicateNameMsg) {
        throw new StandardDuplicateNameError(duplicateNameMsg);
      }
      const msg = axios.isAxiosError(e)
        ? formatApiError(e)
        : e instanceof Error
          ? e.message
          : "Save failed";
      toast.error(msg);
      throw e;
    } finally {
      setSaving(false);
    }
  };

  const handleView = (row: StandardRow) => {
    if (!row.pdfFilename?.trim()) {
      toast.error("No file available for this standard.");
      return;
    }
    try {
      openStandardFileById(row.id);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Could not open this file.";
      toast.error(msg);
    }
  };

  const handleExport = async () => {
    setExportBusy(true);
    try {
      const params = buildStandardsExportQueryParams(
        search,
        resource_standard_type,
        statusFilter
      );
      const all = await fetchAllStandardsForExport(params);
      if (!ensureAdminExportHasData(all.length)) return;
      downloadStandardsCsv(sortStandardsForExport(all, sortKey, sortDir));
      toast.success("Export downloaded");
    } catch (e) {
      const msg = axios.isAxiosError(e)
        ? formatApiError(e)
        : e instanceof Error
          ? e.message
          : "Export failed";
      toast.error(msg);
    } finally {
      setExportBusy(false);
    }
  };

  const stats = useMemo(() => {
    const active = standardList.filter((s) => s.status).length;
    return buildTotalActiveInactiveStats({
      totalLabel: "Total Standards",
      totalIcon: BookOpen,
      total: standardList.length,
      active,
      inactive: standardList.length - active,
    });
  }, [standardList]);

  return (
    <>
      <PortalPage>
        <PortalListPage
          bannerStats={portalStatCardsToBannerStats(stats)}
        breadcrumbLabel="Standards"
        title="Standards"
        subtitle="Manage certification standards and reference documents"
        search={searchQuery}
        onSearchChange={handleSearchQueryChange}
        searchPlaceholder="Search standards..."
        onExport={() => void handleExport()}
        showExport={!exportBusy}
        exportLabel="Export"
        onAdd={() => {
          setEditingStandard(null);
          setDrawerOpen(true);
        }}
        showAdd={canStandard("add")}
        addLabel="Add New Standard"
        showFilters
        filtersOpen={filtersOpen}
        onFiltersClick={() => setFiltersOpen((v) => !v)}
        filtersActive={activeFilterCount > 0}
        activeFilterCount={activeFilterCount}
        filterPanel={
          <StandardsFiltersBar
            title="Filter standards"
            variant="portal"
            activeFilterCount={activeFilterCount}
            filtersActive={activeFilterCount > 0}
            appliedFilters={appliedStandardsFilters}
            standardTypeOptions={RESOURCE_STANDARD_TYPE_FILTER_OPTIONS}
            onApply={(next) => {
              setResource_standard_type(next.standardType);
              setStatusFilter(next.status);
              setPage(1);
            }}
            onReset={() => {
              setResource_standard_type([]);
              setStatusFilter([]);
              setPage(1);
            }}
            open={filtersOpen}
            onOpenChange={setFiltersOpen}
            showButton={false}
          />
        }
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setPage}
        totalItems={totalItems}
        startIndex={startIndex}
        pageItemCount={sortedStandards.length}
        paginationDisabled={loading || apiDisabled}
      >
        {loading ? (
          <p className="px-4 py-12 text-center text-sm text-[#8E8E93] dark:text-gray-400">
            Loading standards…
          </p>
        ) : (
          <StandardsCategoryTable
            rows={
              sortedStandards.map((r, idx) => ({
                ...r,
                _sno: startIndex + idx + 1,
              })) as unknown as EventsLikeStandardsRow[]
            }
            startIndex={startIndex}
            onToggleStatus={canStandard("update") ? (row) => handleToggleStatus(row) : undefined}
            onEdit={
              canStandard("update")
                ? (row) => {
                    setEditingStandard(row);
                    setDrawerOpen(true);
                  }
                : undefined
            }
            onDelete={canStandard("delete") ? (row) => handleRequestDelete(row) : undefined}
            onViewFile={(row) => handleView(row)}
          />
        )}
      </PortalListPage>
      </PortalPage>

      <AddStandardDrawer
        key={editingStandard ? `edit:${editingStandard.id}` : "add"}
        open={drawerOpen}
        onClose={() => {
          setDrawerOpen(false);
          setEditingStandard(null);
        }}
        onSave={handleSaveStandard}
        saving={saving}
        mode={editingStandard ? "edit" : "add"}
        draftKey={editingStandard ? `edit:${editingStandard.id}` : "add"}
        initialValues={
          editingStandard
            ? {
                name: editingStandard.name,
                description: editingStandard.description ?? "",
                resourceStandardType: apiResourceTypeToFormValue(
                  editingStandard.resourceStandardType
                ),
                sectorIds: editSectorIds,
                status: editingStandard.status,
              }
            : undefined
        }
        sectorOptions={standardSectorOptions}
        sectorsLoading={sectorsLoading}
        standardId={editingStandard?.id}
        existingPdfViewUrl={
          editingStandard?.pdfFilename?.trim()
            ? buildStandardFileViewUrl(editingStandard.pdfFilename.trim())
            : null
        }
      />

      <ConfirmActionModal
        open={!!pendingDeactivate}
        title="Set standard to inactive?"
        description={
          pendingDeactivate ? (
            <>
              <span className="font-semibold text-gray-900 dark:text-gray-100">
                {pendingDeactivate.name}
              </span>{" "}
              Are you sure you want to inactive?
            </>
          ) : null
        }
        confirmLabel="Yes, set inactive"
        confirmVariant="danger"
        onCancel={handleCancelDeactivate}
        onConfirm={() => void handleConfirmDeactivate()}
        isLoading={updatingStandardStatus}
      />

      <ConfirmActionModal
        open={!!pendingActivate}
        title="Set standard to active?"
        description={
          pendingActivate ? (
            <>
              <span className="font-semibold text-gray-900 dark:text-gray-100">
                {pendingActivate.name}
              </span>{" "}
              will be marked active. You can turn it back off later using the
              toggle.
            </>
          ) : null
        }
        confirmLabel="Yes, set active"
        confirmVariant="primary"
        onCancel={handleCancelActivate}
        onConfirm={() => void handleConfirmActivate()}
        isLoading={updatingStandardStatus}
      />

      <ConfirmActionModal
        open={!!pendingDeleteRow}
        title="Delete standard?"
        description={
          pendingDeleteRow ? (
            <>
              <span className="font-semibold text-gray-900 dark:text-gray-100">
                {pendingDeleteRow.name}
              </span>{" "}
              will be permanently deleted. This action cannot be undone.
            </>
          ) : null
        }
        confirmLabel="Yes, delete"
        confirmVariant="danger"
        isLoading={deletingStandard}
        loadingConfirmLabel="Deleting..."
        closeOnBackdropClick={!deletingStandard}
        onCancel={handleCancelDelete}
        onConfirm={() => void handleConfirmDelete()}
      />
    </>
  );
}

// (Table extracted to components/standards/StandardsCategoryTable.tsx)
