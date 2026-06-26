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
  deleteUnverifiedManufacturer,
  fetchAllManufacturerListPages,
  getManufacturerById,
  listManufacturers,
  manufacturerMatchesListSearchBar,
  type ManufacturerRecord,
  updateManufacturerWithImage,
  verifyManufacturer,
} from "@/lib/manufacturerApi";
import { formatApiError } from "@/lib/formatApiError";
import { ensureAdminExportHasData } from "@/lib/adminExportToast";
import { getManufacturerVendorFieldErrorsFromApi } from "@/lib/manufacturerEditEmailValidation";
import { ConfirmActionModal } from "@/components/ui/ConfirmActionModal";
import { EditManufacturerDrawer } from "@/components/manufacturers/EditManufacturerDrawer";
import { useModuleActions } from "@/hooks/useModuleActions";
import { resetAdminListSearchAfterAction } from "@/lib/resetAdminListSearchAfterAction";

export default function UnverifiedVendorsPage() {
  const { can: canManufacturer } = useModuleActions("manufacturers");
  const [manufacturers, setManufacturers] = useState<ManufacturerRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [total, setTotal] = useState(0);
  const [editingManufacturer, setEditingManufacturer] = useState<ManufacturerRecord | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = useState<ManufacturerRecord | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [pendingVerifyTarget, setPendingVerifyTarget] = useState<ManufacturerRecord | null>(
    null
  );
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [exportBusy, setExportBusy] = useState(false);
  const [appliedFilters, setAppliedFilters] = useState<ManufacturersFilters>(
    EMPTY_MANUFACTURERS_FILTERS
  );
  const [manufacturerStats, setManufacturerStats] = useState({
    total: 0,
    active: 0,
    inactive: 0,
  });
  const editFetchSeq = useRef(0);

  const filteredManufacturers = useMemo(() => {
    const needle = search.trim();
    if (!needle) return manufacturers;
    return manufacturers.filter((m) => manufacturerMatchesListSearchBar(m, needle));
  }, [manufacturers, search]);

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

  const totalPages = useMemo(() => {
    const needle = search.trim();
    const count = needle ? filteredManufacturers.length : total || 0;
    return Math.max(1, Math.ceil(count / pageSize));
  }, [search, filteredManufacturers.length, total, pageSize]);
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const startIndex = (currentPage - 1) * pageSize;

  const tableManufacturers = useMemo(() => {
    const needle = search.trim();
    if (!needle) return filteredManufacturers;
    return filteredManufacturers.slice(startIndex, startIndex + pageSize);
  }, [filteredManufacturers, search, startIndex, pageSize]);

  type LoadManufacturersOpts = {
    page?: number;
    search?: string;
    filters?: ManufacturersFilters;
  };

  const fetchUnverifiedServerPage = useCallback(
    async (pageToLoad: number, filters: ManufacturersFilters) => {
      setLoading(true);
      try {
        const res = await listManufacturers({
          page: pageToLoad,
          limit: pageSize,
          scope: "unverified",
          status: buildManufacturerStatusQuery(filters.vendorStatus),
          manufacturerName: filters.name.trim() || undefined,
          gpInternalId: filters.manufacturerId.trim() || undefined,
          manufacturerInitial: filters.initial.trim() || undefined,
          sortBy: "createdAt",
          order: "desc",
        });
        setManufacturers(Array.isArray(res.data) ? res.data : []);
        setTotal(Number(res.total ?? 0));
      } catch (e) {
        setManufacturers([]);
        setTotal(0);
        if (axios.isAxiosError(e)) toast.error(formatApiError(e));
        else toast.error("Failed to load unverified manufacturers");
      } finally {
        setLoading(false);
      }
    },
    [pageSize]
  );

  const fetchUnverifiedClientSearch = useCallback(
    async (filters: ManufacturersFilters, needle: string) => {
      setLoading(true);
      try {
        const allRaw = await fetchAllManufacturerListPages({
          scope: "unverified",
          status: buildManufacturerStatusQuery(filters.vendorStatus),
          manufacturerName: filters.name.trim() || undefined,
          gpInternalId: filters.manufacturerId.trim() || undefined,
          manufacturerInitial: filters.initial.trim() || undefined,
          sortBy: "createdAt",
          order: "desc",
        });
        const matched = allRaw.filter((m) => manufacturerMatchesListSearchBar(m, needle));
        setManufacturers(matched);
        setTotal(matched.length);
      } catch (e) {
        setManufacturers([]);
        setTotal(0);
        if (axios.isAxiosError(e)) toast.error(formatApiError(e));
        else toast.error("Failed to load unverified manufacturers");
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const refreshManufacturerStats = useCallback(async () => {
    try {
      const [allRes, activeRes, inactiveRes] = await Promise.all([
        listManufacturers({ page: 1, limit: 1, scope: "unverified" }),
        listManufacturers({ page: 1, limit: 1, scope: "unverified", status: "active" }),
        listManufacturers({ page: 1, limit: 1, scope: "unverified", status: "inactive" }),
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

  useEffect(() => {
    void refreshManufacturerStats();
  }, [refreshManufacturerStats]);

  useEffect(() => {
    if (search.trim()) return;
    void fetchUnverifiedServerPage(currentPage, appliedFilters);
  }, [currentPage, appliedFilters, search, fetchUnverifiedServerPage]);

  useEffect(() => {
    const needle = search.trim();
    if (!needle) return;
    void fetchUnverifiedClientSearch(appliedFilters, needle);
  }, [search, appliedFilters, fetchUnverifiedClientSearch]);

  const loadManufacturers = useCallback(
    async (opts?: LoadManufacturersOpts) => {
      const pageToLoad = opts?.page ?? currentPage;
      const searchVal = (opts?.search ?? search).trim();
      const filters = opts?.filters ?? appliedFilters;
      if (searchVal) {
        await fetchUnverifiedClientSearch(filters, searchVal);
      } else {
        await fetchUnverifiedServerPage(pageToLoad, filters);
      }
    },
    [currentPage, search, appliedFilters, fetchUnverifiedServerPage, fetchUnverifiedClientSearch]
  );

  const handleExportExcel = async () => {
    setExportBusy(true);
    try {
      const XLSX = await import("xlsx");
      const searchVal = search.trim();
      const allRaw = await fetchAllManufacturerListPages({
        scope: "unverified",
        status: buildManufacturerStatusQuery(appliedFilters.vendorStatus),
        manufacturerName: appliedFilters.name.trim() || undefined,
        gpInternalId: appliedFilters.manufacturerId.trim() || undefined,
        manufacturerInitial: appliedFilters.initial.trim() || undefined,
        sortBy: "createdAt",
        order: "desc",
      });
      const exportRows = searchVal
        ? allRaw.filter((m) => manufacturerMatchesListSearchBar(m, searchVal))
        : allRaw;
      if (!ensureAdminExportHasData(exportRows.length)) return;

      const exportData = exportRows.map((m, idx) => ({
        "S.No": idx + 1,
        "Manufacturer Name": m.manufacturerName,
        "GP Internal ID": m.gpInternalId ?? "",
        "Vendor Name": m.vendor_name ?? "",
        "Vendor Email": m.vendor_email ?? "",
        "Vendor Phone": m.vendor_phone ?? "",
      }));
      const ws = XLSX.utils.json_to_sheet(exportData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Unverified Manufacturers");
      XLSX.writeFile(wb, "unverified_manufacturers.xlsx");
      toast.success("Exported successfully");
    } catch (e) {
      if (axios.isAxiosError(e)) toast.error(formatApiError(e));
      else toast.error("Export failed");
    } finally {
      setExportBusy(false);
    }
  };

  const displayTotal = search.trim() ? filteredManufacturers.length : total;

  const stats = buildTotalActiveInactiveStats({
    totalLabel: "Total Unverified",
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
          breadcrumbLabel="Unverified Manufacturers"
          title="Unverified Manufacturers"
          subtitle="Review and verify pending manufacturer registrations"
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
          onPageChange={setPage}
          totalItems={displayTotal}
          startIndex={startIndex}
          pageItemCount={tableManufacturers.length}
          paginationDisabled={loading}
        >
          {loading ? (
            <p className="px-4 py-12 text-center text-sm text-[#8E8E93] dark:text-gray-400">
              Loading manufacturers…
            </p>
          ) : (
            <ManufacturersTable
              manufacturers={tableManufacturers}
              startIndex={startIndex}
              onToggleStatus={canManufacturer("update") ? (m) => setPendingVerifyTarget(m) : undefined}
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
              onDelete={canManufacturer("delete") ? (m) => setDeleteTarget(m) : undefined}
              emptyMessage="No unverified manufacturers found."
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
              { search, setSearch, setPage },
              ({ cleared }) =>
                loadManufacturers({
                  page: cleared ? 1 : currentPage,
                  search: cleared ? "" : undefined,
                })
            );
            void refreshManufacturerStats();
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
        open={!!pendingVerifyTarget}
        title="Verify manufacturer?"
        description={
          pendingVerifyTarget ? (
            <>
              <span className="font-semibold text-gray-900 dark:text-gray-100">
                {pendingVerifyTarget.manufacturerName}
              </span>{" "}
              will be verified and marked active.
            </>
          ) : null
        }
        confirmLabel="Yes, verify"
        confirmVariant="primary"
        onCancel={() => {
          if (verifying) return;
          setPendingVerifyTarget(null);
        }}
        onConfirm={async () => {
          if (!pendingVerifyTarget || verifying) return;
          try {
            setVerifying(true);
            await verifyManufacturer(pendingVerifyTarget._id);
            toast.success("Manufacturer verified");
            setPendingVerifyTarget(null);
            await resetAdminListSearchAfterAction(
              { search, setSearch, setPage },
              ({ cleared }) =>
                loadManufacturers({
                  page: cleared ? 1 : currentPage,
                  search: cleared ? "" : undefined,
                })
            );
            void refreshManufacturerStats();
          } catch (e) {
            if (axios.isAxiosError(e)) toast.error(formatApiError(e));
            else toast.error("Failed to verify manufacturer");
          } finally {
            setVerifying(false);
          }
        }}
        isLoading={verifying}
      />

      <ConfirmActionModal
        open={!!deleteTarget}
        title="Delete manufacturer?"
        description={
          deleteTarget ? (
            <>
              <span className="font-semibold text-gray-900 dark:text-gray-100">
                {deleteTarget.manufacturerName}
              </span>{" "}
              will be permanently deleted. This action cannot be undone.
            </>
          ) : null
        }
        confirmLabel="Yes, delete"
        confirmVariant="danger"
        isLoading={deleting}
        loadingConfirmLabel="Deleting..."
        closeOnBackdropClick={!deleting}
        onCancel={() => {
          if (deleting) return;
          setDeleteTarget(null);
        }}
        onConfirm={async () => {
          if (!deleteTarget) return;
          try {
            setDeleting(true);
            await deleteUnverifiedManufacturer(deleteTarget._id);
            toast.success("Manufacturer deleted");
            setDeleteTarget(null);
            setAppliedFilters(EMPTY_MANUFACTURERS_FILTERS);
            await resetAdminListSearchAfterAction(
              { search, setSearch, setPage },
              ({ cleared }) =>
                loadManufacturers({
                  page: 1,
                  search: cleared ? "" : undefined,
                  filters: EMPTY_MANUFACTURERS_FILTERS,
                })
            );
            void refreshManufacturerStats();
          } catch (e) {
            if (axios.isAxiosError(e)) toast.error(formatApiError(e));
            else toast.error("Failed to delete manufacturer");
          } finally {
            setDeleting(false);
          }
        }}
      />
    </>
  );
}

