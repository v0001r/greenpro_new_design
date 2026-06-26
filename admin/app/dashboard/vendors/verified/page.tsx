"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import { Factory } from "lucide-react";
import { PortalListPage } from "@/components/portal/portal-list-page";
import { PortalPage } from "@/components/portal/portal-page";
import { buildTotalActiveInactiveStats, portalStatCardsToBannerStats } from "@/lib/portalStatCards";
import { toast } from "@/lib/toast";
import { ManufacturersTable } from "@/components/manufacturers/ManufacturersTable";
import ManufacturersFiltersBar, {
  EMPTY_MANUFACTURERS_FILTERS,
  type ManufacturersFilters,
} from "@/components/filters/ManufacturersFiltersBar";
import {
  buildManufacturerStatusQuery,
  fetchAllManufacturerListPages,
  filterManufacturersByStatus,
  getManufacturerById,
  isManufacturerVendorActive,
  listManufacturers,
  manufacturerMatchesListSearchBar,
  type ManufacturerRecord,
  sortManufacturersByVerifiedRecency,
  toggleVerifiedManufacturerActive,
  updateManufacturerWithImage,
} from "@/lib/manufacturerApi";
import { formatApiError } from "@/lib/formatApiError";
import { ensureAdminExportHasData } from "@/lib/adminExportToast";
import { getManufacturerVendorFieldErrorsFromApi } from "@/lib/manufacturerEditEmailValidation";
import { ConfirmActionModal } from "@/components/ui/ConfirmActionModal";
import { EditManufacturerDrawer } from "@/components/manufacturers/EditManufacturerDrawer";
import { useModuleActions } from "@/hooks/useModuleActions";
import { resetAdminListSearchAfterAction } from "@/lib/resetAdminListSearchAfterAction";

type VerifiedManufacturersTableSort = {
  key: "manufacturerId" | "name" | "initial" | null;
  dir: "asc" | "desc";
};

function getManufacturerTableSortInitial(m: ManufacturerRecord): string {
  const direct = String(m.manufacturerInitial ?? "").trim();
  if (direct) return direct;
  const parts = String(m.manufacturerName ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return "";
  const init =
    parts.length === 1
      ? parts[0].slice(0, 3)
      : `${parts[0][0] ?? ""}${parts[1][0] ?? ""}${parts[2]?.[0] ?? ""}`;
  return init.toUpperCase().slice(0, 5);
}

function sortVerifiedManufacturersForTable(
  rows: ManufacturerRecord[],
  tableSort: VerifiedManufacturersTableSort
): ManufacturerRecord[] {
  const key = tableSort.key;
  if (!key) return sortManufacturersByVerifiedRecency([...rows]);

  const dir = tableSort.dir === "asc" ? 1 : -1;
  const copy = [...rows];
  copy.sort((a, b) => {
    const av =
      key === "manufacturerId"
        ? String(a.gpInternalId ?? "").trim()
        : key === "name"
          ? String(a.manufacturerName ?? "").trim()
          : getManufacturerTableSortInitial(a);
    const bv =
      key === "manufacturerId"
        ? String(b.gpInternalId ?? "").trim()
        : key === "name"
          ? String(b.manufacturerName ?? "").trim()
          : getManufacturerTableSortInitial(b);

    const aEmpty = av.length === 0;
    const bEmpty = bv.length === 0;
    if (aEmpty && !bEmpty) return 1;
    if (!aEmpty && bEmpty) return -1;

    return dir * av.localeCompare(bv, undefined, { sensitivity: "base", numeric: true });
  });
  return copy;
}

export default function VerifiedVendorsPage() {
  const { can: canManufacturer } = useModuleActions("manufacturers");
  const [manufacturers, setManufacturers] = useState<ManufacturerRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [editingManufacturer, setEditingManufacturer] = useState<ManufacturerRecord | null>(
    null
  );
  const [savingEdit, setSavingEdit] = useState(false);
  const [pendingStatusTarget, setPendingStatusTarget] = useState<ManufacturerRecord | null>(
    null
  );
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [exportBusy, setExportBusy] = useState(false);
  const [appliedFilters, setAppliedFilters] = useState<ManufacturersFilters>(
    EMPTY_MANUFACTURERS_FILTERS
  );
  const [tableSort] = useState<VerifiedManufacturersTableSort>({
    key: null,
    dir: "asc",
  });
  const [manufacturerStats, setManufacturerStats] = useState({
    total: 0,
    active: 0,
    inactive: 0,
  });
  const editFetchSeq = useRef(0);
  const listFetchSeq = useRef(0);
  const appliedFiltersRef = useRef(appliedFilters);
  const debouncedSearchRef = useRef(debouncedSearch);
  appliedFiltersRef.current = appliedFilters;
  debouncedSearchRef.current = debouncedSearch;

  const filteredManufacturers = useMemo(() => {
    const needle = debouncedSearch.trim();
    if (!needle) return manufacturers;
    return manufacturers.filter((m) => manufacturerMatchesListSearchBar(m, needle));
  }, [manufacturers, debouncedSearch]);

  const sortedManufacturers = useMemo(
    () => sortVerifiedManufacturersForTable(filteredManufacturers, tableSort),
    [filteredManufacturers, tableSort]
  );

  const filtersActive = useMemo(
    () =>
      !!appliedFilters.manufacturerId.trim() ||
      !!appliedFilters.initial.trim() ||
      !!appliedFilters.name.trim() ||
      appliedFilters.vendorStatus.length > 0,
    [appliedFilters]
  );

  const activeFilterCount =
    (appliedFilters.manufacturerId.trim() ? 1 : 0) +
    (appliedFilters.initial.trim() ? 1 : 0) +
    (appliedFilters.name.trim() ? 1 : 0) +
    appliedFilters.vendorStatus.length;

  const currentPage = Math.min(Math.max(1, page), totalPages);
  const startIndex = (currentPage - 1) * pageSize;

  type LoadManufacturersOpts = {
    page: number;
    search?: string;
    filters?: ManufacturersFilters;
  };

  const loadManufacturers = useCallback(async (opts: LoadManufacturersOpts & { page: number }) => {
    const seq = ++listFetchSeq.current;
    const pageToLoad = opts.page;
    const searchVal = (opts.search ?? debouncedSearchRef.current).trim();
    const filters = opts.filters ?? appliedFiltersRef.current;
    const statusQuery = buildManufacturerStatusQuery(filters.vendorStatus);

    setLoading(true);
    try {
      const res = await listManufacturers({
        page: pageToLoad,
        limit: pageSize,
        scope: "verified",
        status: statusQuery,
        search: searchVal || undefined,
        manufacturerName: filters.name.trim() || undefined,
        gpInternalId: filters.manufacturerId.trim() || undefined,
        manufacturerInitial: filters.initial.trim() || undefined,
        sortBy: "updatedAt",
        order: "desc",
      });
      if (seq !== listFetchSeq.current) return;

      const rows = sortManufacturersByVerifiedRecency(
        filterManufacturersByStatus(Array.isArray(res.data) ? res.data : [], statusQuery)
      );
      setManufacturers(rows);
      setTotal(Number(res.total ?? 0));
      setTotalPages(Math.max(1, Number(res.totalPages ?? 1)));
      setPage(pageToLoad);
    } catch (e) {
      if (seq !== listFetchSeq.current) return;
      setManufacturers([]);
      setTotal(0);
      setTotalPages(1);
      if (axios.isAxiosError(e)) toast.error(formatApiError(e));
      else toast.error("Failed to load verified manufacturers");
    } finally {
      if (seq === listFetchSeq.current) setLoading(false);
    }
  }, [pageSize]);

  const refreshManufacturerStats = useCallback(async () => {
    try {
      const [allRes, activeRes, inactiveRes] = await Promise.all([
        listManufacturers({ page: 1, limit: 1, scope: "verified" }),
        listManufacturers({ page: 1, limit: 1, scope: "verified", status: "active" }),
        listManufacturers({ page: 1, limit: 1, scope: "verified", status: "inactive" }),
      ]);
      setManufacturerStats({
        total: Number(allRes.total ?? 0),
        active: Number(activeRes.total ?? 0),
        inactive: Number(inactiveRes.total ?? 0),
      });
    } catch {
      setManufacturerStats({ total: 0, active: 0, inactive: 0 });
    }
  }, []);

  const goToPage = useCallback(
    (nextPage: number) => {
      const safe = Math.max(1, nextPage);
      setPage(safe);
      void loadManufacturers({ page: safe });
    },
    [loadManufacturers]
  );

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    void refreshManufacturerStats();
  }, [refreshManufacturerStats]);

  /** Reset to page 1 only when search/filters change — not when paginating. */
  useEffect(() => {
    void loadManufacturers({ page: 1 });
  }, [debouncedSearch, appliedFilters, loadManufacturers]);

  const handleExportExcel = async () => {
    setExportBusy(true);
    try {
      const XLSX = await import("xlsx");
      const statusQuery = buildManufacturerStatusQuery(appliedFilters.vendorStatus);
      const searchVal = debouncedSearch.trim();
      const allRaw = await fetchAllManufacturerListPages({
        scope: "verified",
        status: statusQuery,
        search: searchVal || undefined,
        manufacturerName: appliedFilters.name.trim() || undefined,
        gpInternalId: appliedFilters.manufacturerId.trim() || undefined,
        manufacturerInitial: appliedFilters.initial.trim() || undefined,
        sortBy: "updatedAt",
        order: "desc",
      });
      let exportRows = sortManufacturersByVerifiedRecency(
        filterManufacturersByStatus(allRaw, statusQuery)
      );
      if (searchVal) {
        exportRows = exportRows.filter((m) => manufacturerMatchesListSearchBar(m, searchVal));
      }
      exportRows = sortVerifiedManufacturersForTable(exportRows, tableSort);

      if (!ensureAdminExportHasData(exportRows.length)) return;

      const exportData = exportRows.map((m) => {
        const phone = String(m.vendor_phone ?? "").trim();
        const email = String(m.vendor_email ?? "").trim();
        return {
          "Manufacturer ID": m.gpInternalId?.trim() ? m.gpInternalId : "Pending",
          Name: m.manufacturerName ?? "",
          Contact: phone || "—",
          Email: email || "—",
          Initial: getManufacturerTableSortInitial(m) || "—",
        };
      });
      const ws = XLSX.utils.json_to_sheet(exportData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Verified Manufacturers");
      XLSX.writeFile(wb, "verified_manufacturers.xlsx");
      toast.success("Exported successfully");
    } catch (e) {
      if (axios.isAxiosError(e)) toast.error(formatApiError(e));
      else toast.error("Export failed");
    } finally {
      setExportBusy(false);
    }
  };

  const stats = buildTotalActiveInactiveStats({
    totalLabel: "Total Manufacturers",
    totalIcon: Factory,
    total: manufacturerStats.total,
    active: manufacturerStats.active,
    inactive: manufacturerStats.inactive,
  });

  return (
    <>
      <PortalPage>
        <PortalListPage
          bannerStats={portalStatCardsToBannerStats(stats)}
          breadcrumbLabel="Manufacturers"
          title="Manufacturers"
          subtitle="Manage manufacturer registrations and verification"
          search={search}
          onSearchChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          searchPlaceholder="Search manufacturers..."
          onExport={() => void handleExportExcel()}
          showExport={!exportBusy}
          showAdd={false}
          addLabel="Add New Manufacturer"
          showFilters
          filtersOpen={filtersOpen}
          onFiltersClick={() => setFiltersOpen((v) => !v)}
          filtersActive={activeFilterCount > 0}
          activeFilterCount={activeFilterCount}
          filterPanel={
            <ManufacturersFiltersBar
              title="Filter manufacturers"
              variant="portal"
              activeFilterCount={activeFilterCount}
              appliedFilters={appliedFilters}
              filtersActive={filtersActive}
              open={filtersOpen}
              onOpenChange={setFiltersOpen}
              showButton={false}
              applyPending={loading}
              onApply={(next) => {
                setAppliedFilters({ ...next });
                setPage(1);
              }}
              onReset={() => {
                setAppliedFilters(EMPTY_MANUFACTURERS_FILTERS);
                setPage(1);
              }}
            />
          }
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={goToPage}
          totalItems={total}
          startIndex={startIndex}
          pageItemCount={manufacturers.length}
          paginationDisabled={loading}
        >
          {loading ? (
            <p className="px-4 py-12 text-center text-sm text-[#8E8E93] dark:text-gray-400">
              Loading manufacturers…
            </p>
          ) : (
            <ManufacturersTable
              manufacturers={sortedManufacturers}
              startIndex={startIndex}
              showDelete={false}
              onToggleStatus={canManufacturer("update") ? (m) => setPendingStatusTarget(m) : undefined}
              onEdit={
                canManufacturer("update")
                  ? async (m) => {
                      setEditingManufacturer(m);
                      const seq = ++editFetchSeq.current;
                      try {
                        const full = await getManufacturerById(m._id);
                        if (seq !== editFetchSeq.current) return;
                        setEditingManufacturer(full);
                      } catch (e) {
                        if (seq !== editFetchSeq.current) return;
                        if (axios.isAxiosError(e)) toast.error(formatApiError(e));
                        else toast.error("Failed to load manufacturer details");
                      }
                    }
                  : undefined
              }
            />
          )}
        </PortalListPage>
      </PortalPage>

      <EditManufacturerDrawer
        open={!!editingManufacturer}
        manufacturer={editingManufacturer}
        onClose={() => setEditingManufacturer(null)}
        saving={savingEdit}
        onSave={async (payload) => {
          if (!editingManufacturer) return;
          try {
            setSavingEdit(true);
            await updateManufacturerWithImage(editingManufacturer._id, payload);
            toast.success("Manufacturer updated");
            setEditingManufacturer(null);
            await resetAdminListSearchAfterAction(
              {
                search: [search, debouncedSearch],
                setSearch,
                setSearchDebounced: setDebouncedSearch,
                setPage,
              },
              ({ cleared }) =>
                loadManufacturers({
                  page: cleared ? 1 : currentPage,
                  search: cleared ? "" : undefined,
                })
            );
          } catch (e) {
            const fieldErrs = getManufacturerVendorFieldErrorsFromApi(e);
            if (fieldErrs.vendorEmail || fieldErrs.vendorPhone) {
              throw e;
            }
            if (axios.isAxiosError(e)) toast.error(formatApiError(e));
            else toast.error("Failed to update manufacturer");
          } finally {
            setSavingEdit(false);
          }
        }}
      />

      <ConfirmActionModal
        open={!!pendingStatusTarget}
        title={
          pendingStatusTarget && isManufacturerVendorActive(pendingStatusTarget)
            ? "Set manufacturer to inactive?"
            : "Set manufacturer to active?"
        }
        description={
          pendingStatusTarget ? (
            <>
              <span className="font-semibold text-gray-900 dark:text-gray-100">
                {pendingStatusTarget.manufacturerName}
              </span>{" "}
              {isManufacturerVendorActive(pendingStatusTarget)
                ? "will be marked inactive?"
                : "will be marked active?"}
            </>
          ) : null
        }
        confirmLabel={
          pendingStatusTarget && isManufacturerVendorActive(pendingStatusTarget)
            ? "Yes, set inactive"
            : "Yes, set active"
        }
        confirmVariant={
          pendingStatusTarget && isManufacturerVendorActive(pendingStatusTarget)
            ? "danger"
            : "primary"
        }
        onCancel={() => {
          if (updatingStatus) return;
          setPendingStatusTarget(null);
        }}
        onConfirm={async () => {
          if (!pendingStatusTarget || updatingStatus) return;
          try {
            setUpdatingStatus(true);
            const nextActive = !isManufacturerVendorActive(pendingStatusTarget);
            await toggleVerifiedManufacturerActive(pendingStatusTarget._id, nextActive);
            toast.success("Manufacturer status updated");
            setPendingStatusTarget(null);
            await resetAdminListSearchAfterAction(
              {
                search: [search, debouncedSearch],
                setSearch,
                setSearchDebounced: setDebouncedSearch,
                setPage,
              },
              ({ cleared }) =>
                loadManufacturers({
                  page: cleared ? 1 : currentPage,
                  search: cleared ? "" : undefined,
                })
            );
            void refreshManufacturerStats();
          } catch (e) {
            if (axios.isAxiosError(e)) toast.error(formatApiError(e));
            else toast.error("Failed to update status");
          } finally {
            setUpdatingStatus(false);
          }
        }}
        isLoading={updatingStatus}
      />
    </>
  );
}
