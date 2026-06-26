"use client";

import * as React from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import { toast } from "@/lib/toast";
import { FiEye, FiTrash2, FiX } from "react-icons/fi";
import { Button } from "@/components/ui/Button";
import { Tooltip } from "@/components/ui/Tooltip";
import { Switch } from "@/components/ui/Switch";
import { ConfirmActionModal } from "@/components/ui/ConfirmActionModal";
import { PortalListPage } from "@/components/portal/portal-list-page";
import { PortalPage } from "@/components/portal/portal-page";
import { buildTotalActiveInactiveStats, portalStatCardsToBannerStats } from "@/lib/portalStatCards";
import { Image } from "lucide-react";
import { BannersCategoryTable } from "@/components/banners/BannersCategoryTable";
import dynamic from "next/dynamic";
import {
  api,
  getPublicApiBaseUrl,
  getStoredToken,
  clearStoredTokens,
  setAuthToken,
} from "@/lib/api";
import {
  createBanner,
  deleteBannerById,
  parseBannerListResponse,
  updateBannerById,
  updateBannerStatus,
} from "@/lib/bannerApi";
import { formatApiError } from "@/lib/formatApiError";
import { ensureAdminExportHasData } from "@/lib/adminExportToast";
import { normalizeBannerDescriptionHtmlForSave } from "@/lib/bannerDescriptionHtml";
import { useModuleActions } from "@/hooks/useModuleActions";
import { resetAdminListSearchAfterAction } from "@/lib/resetAdminListSearchAfterAction";

type BannerRow = import("@/components/banners/BannerDrawers").BannerRow;

const BannerViewDrawer = dynamic(
  () => import("@/components/banners/BannerDrawers").then((m) => m.BannerViewDrawer),
  { ssr: false }
);
const AddBannerDrawer = dynamic(
  () => import("@/components/banners/BannerDrawers").then((m) => m.AddBannerDrawer),
  { ssr: false }
);
const EditBannerDrawer = dynamic(
  () => import("@/components/banners/BannerDrawers").then((m) => m.EditBannerDrawer),
  { ssr: false }
);

const stripHtmlToText = (value: string): string => {
  const raw = String(value ?? "");
  if (!raw) return "";
  return raw
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6]|tr)>/gi, "\n")
    .replace(/<li[^>]*>/gi, "• ")
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
};

export default function BannersPage() {
  const { can: canBanner } = useModuleActions("banners");
  const router = useRouter();
  const [rows, setRows] = React.useState<BannerRow[]>([]);
  const [listLoading, setListLoading] = React.useState(true);
  const [search, setSearch] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [viewBanner, setViewBanner] = React.useState<BannerRow | null>(null);
  const [addOpen, setAddOpen] = React.useState(false);
  const [addSaving, setAddSaving] = React.useState(false);
  const [editBanner, setEditBanner] = React.useState<BannerRow | null>(null);
  const [editSaving, setEditSaving] = React.useState(false);
  const [pendingDelete, setPendingDelete] = React.useState<BannerRow | null>(null);
  const [isDeletingBanner, setIsDeletingBanner] = React.useState(false);
  const [pendingStatus, setPendingStatus] = React.useState<BannerRow | null>(null);
  const [tableSort, setTableSort] = React.useState<{
    dir: "asc" | "desc" | null;
  }>({ dir: null });
  const pageSize = 10;

  const fetchBanners = React.useCallback(
    async (opts?: { silent?: boolean }) => {
      const base = getPublicApiBaseUrl();
      if (!base) {
        if (!opts?.silent) setListLoading(false);
        setRows([]);
        return;
      }
      const token = getStoredToken();
      if (!token) {
        if (!opts?.silent) setListLoading(false);
        setRows([]);
        return;
      }

      if (!opts?.silent) setListLoading(true);
      try {
        const candidates: Array<{ path: string; withAuth: boolean }> = [
          { path: "/admin/banner/list", withAuth: true },
          { path: "/banner/list", withAuth: true },
          { path: "/website/banner/list", withAuth: true },
          { path: "/website/banners/list", withAuth: true },
          // Some website/public routes reject staff/vendor token guards when auth header is present.
          { path: "/website/banner/list", withAuth: false },
          { path: "/website/banners/list", withAuth: false },
        ];
        let listData: unknown = null;
        let lastError: unknown = null;
        for (const candidate of candidates) {
          try {
            const { data } = await api.get<unknown>(
              candidate.path,
              candidate.withAuth
                ? { headers: { Authorization: `Bearer ${token}` } }
                : undefined
            );
            listData = data;
            lastError = null;
            break;
          } catch (err) {
            lastError = err;
            if (axios.isAxiosError(err)) {
              const status = err.response?.status ?? 0;
              const responseData = err.response?.data;
              const message =
                responseData && typeof responseData === "object" && "message" in responseData
                  ? String((responseData as { message?: unknown }).message ?? "").toLowerCase()
                  : "";
              // Some backends return 400 with token-shape guard text for wrong module endpoints.
              const canFallback =
                [400, 404, 405, 500].includes(status) ||
                message.includes("vendor id not found in token");
              if (canFallback) continue;
            }
            throw err;
          }
        }
        if (lastError) throw lastError;
        setRows(parseBannerListResponse(listData));
      } catch (err) {
        if (axios.isAxiosError(err) && err.response?.status === 401) {
          clearStoredTokens();
          setAuthToken(null);
          router.push("/login");
          return;
        }
        if (axios.isAxiosError(err)) {
          toast.error(formatApiError(err));
        }
        setRows([]);
      } finally {
        if (!opts?.silent) setListLoading(false);
      }
    },
    [router]
  );

  React.useEffect(() => {
    fetchBanners();
  }, [fetchBanners]);

  const filteredRows = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      [
        r.heading,
        r.description,
        r.targetUrl,
        r.imageUrl,
        r.status ? "active" : "inactive",
      ]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [rows, search]);

  const sortedRows = React.useMemo(() => {
    const data = [...filteredRows];
    if (tableSort.dir) {
      const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });
      data.sort((a, b) => {
        const cmp = collator.compare(a.heading, b.heading);
        return tableSort.dir === "asc" ? cmp : -cmp;
      });
      return data;
    }

    /** Default list order: newest first — higher numeric id first, then more recent timestamps. */
    data.sort((a, b) => {
      const idA = a.listNumber ?? 0;
      const idB = b.listNumber ?? 0;
      if (idB !== idA) return idB - idA;
      const ta = a.createdAt ?? 0;
      const tb = b.createdAt ?? 0;
      return tb - ta;
    });
    return data;
  }, [filteredRows, tableSort.dir]);

  const totalItems = sortedRows.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const startIndex = (currentPage - 1) * pageSize;
  const paginated = React.useMemo(
    () => sortedRows.slice(startIndex, startIndex + pageSize),
    [sortedRows, startIndex, pageSize]
  );

  const handleConfirmDelete = async () => {
    if (!pendingDelete || isDeletingBanner) return;

    const base = getPublicApiBaseUrl();
    if (!base) {
      toast.error(
        "API URL is not configured. Set NEXT_PUBLIC_API_BASE_URL (or NEXT_PUBLIC_API_URL) and restart the dev server."
      );
      return;
    }
    const token = getStoredToken();
    if (!token) {
      clearStoredTokens();
      setAuthToken(null);
      toast.error("Please login again.");
      router.push("/login");
      return;
    }

    const id = String(pendingDelete.id).trim();
    if (!id) {
      toast.error("This banner has no id; refresh the list and try again.");
      setPendingDelete(null);
      return;
    }

    setIsDeletingBanner(true);
    try {
      await deleteBannerById(id);
      await resetAdminListSearchAfterAction(
        { search, setSearch, setPage },
        () => fetchBanners({ silent: true })
      );
      toast.success("Banner deleted successfully");
      setPendingDelete(null);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        clearStoredTokens();
        setAuthToken(null);
        toast.error("Session expired. Please login again.");
        router.push("/login");
        return;
      }
      if (axios.isAxiosError(err)) {
        toast.error(formatApiError(err));
      } else {
        toast.error("Could not delete banner. Please try again.");
      }
    } finally {
      setIsDeletingBanner(false);
    }
  };

  const handleCancelDelete = () => {
    if (isDeletingBanner) return;
    setPendingDelete(null);
  };

  const handleConfirmStatus = async () => {
    if (!pendingStatus) return;

    const base = getPublicApiBaseUrl();
    if (!base) {
      toast.error(
        "API URL is not configured. Set NEXT_PUBLIC_API_BASE_URL (or NEXT_PUBLIC_API_URL) and restart the dev server."
      );
      return;
    }
    const token = getStoredToken();
    if (!token) {
      clearStoredTokens();
      setAuthToken(null);
      toast.error("Please login again.");
      router.push("/login");
      return;
    }

    const id = String(pendingStatus.id).trim();
    if (!id) {
      toast.error("This banner has no id; refresh the list and try again.");
      setPendingStatus(null);
      return;
    }

    const nextStatus = !pendingStatus.status;

    // Optimistic UI update.
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, status: nextStatus } : r)));
    setPendingStatus(null);

    try {
      // Ensure the auth header is present even if defaults weren't restored yet.
      await updateBannerStatus(id, nextStatus);
      await resetAdminListSearchAfterAction(
        { search, setSearch, setPage },
        () => fetchBanners({ silent: true })
      );
      toast.success(nextStatus ? "Banner activated successfully" : "Banner inactivated successfully");
    } catch (err) {
      // Revert on failure.
      setRows((prev) => prev.map((r) => (r.id === id ? { ...r, status: !nextStatus } : r)));

      if (axios.isAxiosError(err) && err.response?.status === 401) {
        clearStoredTokens();
        setAuthToken(null);
        toast.error("Session expired. Please login again.");
        router.push("/login");
        return;
      }
      if (axios.isAxiosError(err)) toast.error(formatApiError(err));
      else toast.error("Could not update banner status. Please try again.");
    }
  };

  const handleExport = async () => {
    if (!ensureAdminExportHasData(filteredRows.length)) return;

    const exportRows = filteredRows.map((r, idx) => ({
      "S.No": idx + 1,
      "Image URL": r.imageUrl,
      Heading: r.heading,
      "Banner Description": stripHtmlToText(r.description),
      Status: r.status ? "Active" : "Inactive",
    }));
    const XLSX = (await import("xlsx-js-style")).default;
    const ws = XLSX.utils.json_to_sheet(exportRows);
    ws["!cols"] = [{ wch: 8 }, { wch: 36 }, { wch: 28 }, { wch: 64 }, { wch: 12 }];

    const range = XLSX.utils.decode_range(ws["!ref"] ?? "A1");
    const lastCol = Math.min(range.e.c, 4);
    const headerFill = { patternType: "solid" as const, fgColor: { rgb: "FFF9FAFB" } };

    for (let row = range.s.r; row <= range.e.r; row += 1) {
      for (let col = range.s.c; col <= lastCol; col += 1) {
        const addr = XLSX.utils.encode_cell({ r: row, c: col });
        const cell = ws[addr] as import("xlsx").CellObject | undefined;
        if (!cell || cell.t === "z") continue;

        if (row === 0) {
          cell.s = {
            font: { name: "Arial", sz: 11, bold: true, color: { rgb: "FF6B7280" } },
            alignment: {
              vertical: "center",
              horizontal: col === 4 ? "center" : "left",
              wrapText: false,
            },
            fill: headerFill,
          };
          continue;
        }

        const isStatus = col === 4;
        const isHeading = col === 2;
        const isDesc = col === 3;
        const isSno = col === 0;
        const bodyColor = isSno
          ? "FF6B7280"
          : isDesc
            ? "FF4B5563"
            : isHeading
              ? "FF1F2937"
              : "FF111827";

        cell.s = {
          font: { name: "Arial", sz: 11, bold: isHeading, color: { rgb: bodyColor } },
          alignment: {
            vertical: "top",
            horizontal: isStatus ? "center" : "left",
            wrapText: isDesc,
          },
        };
      }
    }

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Banners");
    XLSX.writeFile(wb, `banners-${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const stats = React.useMemo(() => {
    const active = rows.filter((r) => r.status).length;
    return buildTotalActiveInactiveStats({
      totalLabel: "Total Banners",
      totalIcon: Image,
      total: rows.length,
      active,
      inactive: rows.length - active,
    });
  }, [rows]);

  return (
    <>
      <PortalPage>
        <PortalListPage
          bannerStats={portalStatCardsToBannerStats(stats)}
        breadcrumbLabel="Banners"
        title="Banners"
        subtitle="Manage website banners"
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search by heading, URL, description"
        onExport={() => void handleExport()}
        onAdd={() => setAddOpen(true)}
        showAdd={canBanner("add")}
        addLabel="Add Banner"
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setPage}
        totalItems={totalItems}
        startIndex={startIndex}
        pageItemCount={paginated.length}
        paginationDisabled={listLoading}
        className="max-w-full overflow-x-hidden"
      >
        {listLoading ? (
          <p className="px-4 py-12 text-center text-sm text-[#8E8E93] dark:text-gray-400">
            Loading banners…
          </p>
        ) : (
          <BannersCategoryTable
            rows={paginated}
            startIndex={startIndex}
            onView={(row) => setViewBanner(row)}
            onEdit={canBanner("update") ? (row) => setEditBanner(row) : undefined}
            onToggleStatus={canBanner("update") ? (row) => setPendingStatus(row) : undefined}
            onDelete={canBanner("delete") ? (row) => setPendingDelete(row) : undefined}
            sortDir={tableSort.dir}
            onSortChange={(dir) => {
              setTableSort({ dir });
              setPage(1);
            }}
          />
        )}
      </PortalListPage>
      </PortalPage>

      <BannerViewDrawer
        open={!!viewBanner}
        bannerId={viewBanner?.id ?? null}
        fallbackBanner={viewBanner}
        onClose={() => setViewBanner(null)}
      />

      <AddBannerDrawer
        open={addOpen}
        saving={addSaving}
        existingBannersForHeadingCheck={rows}
        onClose={() => {
          if (!addSaving) setAddOpen(false);
        }}
        onSave={async (values) => {
          const base = getPublicApiBaseUrl();
          if (!base) {
            toast.error(
              "API URL is not configured. Set NEXT_PUBLIC_API_BASE_URL (or NEXT_PUBLIC_API_URL) and restart the dev server."
            );
            throw new Error("no api");
          }
          const token = getStoredToken();
          if (!token) {
            clearStoredTokens();
            setAuthToken(null);
            toast.error("Please login again.");
            router.push("/login");
            throw new Error("no token");
          }

          const payload = {
            image: values.image,
            imageUrl: values.imageUrl,
            heading: values.heading,
            description: normalizeBannerDescriptionHtmlForSave(values.description),
            sequenceNumber: values.sequenceNumber,
          };

          setAddSaving(true);
          try {
            await createBanner(payload);
            await resetAdminListSearchAfterAction(
              { search, setSearch, setPage },
              () => fetchBanners({ silent: true })
            );
            toast.success("Banner created successfully");
          } catch (err) {
            if (axios.isAxiosError(err) && err.response?.status === 401) {
              clearStoredTokens();
              setAuthToken(null);
              toast.error("Session expired. Please login again.");
              router.push("/login");
            } else if (axios.isAxiosError(err)) {
              toast.error(formatApiError(err));
            } else {
              toast.error("Could not create banner. Please try again.");
            }
            throw err;
          } finally {
            setAddSaving(false);
          }
        }}
      />

      <EditBannerDrawer
        open={!!editBanner}
        banner={editBanner}
        saving={editSaving}
        existingBannersForHeadingCheck={rows}
        onClose={() => {
          if (!editSaving) setEditBanner(null);
        }}
        onSave={async (id, values) => {
          const base = getPublicApiBaseUrl();
          if (!base) {
            toast.error(
              "API URL is not configured. Set NEXT_PUBLIC_API_BASE_URL (or NEXT_PUBLIC_API_URL) and restart the dev server."
            );
            throw new Error("no api");
          }
          const token = getStoredToken();
          if (!token) {
            clearStoredTokens();
            setAuthToken(null);
            toast.error("Please login again.");
            router.push("/login");
            throw new Error("no token");
          }

          setEditSaving(true);
          try {
            await updateBannerById(id, {
              ...values,
              imageUrl: values.image ? "" : values.imageUrl,
              description: normalizeBannerDescriptionHtmlForSave(values.description),
            });
            await resetAdminListSearchAfterAction(
              { search, setSearch, setPage },
              () => fetchBanners({ silent: true })
            );
            toast.success("Banner updated successfully");
          } catch (err) {
            if (axios.isAxiosError(err) && err.response?.status === 401) {
              clearStoredTokens();
              setAuthToken(null);
              toast.error("Session expired. Please login again.");
              router.push("/login");
            } else if (axios.isAxiosError(err)) {
              toast.error(formatApiError(err));
            } else {
              toast.error("Could not update banner. Please try again.");
            }
            throw err;
          } finally {
            setEditSaving(false);
          }
        }}
      />

      <ConfirmActionModal
        open={!!pendingDelete}
        title="Delete banner?"
        description={
          pendingDelete ? (
            <span>
              Are you sure you want to delete{" "}
              <span className="font-semibold">"{pendingDelete.heading}"</span>?
              <br />
              You won't be able to revert this.
            </span>
          ) : null
        }
        cancelLabel="No"
        confirmLabel="Yes, Delete"
        confirmVariant="danger"
        onCancel={handleCancelDelete}
        onConfirm={handleConfirmDelete}
        isLoading={isDeletingBanner}
        loadingConfirmLabel="Deleting…"
      />

      <ConfirmActionModal
        open={!!pendingStatus}
        title={pendingStatus?.status ? "Deactivate banner?" : "Activate banner?"}
        description={
          pendingStatus ? (
            <span>
              Are you sure you want to {pendingStatus.status ? "deactivate" : "activate"}{" "}
              <span className="font-semibold">"{pendingStatus.heading}"</span>?
            </span>
          ) : null
        }
        cancelLabel="No"
        confirmLabel={pendingStatus?.status ? "Yes, Deactivate" : "Yes, Activate"}
        confirmVariant={pendingStatus?.status ? "danger" : "primary"}
        onCancel={() => setPendingStatus(null)}
        onConfirm={handleConfirmStatus}
      />
    </>
  );
}

