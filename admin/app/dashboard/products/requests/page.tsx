"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { PortalListPage } from "@/components/portal/portal-list-page";
import { ProductNameChangeRequestsTable } from "@/components/products/ProductNameChangeRequestsTable";
import { toast } from "@/lib/toast";
import { ConfirmActionModal } from "@/components/ui/ConfirmActionModal";
import AdminProductsEoiViewModal from "@/components/products/AdminProductsEoiViewModal";
import { fetchAdminEoiViewDetails, type AdminEoiViewRecord } from "@/lib/adminEoiViewDetails";
import {
  listProductNameChangeRequests,
  matchesProductNameChangeRequestSearch,
  type ProductNameChangeRequestRow,
  updateProductNameChangeRequestStatus,
} from "@/lib/productNameChangeRequests";
import { resetAdminListSearchAfterAction } from "@/lib/resetAdminListSearchAfterAction";

function eoiViewHasDetails(view: AdminEoiViewRecord): boolean {
  const fields = [
    view.phone,
    view.email,
    view.location,
    view.state,
    view.city,
    view.productDetails,
    view.category,
    view.sector,
    view.clientName,
    view.manufacturerName,
    view.date,
  ];
  return fields.some((value) => {
    const v = (value ?? "").trim();
    return v && v !== "-" && v !== "—";
  });
}

export default function ProductRequestsPage() {
  const [rows, setRows] = useState<ProductNameChangeRequestRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<{
    row: ProductNameChangeRequestRow;
    status: "approved" | "rejected";
  } | null>(null);
  const [rejectRemarks, setRejectRemarks] = useState("");
  const [rejectRemarksError, setRejectRemarksError] = useState<string | null>(null);
  const [reasonPopup, setReasonPopup] = useState<{ title: string; message: string } | null>(null);
  const [viewEoi, setViewEoi] = useState<AdminEoiViewRecord | null>(null);
  const [loadingEoiId, setLoadingEoiId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await listProductNameChangeRequests();
      setRows(data);
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } }; message?: string };
      const message =
        err?.response?.data?.message || err?.message || "Failed to load product name change requests";
      toast.error(message);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const pageSize = 10;
  const normalizedSearch = searchQuery.trim().toLowerCase();
  const filteredRows = useMemo(() => {
    const data = !normalizedSearch
      ? [...rows]
      : rows.filter((row) => matchesProductNameChangeRequestSearch(row, searchQuery));
    data.sort((a, b) => {
      const ta = Date.parse(a.createdDate) || 0;
      const tb = Date.parse(b.createdDate) || 0;
      if (tb !== ta) return tb - ta;
      return b.requestId.localeCompare(a.requestId, undefined, { numeric: true });
    });
    return data;
  }, [rows, normalizedSearch, searchQuery]);
  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const paginatedRows = useMemo(() => {
    const page = Math.min(currentPage, totalPages);
    const start = (page - 1) * pageSize;
    return filteredRows.slice(start, start + pageSize);
  }, [currentPage, filteredRows, totalPages]);

  useEffect(() => {
    setCurrentPage(1);
  }, [normalizedSearch]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  useEffect(() => {
    if (!reasonPopup) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setReasonPopup(null);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [reasonPopup]);

  const handleUpdateStatus = useCallback(
    async (
      row: ProductNameChangeRequestRow,
      status: "approved" | "rejected",
      remarks?: string
    ) => {
      if (!row.requestId || busyId) return;
      setBusyId(row.requestId);
      try {
        const res = await updateProductNameChangeRequestStatus(row.requestId, {
          status,
          // Send remarks only for rejected requests.
          adminRemarks: status === "rejected" ? remarks?.trim() || undefined : undefined,
        });
        if (res?.success === false) {
          throw new Error(res.message || "Failed to update request");
        }
        toast.success(res?.message || `Request ${status}`);
        await resetAdminListSearchAfterAction(
          { search: searchQuery, setSearchQuery, setCurrentPage },
          () => load()
        );
        setPendingAction(null);
        setRejectRemarks("");
        setRejectRemarksError(null);
      } catch (error: unknown) {
        const err = error as { response?: { data?: { message?: string } }; message?: string };
        const message = err?.response?.data?.message || err?.message || "Failed to update request";
        toast.error(message);
      } finally {
        setBusyId(null);
      }
    },
    [busyId, load, searchQuery]
  );

  const handleViewEoiDetails = useCallback(async (row: ProductNameChangeRequestRow) => {
    const urn = row.urnNo?.trim();
    if (!urn) {
      toast.error("URN is missing for this request.");
      return;
    }
    const eoiNo = row.eoiNo?.trim() || "";
    setLoadingEoiId(row.requestId);
    try {
      const view = await fetchAdminEoiViewDetails(urn, eoiNo, {
        requestId: row.requestId,
        productName: row.currentName || row.requestedName,
        phone: row.phone,
        email: row.email,
        location: row.location,
        state: row.state,
        city: row.city,
        productDetails: row.productDetails,
        category: row.category,
        sector: row.sector,
        clientName: row.clientName,
        manufacturerName: row.manufacturerName,
      });
      if (!eoiViewHasDetails(view)) {
        toast.warn("Could not load full EOI details for this request.");
      }
      setViewEoi(view);
    } catch {
      toast.error("Failed to load EOI details.");
    } finally {
      setLoadingEoiId(null);
    }
  }, []);

  return (
    <>
      <PortalListPage
        breadcrumbLabel="Requests"
        title="Product Name Change Requests"
        search={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search by Current Name, New Product Name, URN"
        searchClassName="sm:min-w-[19rem] sm:max-w-lg"
        showExport={false}
        showAdd={false}
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
        totalItems={filteredRows.length}
        startIndex={(currentPage - 1) * pageSize}
        pageItemCount={paginatedRows.length}
        paginationDisabled={loading}
        showFooter={!loading && filteredRows.length > 0}
      >
        <ProductNameChangeRequestsTable
          rows={paginatedRows}
          startIndex={(currentPage - 1) * pageSize}
          loading={loading}
          emptyMessage={normalizedSearch ? "No matching requests found." : "No requests found."}
          busyId={busyId}
          loadingEoiId={loadingEoiId}
          onViewEoi={(row) => void handleViewEoiDetails(row)}
          onApprove={(row) => setPendingAction({ row, status: "approved" })}
          onReject={(row) => {
            setRejectRemarks("");
            setRejectRemarksError(null);
            setPendingAction({ row, status: "rejected" });
          }}
          onReadReason={(row) =>
            setReasonPopup({
              title: row.eoiNo || row.urnNo || "Request",
              message: row.reason || "—",
            })
          }
        />
      </PortalListPage>

      <ConfirmActionModal
        open={!!pendingAction && pendingAction.status === "approved"}
        title="Approve Request"
        description={
          pendingAction?.status === "approved" ? (
            <>
              Approve product name change request for{" "}
              <span className="font-semibold">{pendingAction.row.eoiNo || pendingAction.row.urnNo}</span>?
            </>
          ) : null
        }
        confirmLabel="Approve"
        confirmVariant="primary"
        isLoading={busyId != null}
        loadingConfirmLabel="Approving..."
        onCancel={() => {
          if (busyId) return;
          setPendingAction(null);
        }}
        onConfirm={() => {
          if (!pendingAction || pendingAction.status !== "approved") return;
          void handleUpdateStatus(pendingAction.row, "approved");
        }}
      />

      {pendingAction?.status === "rejected" ? (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-3">
          <div className="w-full max-w-md rounded-xl border border-gray-200 bg-white p-4 shadow-xl">
            <h2 className="text-lg font-bold tracking-tight text-gray-900">Reject Request</h2>
            <p className="mt-2 text-sm text-gray-600">
              Reject product name change request for{" "}
              <span className="font-semibold">{pendingAction.row.eoiNo || pendingAction.row.urnNo}</span>?
            </p>
            <div className="mt-3 space-y-1">
              <label className="block text-sm font-medium text-gray-700">
                Remarks <span className="text-red-600">*</span>
              </label>
              <textarea
                rows={3}
                value={rejectRemarks}
                onChange={(e) => {
                  setRejectRemarks(e.target.value);
                  if (rejectRemarksError) setRejectRemarksError(null);
                }}
                placeholder="Enter Remarks"
                aria-invalid={!!rejectRemarksError}
                className={`w-full rounded-md border px-3 py-2 text-sm outline-none focus:ring-1 ${
                  rejectRemarksError
                    ? "border-red-300 focus:border-red-400 focus:ring-red-200"
                    : "border-gray-200 focus:border-red-500 focus:ring-red-500"
                }`}
                disabled={busyId != null}
              />
              {rejectRemarksError ? (
                <p className="text-sm font-medium text-red-600" role="alert">
                  {rejectRemarksError}
                </p>
              ) : null}
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                className="rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60"
                onClick={() => {
                  if (busyId) return;
                  setPendingAction(null);
                  setRejectRemarks("");
                  setRejectRemarksError(null);
                }}
                disabled={busyId != null}
              >
                Cancel
              </button>
              <button
                type="button"
                className="rounded-lg bg-red-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                onClick={() => {
                  const remarks = rejectRemarks.trim();
                  if (!remarks) {
                    setRejectRemarksError("Remarks is mandatory");
                    return;
                  }
                  void handleUpdateStatus(pendingAction.row, "rejected", remarks);
                }}
                disabled={busyId != null}
              >
                {busyId ? "Rejecting..." : "Reject"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {reasonPopup ? (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Request reason"
          onClick={() => setReasonPopup(null)}
        >
          <div
            className="w-full max-w-2xl rounded-xl border border-gray-200 bg-white shadow-xl dark:border-gray-800 dark:bg-gray-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-4 py-3 dark:border-gray-800">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-gray-800 dark:text-gray-100">
                  {reasonPopup.title}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Reason</p>
              </div>
              <button
                type="button"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-200"
                aria-label="Close"
                onClick={() => setReasonPopup(null)}
              >
                ×
              </button>
            </div>
            <div className="max-h-[70vh] overflow-y-auto p-4">
              <p className="whitespace-pre-wrap break-words text-sm text-gray-700 dark:text-gray-200">
                {reasonPopup.message}
              </p>
            </div>
          </div>
        </div>
      ) : null}

      <AdminProductsEoiViewModal eoi={viewEoi} onClose={() => setViewEoi(null)} showStatus={false} />
    </>
  );
}
