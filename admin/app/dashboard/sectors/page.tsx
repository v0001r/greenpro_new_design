"use client";

import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { Layers } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { PortalListPage } from "@/components/portal/portal-list-page";
import { PortalPage } from "@/components/portal/portal-page";
import { buildTotalActiveInactiveStats, portalStatCardsToBannerStats } from "@/lib/portalStatCards";
import { ConfirmActionModal } from "@/components/ui/ConfirmActionModal";
import { SectorsTable, type SectorsSortKey, type SectorsSortDir } from "@/components/sectors/SectorsTable";
import SectorsFiltersBar, {
  EMPTY_SECTORS_FILTERS,
  type SectorsFilters,
} from "@/components/filters/SectorsFiltersBar";
import { api } from "@/lib/api";
import { formatApiError, formatSectorDeleteError } from "@/lib/formatApiError";
import { ensureAdminExportHasData } from "@/lib/adminExportToast";
import {
  downloadSectorsCsv,
  formatDateDdMmYyyy,
  type SectorExportRow,
} from "@/lib/sectorExport";
import { toast } from "@/lib/toast";
import { AddSectorDrawer, type AddSectorFormValues } from "@/components/sectors/AddSectorDrawer";
import { EditSectorDrawer, type EditSectorFormValues } from "@/components/sectors/EditSectorDrawer";
import { useModuleActions } from "@/hooks/useModuleActions";
import { resetAdminListSearchAfterAction } from "@/lib/resetAdminListSearchAfterAction";

type SectorRow = {
  id: string;
  sectorId: number;
  name: string;
  description?: string;
  status: boolean;
  /** Raw timestamp from API for export (created / updated). */
  dateSource?: string;
};

const SECTORS_API = "/api/sectors";

const SECTOR_LIST_FETCH_LIMIT = 200;

type ApiSectorItem = {
  id: number;
  name: string;
  description?: string;
  status: number;
};

function mapApiSectorToRow(item: ApiSectorItem): SectorRow {
  return {
    id: String(item.id),
    sectorId: item.id,
    name: item.name,
    description: item.description,
    status: item.status === 1,
  };
}

function normalizeSectorName(value: string): string {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

function parseSectorsListResponse(raw: unknown): {
  items: ApiSectorItem[];
  total: number;
} {
  if (raw == null || typeof raw !== "object") {
    return { items: [], total: 0 };
  }
  const o = raw as Record<string, unknown>;
  if (o.success === false) {
    const msg =
      typeof o.message === "string"
        ? o.message
        : Array.isArray(o.message)
          ? o.message.map(String).join(", ")
          : "Failed to load sectors";
    throw new Error(msg);
  }
  const data = o.data;
  const items = Array.isArray(data) ? (data as ApiSectorItem[]) : [];
  const total = typeof o.total === "number" ? o.total : items.length;
  return { items, total };
}

/** Shared list filters: sort, text search, status — not page/limit. */
function buildSectorsListFilterParams(
  sortKey: SectorsSortKey,
  sortDir: SectorsSortDir,
  textSearchTrimmed: string,
  filters: SectorsFilters
): Record<string, string | number> {
  const params: Record<string, string | number> = {
    order: sortDir,
  };
  if (sortKey === "name") {
    params.sortBy = "name";
  } else {
    params.sortBy = "id";
  }
  if (textSearchTrimmed) params.search = textSearchTrimmed;
  const hasActive = filters.status.includes("active");
  const hasInactive = filters.status.includes("inactive");
  if (hasActive && !hasInactive) params.status = 1;
  else if (!hasActive && hasInactive) params.status = 0;
  return params;
}

async function fetchAllSectorsMatchingListFilters(
  filterParams: Record<string, string | number>
): Promise<SectorRow[]> {
  const all: SectorRow[] = [];
  let pageNum = 1;
  let total = Number.POSITIVE_INFINITY;
  while (all.length < total && pageNum <= 100) {
    const { data: raw } = await api.get<unknown>(SECTORS_API, {
      params: {
        ...filterParams,
        page: pageNum,
        limit: SECTOR_LIST_FETCH_LIMIT,
      },
    });
    const { items, total: t } = parseSectorsListResponse(raw);
    total = t;
    if (!items.length) break;
    all.push(...items.map(mapApiSectorToRow));
    if (items.length < SECTOR_LIST_FETCH_LIMIT) break;
    pageNum += 1;
  }
  return all;
}

function filterSectorsByResourceTypeSelection(
  rows: SectorRow[],
  resourceTypeFilters: string[]
): SectorRow[] {
  if (!resourceTypeFilters.length) return rows;
  const want = new Set(resourceTypeFilters.map((n) => normalizeSectorName(n)));
  return rows.filter((r) => want.has(normalizeSectorName(r.name)));
}

function sortSectorRowsInMemory(
  rows: SectorRow[],
  sortKey: SectorsSortKey,
  sortDir: SectorsSortDir
): SectorRow[] {
  const data = [...rows];
  if (sortKey === "name") {
    data.sort((a, b) =>
      sortDir === "asc"
        ? a.name.localeCompare(b.name, undefined, { sensitivity: "base" })
        : b.name.localeCompare(a.name, undefined, { sensitivity: "base" })
    );
  } else if (sortKey === "status") {
    data.sort((a, b) => {
      const cmp = Number(a.status) - Number(b.status);
      return sortDir === "asc" ? cmp : -cmp;
    });
  } else {
    data.sort((a, b) => a.sectorId - b.sectorId);
    if (sortDir === "desc") data.reverse();
  }
  return data;
}

async function fetchDistinctSectorNamesForFilterDropdown(): Promise<
  { value: string; label: string }[]
> {
  const filterParams = buildSectorsListFilterParams(
    "name",
    "asc",
    "",
    EMPTY_SECTORS_FILTERS
  );
  const all = await fetchAllSectorsMatchingListFilters(filterParams);
  const names = new Set<string>();
  for (const r of all) {
    const n = String(r.name ?? "").trim();
    if (n) names.add(n);
  }
  return Array.from(names)
    .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }))
    .map((n) => ({ value: n, label: n }));
}

export default function SectorsPage() {
  const { can: canSector } = useModuleActions("manage-sectors");
  const [sectorList, setSectorList] = useState<SectorRow[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [totalFromApi, setTotalFromApi] = useState(0);
  const [editingSector, setEditingSector] = useState<SectorRow | null>(null);
  const [addDrawerOpen, setAddDrawerOpen] = useState(false);
  const [editDrawerOpen, setEditDrawerOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<SectorRow | null>(null);
  const [pendingStatus, setPendingStatus] = useState<SectorRow | null>(null);
  const [deletingSector, setDeletingSector] = useState(false);
  const [updatingSectorStatus, setUpdatingSectorStatus] = useState(false);
  const [page, setPage] = useState(1);
  /** Default: newest sectors first (by id descending on the # column). */
  const [sortKey, setSortKey] = useState<SectorsSortKey>("index");
  const [sortDir, setSortDir] = useState<SectorsSortDir>("desc");
  const [filters, setFilters] = useState<SectorsFilters>(EMPTY_SECTORS_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [resourceTypeFilterOptions, setResourceTypeFilterOptions] = useState<
    { value: string; label: string }[]
  >([]);
  const [sectorStats, setSectorStats] = useState({ total: 0, active: 0, inactive: 0 });
  const pageSize = 10;

  const activeFilterCount = filters.resourceType.length + filters.status.length;

  const refreshSectorStats = useCallback(async () => {
    try {
      const all = await fetchAllSectorsMatchingListFilters(
        buildSectorsListFilterParams("index", "desc", "", EMPTY_SECTORS_FILTERS)
      );
      setSectorStats({
        total: all.length,
        active: all.filter((s) => s.status).length,
        inactive: all.filter((s) => !s.status).length,
      });
    } catch {
      setSectorStats({ total: 0, active: 0, inactive: 0 });
    }
  }, []);

  useEffect(() => {
    void refreshSectorStats();
  }, [refreshSectorStats]);

  const refreshResourceTypeFilterOptions = useCallback(async () => {
    try {
      const next = await fetchDistinctSectorNamesForFilterDropdown();
      setResourceTypeFilterOptions(next);
    } catch {
      setResourceTypeFilterOptions([]);
    }
  }, []);

  useEffect(() => {
    void refreshResourceTypeFilterOptions();
  }, [refreshResourceTypeFilterOptions]);

  const loadSectors = useCallback(async (pageOverride?: number, opts?: { searchQueryOverride?: string }) => {
    const listPage = pageOverride ?? page;
    setListLoading(true);
    setListError(null);
    try {
      const textSearch =
        opts?.searchQueryOverride !== undefined
          ? opts.searchQueryOverride.trim()
          : searchQuery.trim();

      const filterParams = buildSectorsListFilterParams(
        sortKey,
        sortDir,
        textSearch,
        filters
      );

      if (filters.resourceType.length === 0) {
        const { data: raw } = await api.get<unknown>(SECTORS_API, {
          params: {
            ...filterParams,
            page: listPage,
            limit: pageSize,
          },
        });
        const { items, total } = parseSectorsListResponse(raw);
        let rows = items.map(mapApiSectorToRow);
        if (sortKey === "index") {
          rows = [...rows].sort((a, b) =>
            sortDir === "desc" ? b.sectorId - a.sectorId : a.sectorId - b.sectorId
          );
        } else if (sortKey === "status") {
          rows = [...rows].sort((a, b) => {
            const cmp = Number(a.status) - Number(b.status);
            return sortDir === "asc" ? cmp : -cmp;
          });
        }
        setSectorList(rows);
        setTotalFromApi(total);
        return;
      }

      const allMatching = await fetchAllSectorsMatchingListFilters(filterParams);
      const filtered = filterSectorsByResourceTypeSelection(
        allMatching,
        filters.resourceType
      );
      const sorted = sortSectorRowsInMemory(filtered, sortKey, sortDir);
      setTotalFromApi(sorted.length);
      const slice = sorted.slice((listPage - 1) * pageSize, listPage * pageSize);
      setSectorList(slice);
    } catch (e) {
      const msg = axios.isAxiosError(e)
        ? formatApiError(e)
        : e instanceof Error
          ? e.message
          : "Failed to load sectors";
      setListError(msg);
      setSectorList([]);
      setTotalFromApi(0);
    } finally {
      setListLoading(false);
    }
  }, [
    page,
    pageSize,
    searchQuery,
    filters.resourceType,
    filters.status,
    sortKey,
    sortDir,
  ]);

  useEffect(() => {
    void loadSectors();
  }, [loadSectors]);

  const totalItems = totalFromApi;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const startIndex = (currentPage - 1) * pageSize;

  useEffect(() => {
    if (totalItems > 0 && page > totalPages) {
      setPage(totalPages);
    }
  }, [totalItems, totalPages, page]);

  const handleExportExcel = async () => {
    try {
      const textSearch = searchQuery.trim();
      const filterParams = buildSectorsListFilterParams(
        sortKey,
        sortDir,
        textSearch,
        filters
      );

      let exportRowsSource = await fetchAllSectorsMatchingListFilters(filterParams);
      if (filters.resourceType.length > 0) {
        exportRowsSource = filterSectorsByResourceTypeSelection(
          exportRowsSource,
          filters.resourceType
        );
        exportRowsSource = sortSectorRowsInMemory(exportRowsSource, sortKey, sortDir);
      } else if (sortKey === "index") {
        exportRowsSource = [...exportRowsSource].sort((a, b) =>
          sortDir === "desc" ? b.sectorId - a.sectorId : a.sectorId - b.sectorId
        );
      } else if (sortKey === "status") {
        exportRowsSource = [...exportRowsSource].sort((a, b) => {
          const cmp = Number(a.status) - Number(b.status);
          return sortDir === "asc" ? cmp : -cmp;
        });
      }

      const exportRows: SectorExportRow[] = exportRowsSource.map((r) => ({
        name: r.name,
        description: String(r.description ?? "").trim(),
        status: r.status,
      }));

      if (!ensureAdminExportHasData(exportRows.length)) return;

      downloadSectorsCsv(exportRows);
      toast.success("Export downloaded");
    } catch (e) {
      const msg = axios.isAxiosError(e)
        ? formatApiError(e)
        : e instanceof Error
          ? e.message
          : "Export failed";
      toast.error(msg);
    }
  };

  const handleRequestToggleStatus = (row: SectorRow) => {
    setPendingStatus(row);
  };

  const handleStartEdit = (row: SectorRow) => {
    setEditingSector(row);
    setEditDrawerOpen(true);
  };

  const handleRequestDelete = (row: SectorRow) => {
    setPendingDelete(row);
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete || deletingSector) return;
    setDeletingSector(true);
    try {
      await api.delete(`${SECTORS_API}/${pendingDelete.id}`);
      setPendingDelete(null);
      await resetAdminListSearchAfterAction(
        { search: searchQuery, setSearchQuery, setPage },
        ({ cleared }) =>
          loadSectors(1, cleared ? { searchQueryOverride: "" } : undefined)
      );
      void refreshResourceTypeFilterOptions();
      void refreshSectorStats();
      toast.success("Sector deleted");
    } catch (e) {
      toast.error(formatSectorDeleteError(e));
    } finally {
      setDeletingSector(false);
    }
  };

  const handleCancelDelete = () => {
    if (deletingSector) return;
    setPendingDelete(null);
  };

  const handleConfirmStatus = async () => {
    if (!pendingStatus || updatingSectorStatus) return;
    setUpdatingSectorStatus(true);
    const nextStatus = pendingStatus.status ? 0 : 1;
    try {
      await api.patch(`${SECTORS_API}/${pendingStatus.id}/status`, {
        status: nextStatus,
      });
      setPendingStatus(null);
      await resetAdminListSearchAfterAction(
        { search: searchQuery, setSearchQuery, setPage },
        ({ cleared }) =>
          loadSectors(1, cleared ? { searchQueryOverride: "" } : undefined)
      );
      void refreshSectorStats();
      toast.success("Status updated");
    } catch (e) {
      const msg = axios.isAxiosError(e)
        ? formatApiError(e)
        : e instanceof Error
          ? e.message
          : "Update failed";
      toast.error(msg);
    } finally {
      setUpdatingSectorStatus(false);
    }
  };

  const handleCancelStatus = () => {
    setPendingStatus(null);
  };

  const hasDuplicateSectorName = useCallback(
    async (name: string, excludeId?: string): Promise<boolean> => {
      const normalized = normalizeSectorName(name);
      if (!normalized) return false;

      const localDuplicate = sectorList.some((s) => {
        if (excludeId && s.id === excludeId) return false;
        return normalizeSectorName(s.name) === normalized;
      });
      if (localDuplicate) return true;

      try {
        const params: Record<string, string | number> = {
          page: 1,
          limit: 100,
          order: "asc",
          sortBy: "name",
          search: name.trim(),
        };
        const { data: raw } = await api.get<unknown>(SECTORS_API, { params });
        const { items } = parseSectorsListResponse(raw);
        return items.some((item) => {
          const rowId = String(item.id);
          if (excludeId && rowId === excludeId) return false;
          return normalizeSectorName(item.name) === normalized;
        });
      } catch {
        return false;
      }
    },
    [sectorList],
  );

  const handleAddSave = async (values: AddSectorFormValues) => {
    try {
      const duplicateExists = await hasDuplicateSectorName(values.name);
      if (duplicateExists) {
        throw new Error("Name already exists");
      }
      await api.post(SECTORS_API, {
        name: values.name,
        description: values.description,
        status: values.status ? 1 : 0,
      });
      setPage(1);
      await loadSectors(1);
      void refreshResourceTypeFilterOptions();
      void refreshSectorStats();
      toast.success("Sector created");
    } catch (e) {
      if (axios.isAxiosError(e) && (e.response?.status === 400 || e.response?.status === 422)) {
        throw new Error(formatApiError(e));
      }
      const msg = axios.isAxiosError(e)
        ? formatApiError(e)
        : e instanceof Error
          ? e.message
          : "Create failed";
      if (/name already exists/i.test(msg)) {
        throw new Error("Name already exists");
      }
      toast.error(msg);
      throw e;
    }
  };

  const handleEditSave = async (_id: string, values: EditSectorFormValues) => {
    if (!editingSector?.id) return;
    try {
      const duplicateExists = await hasDuplicateSectorName(values.name, editingSector.id);
      if (duplicateExists) {
        throw new Error("Name already exists");
      }
      await api.put(`${SECTORS_API}/${editingSector.id}`, {
        name: values.name,
        description: values.description,
        status: values.status ? 1 : 0,
      });
      setEditingSector(null);
      await resetAdminListSearchAfterAction(
        { search: searchQuery, setSearchQuery, setPage },
        ({ cleared }) =>
          loadSectors(1, cleared ? { searchQueryOverride: "" } : undefined)
      );
      void refreshResourceTypeFilterOptions();
      void refreshSectorStats();
      toast.success("Sector updated");
    } catch (e) {
      if (axios.isAxiosError(e) && (e.response?.status === 400 || e.response?.status === 422)) {
        throw new Error(formatApiError(e));
      }
      const msg = axios.isAxiosError(e)
        ? formatApiError(e)
        : e instanceof Error
          ? e.message
          : "Update failed";
      if (/name already exists/i.test(msg)) {
        throw new Error("Name already exists");
      }
      toast.error(msg);
      throw e;
    }
  };

  const stats = buildTotalActiveInactiveStats({
    totalLabel: "Total Sectors",
    totalIcon: Layers,
    total: sectorStats.total,
    active: sectorStats.active,
    inactive: sectorStats.inactive,
  });

  return (
    <>
      <PortalPage>
        <PortalListPage
          bannerStats={portalStatCardsToBannerStats(stats)}
          breadcrumbLabel="Sectors"
          title="Sectors"
          subtitle="Manage Sectors"
          search={searchQuery}
          onSearchChange={(v) => {
            setSearchQuery(v);
            setPage(1);
          }}
          searchPlaceholder="Search sectors..."
          onExport={() => void handleExportExcel()}
          exportLabel="Excel"
          onAdd={() => {
            setAddDrawerOpen(true);
            setEditingSector(null);
          }}
          showAdd={canSector("add")}
          addLabel="Add New"
          showFilters
          filtersOpen={filtersOpen}
          onFiltersClick={() => setFiltersOpen((v) => !v)}
          filtersActive={activeFilterCount > 0}
          activeFilterCount={activeFilterCount}
          filterPanel={
            <SectorsFiltersBar
              title="Filter sectors"
              description="Narrow by resource type or status."
              activeFilterCount={activeFilterCount}
              appliedFilters={filters}
              resourceTypeOptions={resourceTypeFilterOptions}
              onApply={(next) => {
                setFilters(next);
                setPage(1);
              }}
              onReset={() => {
                setFilters(EMPTY_SECTORS_FILTERS);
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
          pageItemCount={sectorList.length}
          paginationDisabled={listLoading}
        >
          {listLoading ? (
            <p className="px-4 py-12 text-center text-sm text-[#8E8E93] dark:text-gray-400">
              Loading sectors…
            </p>
          ) : listError ? (
            <div className="mx-4 mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200">
              <p className="mb-2">{listError}</p>
              <Button type="button" variant="outline" size="sm" onClick={() => void loadSectors()}>
                Retry
              </Button>
            </div>
          ) : (
            <SectorsTable
              sectors={sectorList}
              startIndex={startIndex}
              onEdit={canSector("update") ? handleStartEdit : undefined}
              onToggleStatus={canSector("update") ? handleRequestToggleStatus : undefined}
              onDelete={canSector("delete") ? handleRequestDelete : undefined}
            />
          )}
        </PortalListPage>
      </PortalPage>

      <ConfirmActionModal
        open={!!pendingStatus}
        title={
          pendingStatus?.status
            ? "Set sector to inactive?"
            : "Set sector to active?"
        }
        description={
          pendingStatus ? (
            <>
              <span className="font-semibold text-gray-900 dark:text-gray-100">
                {pendingStatus.name}
              </span>
              {pendingStatus.status ? (
                <>
                  {" "}
                  Are you sure you want to inactive?
                </>
              ) : (
                <>
                  {" "}
                  will be marked active. You can turn it back off later using the
                  toggle.
                </>
              )}
            </>
          ) : null
        }
        confirmLabel={
          pendingStatus?.status ? "Yes, set inactive" : "Yes, set active"
        }
        confirmVariant={pendingStatus?.status ? "danger" : "primary"}
        onCancel={handleCancelStatus}
        onConfirm={handleConfirmStatus}
        isLoading={updatingSectorStatus}
        loadingConfirmLabel="Please wait..."
      />

      <AddSectorDrawer
        open={addDrawerOpen}
        onClose={() => {
          setAddDrawerOpen(false);
        }}
        onSave={handleAddSave}
      />

      <EditSectorDrawer
        open={editDrawerOpen && !!editingSector}
        onClose={() => {
          setEditDrawerOpen(false);
          setEditingSector(null);
        }}
        sector={editingSector}
        onSave={handleEditSave}
      />

      <ConfirmActionModal
        open={!!pendingDelete}
        title="Delete sector?"
        description={
          pendingDelete ? (
            <>
              <span className="font-semibold text-gray-900 dark:text-gray-100">
                {pendingDelete.name}
              </span>{" "}
              will be permanently deleted. This action cannot be undone.
            </>
          ) : null
        }
        confirmLabel="Yes, delete"
        confirmVariant="danger"
        onCancel={handleCancelDelete}
        onConfirm={handleConfirmDelete}
        isLoading={deletingSector}
        loadingConfirmLabel="Deleting..."
        closeOnBackdropClick={!deletingSector}
      />
    </>
  );
}
