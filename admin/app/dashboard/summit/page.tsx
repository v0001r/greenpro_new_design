"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import { toast } from "@/lib/toast";
import { adminPath } from "@/lib/adminBasePath";
import { ConfirmActionModal } from "@/components/ui/ConfirmActionModal";
import { PortalListPage } from "@/components/portal/portal-list-page";
import { PortalPage } from "@/components/portal/portal-page";
import { buildTotalActiveInactiveStats, portalStatCardsToBannerStats } from "@/lib/portalStatCards";
import { Presentation } from "lucide-react";
import {
  SummitsCategoryTable,
  summitStatusToActive,
  type SummitsSortDir,
  type SummitsSortKey,
  type SummitsTableRow,
} from "@/components/summit/SummitsCategoryTable";
import { EVENT_IMAGE_FALLBACK_SRC } from "@/lib/publicPath";
import {
  deleteSummit,
  isSummitListNotFoundError,
  listSummits,
  publishSummit,
} from "@/lib/summitApi";
import { formatApiError } from "@/lib/formatApiError";
import type { SummitListItem, SummitStatus } from "@/lib/summit.types";
import { resetAdminListSearchAfterAction } from "@/lib/resetAdminListSearchAfterAction";

const PAGE_SIZE = 10;

function formatSummitDate(val: string) {
  const raw = String(val ?? "").trim();
  if (!raw) return "—";
  const iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) return `${iso[3]}-${iso[2]}-${iso[1]}`;
  try {
    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toLocaleDateString(undefined, { day: "2-digit", month: "2-digit", year: "numeric" });
    }
  } catch {
    // ignore
  }
  return raw;
}

function toTableRow(item: SummitListItem): SummitsTableRow {
  return { ...item, statusActive: summitStatusToActive(item.status) };
}

export default function SummitListingPage() {
  const router = useRouter();
  const [summits, setSummits] = useState<SummitListItem[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [pendingDelete, setPendingDelete] = useState<SummitListItem | null>(null);
  const [pendingStatus, setPendingStatus] = useState<SummitsTableRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [sortKey, setSortKey] = useState<SummitsSortKey>("date");
  const [sortDir, setSortDir] = useState<SummitsSortDir>("desc");

  const loadSummits = useCallback(async () => {
    setListLoading(true);
    try {
      const { items } = await listSummits({ sort: "updated_at_desc", limit: 200 });
      setSummits(items);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 403) {
        toast.error("You do not have permission to view summits.");
      } else if (!isSummitListNotFoundError(err)) {
        toast.error(axios.isAxiosError(err) ? formatApiError(err) : "Failed to load summits");
      }
      setSummits([]);
    } finally {
      setListLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSummits();
  }, [loadSummits]);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleSort = (key: SummitsSortKey) => {
    setPage(1);
    setSortKey((currentKey) => {
      if (currentKey === key) {
        setSortDir((dir) => (dir === "asc" ? "desc" : "asc"));
        return currentKey;
      }
      setSortDir("asc");
      return key;
    });
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return summits;
    return summits.filter((e) => {
      const title = (e.title || "").toLowerCase();
      const slug = (e.slug || "").toLowerCase();
      const location = (e.location || "").toLowerCase();
      const year = (e.year || "").toLowerCase();
      return title.includes(q) || slug.includes(q) || location.includes(q) || year.includes(q);
    });
  }, [summits, search]);

  const sorted = useMemo(() => {
    const data = [...filtered];
    data.sort((a, b) => {
      let aVal: string | number | boolean = "";
      let bVal: string | number | boolean = "";

      if (sortKey === "date") {
        const aTime = a.date ? new Date(a.date).getTime() : 0;
        const bTime = b.date ? new Date(b.date).getTime() : 0;
        aVal = Number.isNaN(aTime) ? 0 : aTime;
        bVal = Number.isNaN(bTime) ? 0 : bTime;
      } else if (sortKey === "status") {
        aVal = summitStatusToActive(a.status);
        bVal = summitStatusToActive(b.status);
      } else {
        aVal = a[sortKey];
        bVal = b[sortKey];
      }

      if (typeof aVal === "string" && typeof bVal === "string") {
        const cmp = aVal.localeCompare(bVal);
        return sortDir === "asc" ? cmp : -cmp;
      }

      if (typeof aVal === "boolean" && typeof bVal === "boolean") {
        const cmp = (aVal ? 1 : 0) - (bVal ? 1 : 0);
        return sortDir === "asc" ? cmp : -cmp;
      }

      const cmp = (aVal as number) - (bVal as number);
      return sortDir === "asc" ? cmp : -cmp;
    });
    return data;
  }, [filtered, sortKey, sortDir]);

  const totalItems = sorted.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const paginated = useMemo(
    () => sorted.slice(startIndex, startIndex + PAGE_SIZE).map(toTableRow),
    [sorted, startIndex]
  );

  const confirmDelete = async () => {
    if (!pendingDelete || deleting) return;
    setDeleting(true);
    try {
      await deleteSummit(pendingDelete.id);
      toast.success("Summit deleted");
      setPendingDelete(null);
      await resetAdminListSearchAfterAction(
        { search, setSearch, setPage },
        () => loadSummits()
      );
    } catch (err) {
      toast.error(axios.isAxiosError(err) ? formatApiError(err) : "Delete failed");
    } finally {
      setDeleting(false);
    }
  };

  const confirmStatusChange = async () => {
    if (!pendingStatus || updatingStatus) return;
    setUpdatingStatus(true);
    const nextStatus: SummitStatus = pendingStatus.statusActive ? "inactive" : "active";
    try {
      await publishSummit(pendingStatus.id, nextStatus);
      toast.success(nextStatus === "active" ? "Summit activated" : "Summit deactivated");
      setPendingStatus(null);
      await resetAdminListSearchAfterAction(
        { search, setSearch, setPage },
        () => loadSummits()
      );
    } catch (err) {
      toast.error(axios.isAxiosError(err) ? formatApiError(err) : "Failed to update summit status");
    } finally {
      setUpdatingStatus(false);
    }
  };

  const stats = useMemo(() => {
    const active = summits.filter((s) => summitStatusToActive(s.status)).length;
    return buildTotalActiveInactiveStats({
      totalLabel: "Total Summits",
      totalIcon: Presentation,
      total: summits.length,
      active,
      inactive: summits.length - active,
    });
  }, [summits]);

  return (
    <>
      <PortalPage>
        <PortalListPage
          bannerStats={portalStatCardsToBannerStats(stats)}
        breadcrumbLabel="Summit"
        title="Summit"
        subtitle="Manage GreenPro summit listings"
        search={search}
        onSearchChange={handleSearchChange}
        searchPlaceholder="Search summits"
        showExport={false}
        onAdd={() => router.push("/dashboard/summit/new")}
        showAdd
        addLabel="Add Summit"
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setPage}
        totalItems={totalItems}
        startIndex={startIndex}
        pageItemCount={paginated.length}
        paginationDisabled={listLoading}
      >
        {listLoading ? (
          <p className="px-4 py-12 text-center text-sm text-[#8E8E93] dark:text-gray-400">
            Loading summits…
          </p>
        ) : (
          <SummitsCategoryTable
            rows={paginated}
            startIndex={startIndex}
            sortKey={sortKey}
            sortDir={sortDir}
            onSort={handleSort}
            onView={(row) =>
              window.open(
                adminPath(`/summit-preview/${row.id}`),
                "_blank",
                "noopener,noreferrer"
              )
            }
            onEdit={(row) => router.push(`/dashboard/summit/${row.id}`)}
            onDelete={(row) => setPendingDelete(row)}
            onToggleStatus={(row) => setPendingStatus(row)}
            formatSummitDate={formatSummitDate}
            imageFallbackSrc={EVENT_IMAGE_FALLBACK_SRC}
          />
        )}
      </PortalListPage>
      </PortalPage>

      <ConfirmActionModal
        open={!!pendingDelete}
        title="Delete summit?"
        description={
          pendingDelete ? (
            <span>
              Are you sure you want to delete{" "}
              <span className="font-semibold">{pendingDelete.title || "Untitled summit"}</span>?
              <br />
              You won&apos;t be able to revert this.
            </span>
          ) : null
        }
        cancelLabel="No"
        confirmLabel="Yes, Delete"
        confirmVariant="danger"
        isLoading={deleting}
        loadingConfirmLabel="Deleting…"
        onCancel={() => {
          if (deleting) return;
          setPendingDelete(null);
        }}
        onConfirm={() => void confirmDelete()}
      />

      <ConfirmActionModal
        open={!!pendingStatus}
        title={pendingStatus?.statusActive ? "Deactivate summit?" : "Activate summit?"}
        description={
          pendingStatus ? (
            <span>
              Are you sure you want to {pendingStatus.statusActive ? "deactivate" : "activate"}{" "}
              <span className="font-semibold">{pendingStatus.title || "Untitled summit"}</span>?
            </span>
          ) : null
        }
        cancelLabel="No"
        confirmLabel={
          pendingStatus?.statusActive ? "Yes, Deactivate" : "Yes, Activate"
        }
        confirmVariant={pendingStatus?.statusActive ? "danger" : "primary"}
        isLoading={updatingStatus}
        loadingConfirmLabel="Updating…"
        onCancel={() => {
          if (updatingStatus) return;
          setPendingStatus(null);
        }}
        onConfirm={() => void confirmStatusChange()}
      />
    </>
  );
}
