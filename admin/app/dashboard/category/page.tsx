"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import axios from "axios";
import { FolderTree, Layers } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { PortalListPage } from "@/components/portal/portal-list-page";
import { PortalPage } from "@/components/portal/portal-page";
import { buildTotalActiveInactiveStats, portalStatCardsToBannerStats } from "@/lib/portalStatCards";
import { ConfirmActionModal } from "@/components/ui/ConfirmActionModal";
import { Tooltip } from "@/components/ui/Tooltip";
import { AddCategoryDrawer, type AddCategoryFormValues } from "@/components/category/AddCategoryDrawer";
import { fetchSectorOptions } from "@/components/category/AddCategoryDrawer";
import { EditCategoryDrawer } from "@/components/category/EditCategoryDrawer";
import { CategoriesTable, type CategoryRow } from "@/components/category/CategoriesTable";
import { ViewCategoryDrawer } from "@/components/category/ViewCategoryDrawer";
import CategoriesFiltersBar, {
  EMPTY_CATEGORIES_FILTERS,
  type CategoriesFilters,
} from "@/components/filters/CategoriesFiltersBar";
import { api, getPublicApiBaseUrl, patchMultipart, postMultipart } from "@/lib/api";
import { downloadCategoriesCsv } from "@/lib/categoryExport";
import { ensureAdminExportHasData } from "@/lib/adminExportToast";
import { formatApiError } from "@/lib/formatApiError";
import { resolveMediaUrl } from "@/lib/resolveMediaUrl";
import { toast } from "@/lib/toast";
import { RAW_MATERIALS_OPTIONS } from "@/components/category/AddCategoryDrawer";
import { useModuleActions } from "@/hooks/useModuleActions";
import { resetAdminListSearchAfterAction } from "@/lib/resetAdminListSearchAfterAction";

function parseAddCategoryResponse(data: unknown): {
  category_id?: number;
  category_name?: string;
  category_image?: string;
  category_raw_material_forms?: string;
  category_status?: number;
  sector?: number;
} {
  if (data == null || typeof data !== "object") {
    return data as never;
  }
  const o = data as Record<string, unknown>;
  if (o.success === false) {
    const msg =
      typeof o.message === "string"
        ? o.message
        : Array.isArray(o.message)
          ? o.message.map(String).join(", ")
          : "Request failed";
    throw new Error(msg);
  }
  if (o.data != null && typeof o.data === "object") {
    return o.data as typeof o & {
      category_id?: number;
      category_name?: string;
    };
  }
  return data as typeof o & {
    category_id?: number;
    category_name?: string;
  };
}

const ADD_CATEGORY_PATH =
  (typeof process !== "undefined" &&
    process.env.NEXT_PUBLIC_ADD_CATEGORY_PATH?.trim()) ||
  "/addCategory";

const LIST_CATEGORIES_PATH =
  (typeof process !== "undefined" &&
    process.env.NEXT_PUBLIC_CATEGORIES_LIST_PATH?.trim()) ||
  "/categories";

type ApiCategoryItem = {
  _id: string;
  category_id: number;
  category_name: string;
  category_image: string;
  /** Full URL from API when provided; preferred for display. */
  category_image_url?: string;
  category_raw_material_forms: string;
  category_status: number;
  sector: number;
  created_date?: string;
  updated_date?: string;
};

function resolveCategoryImageUrl(raw: string | undefined | null): string | null {
  const url = resolveMediaUrl(raw);
  return url || null;
}

function parseRawMaterialFormIds(forms: string): string[] {
  if (!forms?.trim()) return [];
  const out: string[] = [];
  for (const part of forms.split(",")) {
    const n = parseInt(part.trim(), 10);
    if (!Number.isFinite(n) || n < 1) continue;
    const label = RAW_MATERIALS_OPTIONS[n - 1];
    if (label) out.push(label);
  }
  return out;
}

function selectedRawMaterialsToIds(selected: string[]): number[] {
  return selected
    .map((label) =>
      RAW_MATERIALS_OPTIONS.indexOf(label as (typeof RAW_MATERIALS_OPTIONS)[number])
    )
    .filter((idx) => idx >= 0)
    .map((idx) => idx + 1)
    .sort((a, b) => a - b);
}

function parseCreatedDateMs(created: string | undefined): number {
  if (!created?.trim()) return 0;
  const normalized = created.includes("T") ? created : created.replace(" ", "T");
  const t = Date.parse(normalized);
  return Number.isFinite(t) ? t : 0;
}

/** Prefer created time from common API field names; fall back to updated time. */
function pickCategoryCreatedAtMs(item: ApiCategoryItem): number {
  const row = item as unknown as Record<string, unknown>;
  const candidates: unknown[] = [
    item.created_date,
    row.created_at,
    row.createdAt,
    row.createdDate,
    row.created_on,
    item.updated_date,
    row.updated_at,
    row.updatedAt,
  ];
  for (const c of candidates) {
    if (c == null || c === "") continue;
    const ms = parseCreatedDateMs(typeof c === "string" ? c : String(c));
    if (ms > 0) return ms;
  }
  return 0;
}

function mapApiCategoryToRow(item: ApiCategoryItem): CategoryRow {
  const row = item as unknown as Record<string, unknown>;
  const idRaw = row._id ?? row.id ?? item.category_id;
  const imageFromApi = item.category_image_url?.trim();
  const imageUrl =
    imageFromApi && imageFromApi.length > 0
      ? imageFromApi
      : resolveCategoryImageUrl(item.category_image) ?? undefined;
  return {
    id: String(idRaw ?? ""),
    categoryId: item.category_id,
    name: item.category_name,
    imageUrl,
    rawMaterialForms: parseRawMaterialFormIds(item.category_raw_material_forms),
    status: item.category_status === 1,
    sector: String(item.sector),
    description: "",
    productCount: 0,
    vendorCount: 0,
    createdAt: pickCategoryCreatedAtMs(item),
  };
}

function parseCategoriesListResponse(raw: unknown): ApiCategoryItem[] {
  if (raw == null || typeof raw !== "object") return [];
  const o = raw as Record<string, unknown>;
  if (o.success === false) {
    const msg =
      typeof o.message === "string"
        ? o.message
        : Array.isArray(o.message)
          ? o.message.map(String).join(", ")
          : "Failed to load categories";
    throw new Error(msg);
  }
  const data = o.data;
  if (Array.isArray(data)) return data as ApiCategoryItem[];
  if (data && typeof data === "object") {
    const d = data as Record<string, unknown>;
    if (Array.isArray(d.items)) return d.items as ApiCategoryItem[];
    if (Array.isArray(d.rows)) return d.rows as ApiCategoryItem[];
    if (Array.isArray(d.categories)) return d.categories as ApiCategoryItem[];
    if (Array.isArray(d.data)) return d.data as ApiCategoryItem[];
  }
  if (Array.isArray(o.items)) return o.items as ApiCategoryItem[];
  if (Array.isArray(o.rows)) return o.rows as ApiCategoryItem[];
  if (Array.isArray(o.categories)) return o.categories as ApiCategoryItem[];
  return [];
}

const CATEGORY_LIST_FALLBACK_PATHS = [
  "/categories",
  "/category",
  "/category/list",
  "/categories/list",
];

function buildCategoryListPaths(): string[] {
  const set = new Set<string>();
  const primary = LIST_CATEGORIES_PATH?.trim();
  if (primary) set.add(primary);
  CATEGORY_LIST_FALLBACK_PATHS.forEach((p) => set.add(p));
  return Array.from(set);
}

export default function CategoryPage() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryRow | null>(null);
  const [viewingCategory, setViewingCategory] = useState<CategoryRow | null>(null);
  const [viewDrawerOpen, setViewDrawerOpen] = useState(false);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [pendingDelete, setPendingDelete] = useState<CategoryRow | null>(null);
  const [pendingDeactivate, setPendingDeactivate] = useState<CategoryRow | null>(
    null
  );
  const [pendingActivate, setPendingActivate] = useState<CategoryRow | null>(null);
  const [deletingCategory, setDeletingCategory] = useState(false);
  const [updatingCategoryStatus, setUpdatingCategoryStatus] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [appliedFilters, setAppliedFilters] = useState<CategoriesFilters>(
    EMPTY_CATEGORIES_FILTERS
  );
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [exportBusy, setExportBusy] = useState(false);
  const [tableSort, setTableSort] = useState<{
    dir: "asc" | "desc" | null;
  }>({ dir: null });
  const [sectorFilterOptions, setSectorFilterOptions] = useState<
    { value: string; label: string }[]
  >([{ value: "", label: "All" }]);
  const { can: canCategory } = useModuleActions("categories");

  const loadCategories = useCallback(async () => {
    setListLoading(true);
    setListError(null);
    try {
      const params: Record<string, string | number> = {};
      if (appliedFilters.sectors.length === 1) {
        params.sector = Number(appliedFilters.sectors[0]);
      } else if (appliedFilters.sectors.length > 1) {
        params.sectors = appliedFilters.sectors.join(",");
      }
      const hasActive = appliedFilters.status.includes("active");
      const hasInactive = appliedFilters.status.includes("inactive");
      if (hasActive && !hasInactive) {
        params.status = 1;
      } else if (!hasActive && hasInactive) {
        params.status = 0;
      }
      const rawMaterialIds = selectedRawMaterialsToIds(appliedFilters.rawMaterialForms);
      if (rawMaterialIds.length > 0) {
        params.raw_material = rawMaterialIds.join(",");
      }

      let raw: unknown = null;
      let lastErr: unknown = null;
      const paths = buildCategoryListPaths();
      for (const path of paths) {
        try {
          const res = await api.get<unknown>(path, { params });
          raw = res.data;
          lastErr = null;
          break;
        } catch (err) {
          if (axios.isAxiosError(err) && err.response?.status === 404) {
            lastErr = err;
            continue;
          }
          throw err;
        }
      }
      if (lastErr) throw lastErr;
      const items = parseCategoriesListResponse(raw);
      setCategories(items.map(mapApiCategoryToRow));
    } catch (e) {
      const msg = axios.isAxiosError(e)
        ? formatApiError(e)
        : e instanceof Error
          ? e.message
          : "Failed to load categories";
      setListError(msg);
      setCategories([]);
    } finally {
      setListLoading(false);
    }
  }, [
    appliedFilters.sectors,
    appliedFilters.status,
    appliedFilters.rawMaterialForms,
  ]);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const options = await fetchSectorOptions();
      if (cancelled) return;
      setSectorFilterOptions([
        { value: "", label: "All" },
        ...options
          .filter((o) => o.value !== "")
          .map((o) => ({ value: o.value, label: o.label })),
      ]);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const activeFilterCount =
    appliedFilters.sectors.length +
    appliedFilters.status.length +
    appliedFilters.rawMaterialForms.length;

  const searchedAndFiltered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return categories.filter((c) => {
      const hasActive = appliedFilters.status.includes("active");
      const hasInactive = appliedFilters.status.includes("inactive");
      const matchesStatus =
        appliedFilters.status.length === 0 ||
        (hasActive && hasInactive) ||
        (hasActive ? c.status : !c.status);
      const matchesSector =
        appliedFilters.sectors.length === 0 ||
        appliedFilters.sectors.includes(c.sector ?? "");
      const matchesRawMaterial =
        appliedFilters.rawMaterialForms.length === 0 ||
        appliedFilters.rawMaterialForms.some((x) =>
          c.rawMaterialForms.includes(x)
        );
      if (!matchesStatus || !matchesSector || !matchesRawMaterial) return false;
      if (!q) return true;
      const name = c.name.toLowerCase();
      const desc = (c.description ?? "").toLowerCase();
      return name.includes(q) || desc.includes(q);
    });
  }, [
    categories,
    searchQuery,
    appliedFilters.status,
    appliedFilters.sectors,
    appliedFilters.rawMaterialForms,
  ]);

  const sortedCategories = useMemo(() => {
    const data = [...searchedAndFiltered];
    if (tableSort.dir) {
      const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });
      data.sort((a, b) => {
        const cmp = collator.compare(a.name, b.name);
        return tableSort.dir === "asc" ? cmp : -cmp;
      });
      return data;
    }

    /** Default list order: newest first — higher numeric id first, then more recent timestamps. */
    data.sort((a, b) => {
      const idA = a.categoryId ?? 0;
      const idB = b.categoryId ?? 0;
      if (idB !== idA) return idB - idA;
      const ta = a.createdAt ?? 0;
      const tb = b.createdAt ?? 0;
      return tb - ta;
    });
    return data;
  }, [searchedAndFiltered, tableSort.dir]);

  const totalItems = sortedCategories.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedCategories = sortedCategories.slice(
    startIndex,
    startIndex + pageSize
  );

  const existingCategoriesForNameCheck = useMemo(
    () => categories.map((c) => ({ id: c.id, name: c.name })),
    [categories]
  );

  const handleSave = async (values: AddCategoryFormValues) => {
    const selectedRawMaterials = (Object.keys(values.rawMaterials) as string[]).filter(
      (key) => values.rawMaterials[key]
    );

    const formIds = selectedRawMaterials
      .map((key) =>
        RAW_MATERIALS_OPTIONS.indexOf(key as (typeof RAW_MATERIALS_OPTIONS)[number])
      )
      .filter((idx) => idx >= 0)
      .map((idx) => idx + 1)
      .sort((a, b) => a - b);
    const category_raw_material_forms = formIds.join(",");

    const sectorNum = parseInt(values.sector, 10);
    const sector = Number.isFinite(sectorNum) ? sectorNum : 1;

    const fd = new FormData();
    fd.append("category_name", values.categoryName.trim());
    fd.append("category_raw_material_forms", category_raw_material_forms);
    fd.append("category_status", "1");
    fd.append("sector", String(sector));
    if (values.image) {
      fd.append("image", values.image);
    }

    const { data: rawData } = await postMultipart<unknown>(ADD_CATEGORY_PATH, fd);
    parseAddCategoryResponse(rawData);
    await resetAdminListSearchAfterAction(
      { search: searchQuery, setSearchQuery, setPage },
      () => loadCategories()
    );
    setTableSort({ dir: null });
    setPage(1);
    toast.success("Category added successfully");
  };

  const handleToggleStatus = async (row: CategoryRow, next: boolean) => {
    if (row.status && !next) {
      setPendingActivate(null);
      setPendingDeactivate(row);
      return;
    }
    if (!row.status && next) {
      setPendingDeactivate(null);
      setPendingActivate(row);
      return;
    }
  };

  const handleConfirmDeactivate = async () => {
    if (!pendingDeactivate) return;
    setUpdatingCategoryStatus(true);
    try {
      await api.patch(`/categories/${pendingDeactivate.id}/status`, {
        category_status: 0,
      });
      await resetAdminListSearchAfterAction(
        { search: searchQuery, setSearchQuery, setPage },
        () => loadCategories()
      );
      toast.success("Category set to inactive");
      setPendingDeactivate(null);
    } catch (e) {
      toast.error(
        axios.isAxiosError(e) ? formatApiError(e) : "Failed to update status"
      );
    } finally {
      setUpdatingCategoryStatus(false);
    }
  };

  const handleCancelDeactivate = () => {
    setPendingDeactivate(null);
  };

  const handleConfirmActivate = async () => {
    if (!pendingActivate) return;
    setUpdatingCategoryStatus(true);
    try {
      await api.patch(`/categories/${pendingActivate.id}/status`, {
        category_status: 1,
      });
      await resetAdminListSearchAfterAction(
        { search: searchQuery, setSearchQuery, setPage },
        () => loadCategories()
      );
      toast.success("Category set to active");
      setPendingActivate(null);
    } catch (e) {
      toast.error(
        axios.isAxiosError(e) ? formatApiError(e) : "Failed to update status"
      );
    } finally {
      setUpdatingCategoryStatus(false);
    }
  };

  const handleCancelActivate = () => {
    setPendingActivate(null);
  };

  const handleEdit = (row: CategoryRow) => {
    setEditingCategory(row);
  };

  const handleView = (row: CategoryRow) => {
    setViewingCategory(row);
    setViewDrawerOpen(true);
  };

  const handleDelete = (row: CategoryRow) => {
    setPendingDelete(row);
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setDeletingCategory(true);
    try {
      await api.delete(`/categories/${pendingDelete.id}`);
      await resetAdminListSearchAfterAction(
        { search: searchQuery, setSearchQuery, setPage },
        () => loadCategories()
      );
      toast.success("Category deleted");
      setPendingDelete(null);
    } catch (e) {
      toast.error(
        axios.isAxiosError(e) ? formatApiError(e) : "Failed to delete category"
      );
    } finally {
      setDeletingCategory(false);
    }
  };

  const handleCancelDelete = () => {
    if (deletingCategory) return;
    setPendingDelete(null);
  };

  const handleEditSave = async (id: string, values: AddCategoryFormValues) => {
    const existing = categories.find((c) => c.id === id);
    if (!existing) return;

    const selectedRawMaterials = (Object.keys(values.rawMaterials) as string[]).filter(
      (key) => values.rawMaterials[key]
    );
    const formIds = selectedRawMaterials
      .map((key) =>
        RAW_MATERIALS_OPTIONS.indexOf(key as (typeof RAW_MATERIALS_OPTIONS)[number])
      )
      .filter((idx) => idx >= 0)
      .map((idx) => idx + 1)
      .sort((a, b) => a - b);
    const category_raw_material_forms = formIds.join(",");

    const sectorNum = parseInt(values.sector, 10);
    const sector = Number.isFinite(sectorNum) ? sectorNum : 1;

    const fd = new FormData();
    fd.append("category_name", values.categoryName.trim());
    fd.append("category_raw_material_forms", category_raw_material_forms);
    fd.append("category_status", existing.status ? "1" : "0");
    fd.append("sector", String(sector));
    if (values.image) {
      fd.append("image", values.image);
    }
    if (values.removeExistingImage && !values.image) {
      // Backend compatibility: support common remove flags.
      fd.append("remove_image", "1");
      fd.append("delete_image", "1");
      fd.append("category_image", "");
    }

    const { data: rawData } = await patchMultipart<unknown>(
      `/categories/${id}`,
      fd
    );
    parseAddCategoryResponse(rawData);
    await resetAdminListSearchAfterAction(
      { search: searchQuery, setSearchQuery, setPage },
      () => loadCategories()
    );
    toast.success("Category updated successfully");
    setEditingCategory(null);
  };

  const handleExport = () => {
    setExportBusy(true);
    try {
      if (!ensureAdminExportHasData(sortedCategories.length)) return;
      downloadCategoriesCsv(sortedCategories);
      toast.success("Export downloaded");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Export failed";
      toast.error(msg);
    } finally {
      setExportBusy(false);
    }
  };

  const activeCount = categories.filter((c) => c.status).length;
  const inactiveCount = categories.length - activeCount;

  const stats = [
    ...buildTotalActiveInactiveStats({
      totalLabel: "Total Categories",
      totalIcon: FolderTree,
      total: categories.length,
      active: activeCount,
      inactive: inactiveCount,
      activeMonthlyDates: categories.filter((c) => c.status).map((c) => c.createdAt),
      inactiveMonthlyDates: categories.filter((c) => !c.status).map((c) => c.createdAt),
    }),
    {
      label: "Raw Material Forms",
      value: RAW_MATERIALS_OPTIONS.length,
      icon: Layers,
      iconWrapperClassName: "bg-amber-50 dark:bg-amber-950/40",
      iconClassName: "text-amber-600 dark:text-amber-400",
      visual: "sparkline" as const,
      chartColor: "#D97706",
      sparkBase: RAW_MATERIALS_OPTIONS.length,
      trendLabel: "Types",
      trendPositive: true,
    },
  ];

  return (
    <>
      <PortalPage>
        <PortalListPage
          bannerStats={portalStatCardsToBannerStats(stats)}
          breadcrumbLabel="Categories"
          title="Categories"
          subtitle="Manage product categories"
          search={searchQuery}
          onSearchChange={(v) => {
            setSearchQuery(v);
            setPage(1);
          }}
          searchPlaceholder="Search categories..."
          onExport={() => void handleExport()}
          showExport={!exportBusy}
          onAdd={() => setDrawerOpen(true)}
          showAdd={canCategory("add")}
          addLabel="Add New"
          showFilters
          filtersOpen={filtersOpen}
          onFiltersClick={() => setFiltersOpen((v) => !v)}
          filtersActive={activeFilterCount > 0}
          activeFilterCount={activeFilterCount}
          filterPanel={
            <CategoriesFiltersBar
              title="Filter categories"
              variant="portal"
              activeFilterCount={activeFilterCount}
              appliedFilters={appliedFilters}
              sectorOptions={sectorFilterOptions}
              onApply={(next) => {
                setAppliedFilters(next);
                setPage(1);
              }}
              onReset={() => {
                setAppliedFilters(EMPTY_CATEGORIES_FILTERS);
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
          pageItemCount={paginatedCategories.length}
          paginationDisabled={listLoading}
        >
          {listLoading ? (
            <p className="px-4 py-12 text-center text-sm text-[#8E8E93] dark:text-gray-400">
              Loading categories…
            </p>
          ) : listError ? (
            <div className="mx-4 mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200">
              <p className="mb-2">{listError}</p>
              <Button type="button" variant="outline" size="sm" onClick={() => void loadCategories()}>
                Retry
              </Button>
            </div>
          ) : (
            <CategoriesTable
              categories={paginatedCategories}
              startIndex={startIndex}
              onToggleStatus={canCategory("update") ? handleToggleStatus : undefined}
              onEdit={canCategory("update") ? handleEdit : undefined}
              onView={handleView}
              onDelete={canCategory("delete") ? handleDelete : undefined}
              sortDir={tableSort.dir}
              onSortChange={(dir) => {
                setTableSort({ dir });
                setPage(1);
              }}
            />
          )}
        </PortalListPage>
      </PortalPage>

      <AddCategoryDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onSave={handleSave}
        existingCategoriesForNameCheck={existingCategoriesForNameCheck}
      />

      <EditCategoryDrawer
        open={!!editingCategory}
        onClose={() => setEditingCategory(null)}
        category={editingCategory}
        onSave={handleEditSave}
        existingCategoriesForNameCheck={existingCategoriesForNameCheck}
      />

      <ViewCategoryDrawer
        open={viewDrawerOpen}
        onClose={() => {
          setViewDrawerOpen(false);
          setViewingCategory(null);
        }}
        category={viewingCategory}
      />

      <ConfirmActionModal
        open={!!pendingDelete}
        title="Delete category?"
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
        isLoading={deletingCategory}
        loadingConfirmLabel="Deleting..."
        closeOnBackdropClick={!deletingCategory}
      />

      <ConfirmActionModal
        open={!!pendingDeactivate}
        title="Set category to inactive?"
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
        onConfirm={handleConfirmDeactivate}
        isLoading={updatingCategoryStatus}
      />

      <ConfirmActionModal
        open={!!pendingActivate}
        title="Set category to active?"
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
        onConfirm={handleConfirmActivate}
        isLoading={updatingCategoryStatus}
      />
    </>
  );
}
