"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { Loader2, MapPin, Plus, Search } from "lucide-react";
import { FiEdit2, FiEye, FiTrash2 } from "react-icons/fi";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/Button";
import { ConfirmActionModal } from "@/components/ui/ConfirmActionModal";
import { DataTable, type DataTableColumn } from "@/components/ui/DataTable";
import { ListPagination } from "@/components/ui/ListPagination";
import { portalTableNameTextClass } from "@/components/portal/portal-table";
import { formatApiError } from "@/lib/formatApiError";
import {
  createAdminUrnSiteVisit,
  deleteAdminUrnSiteVisit,
  listAdminUrnSiteVisits,
  updateAdminUrnSiteVisit,
} from "@/lib/urnSiteVisitsApi";
import {
  emptyUrnSiteVisitForm,
  formatUrnSiteVisitDate,
  getSiteVisitNameErrorFromApi,
  urnSiteVisitToFormInput,
  validateSiteVisitForm,
  type UrnSiteVisit,
  type UrnSiteVisitInput,
} from "@/lib/urnSiteVisits";
import { UrnInput } from "./urnProcessPrimitives";
import { UrnSiteVisitFormDrawer } from "./UrnSiteVisitFormDrawer";
import { UrnSiteVisitViewDrawer } from "./UrnSiteVisitViewDrawer";

const PAGE_SIZE = 10;
/** Backend max per request; name search is applied client-side on this set. */
const SITE_VISITS_FETCH_LIMIT = 100;

type TableRow = UrnSiteVisit & { serialNo: number };

type UrnSiteVisitsPanelProps = {
  urnNo: string;
  readOnly?: boolean;
};

export function UrnSiteVisitsPanel({ urnNo, readOnly = false }: UrnSiteVisitsPanelProps) {
  const [allRows, setAllRows] = useState<UrnSiteVisit[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<"add" | "edit">("add");
  const [form, setForm] = useState<UrnSiteVisitInput>(() => emptyUrnSiteVisitForm(urnNo));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewVisit, setViewVisit] = useState<UrnSiteVisit | null>(null);
  const [pendingDelete, setPendingDelete] = useState<UrnSiteVisit | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [apiNameError, setApiNameError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadVisits = useCallback(async () => {
    if (!urnNo.trim()) return;
    setLoading(true);
    try {
      const result = await listAdminUrnSiteVisits({
        urnNo,
        page: 1,
        limit: SITE_VISITS_FETCH_LIMIT,
      });
      setAllRows(result.rows);
    } catch (err) {
      toast.error(axios.isAxiosError(err) ? formatApiError(err) : "Failed to load site visits.");
      setAllRows([]);
    } finally {
      setLoading(false);
    }
  }, [urnNo]);

  useEffect(() => {
    void loadVisits();
  }, [loadVisits]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return allRows;
    return allRows.filter((row) => row.name.toLowerCase().includes(q));
  }, [allRows, search]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const currentPage = Math.min(Math.max(1, page), totalPages);

  useEffect(() => {
    if (page !== currentPage) setPage(currentPage);
  }, [page, currentPage]);

  const tableRows: TableRow[] = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredRows.slice(start, start + PAGE_SIZE).map((row, index) => ({
      ...row,
      serialNo: start + index + 1,
    }));
  }, [filteredRows, currentPage]);

  const totalItems = filteredRows.length;
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const rangeStart = totalItems === 0 ? 0 : startIndex + 1;
  const rangeEnd = Math.min(startIndex + PAGE_SIZE, totalItems);

  const openAdd = () => {
    setFormMode("add");
    setEditingId(null);
    setApiNameError(null);
    setForm(emptyUrnSiteVisitForm(urnNo));
    setFormOpen(true);
  };

  const openEdit = (visit: UrnSiteVisit) => {
    setFormMode("edit");
    setEditingId(visit.id);
    setApiNameError(null);
    setForm(urnSiteVisitToFormInput(visit));
    setFormOpen(true);
  };

  const handleSave = async () => {
    if (validateSiteVisitForm(form, { requireAuditFields: formMode === "edit" })) return;
    setSaving(true);
    setApiNameError(null);
    try {
      if (formMode === "add") {
        await createAdminUrnSiteVisit(form);
        toast.success("Site location added.");
      } else if (editingId) {
        await updateAdminUrnSiteVisit(editingId, form);
        toast.success("Site visit updated.");
      }
      setFormOpen(false);
      await loadVisits();
    } catch (err) {
      const nameError = getSiteVisitNameErrorFromApi(err);
      if (nameError) {
        setApiNameError(nameError);
        return;
      }
      toast.error(axios.isAxiosError(err) ? formatApiError(err) : "Failed to save site visit.");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await deleteAdminUrnSiteVisit(pendingDelete.id);
      toast.success("Site visit deleted.");
      setPendingDelete(null);
      await loadVisits();
    } catch (err) {
      toast.error(axios.isAxiosError(err) ? formatApiError(err) : "Failed to delete site visit.");
    } finally {
      setDeleting(false);
    }
  };

  const columns: DataTableColumn<TableRow>[] = [
    {
      header: "S.No",
      accessor: "serialNo",
      widthClassName: "w-16",
      align: "center",
    },
    { header: "Plant name", accessor: "name", widthClassName: "min-w-[160px]" },
    {
      header: "Audit type",
      accessor: "auditType",
      render: (v) => (typeof v === "string" && v ? v : "—"),
    },
    {
      header: "Audit scheduled on",
      accessor: "auditConductedOn",
      render: (v) => formatUrnSiteVisitDate(typeof v === "string" ? v : null),
    },
    {
      header: "Conducted by",
      accessor: "conductedBy",
      widthClassName: "min-w-[140px] max-w-[220px]",
      cellClassName: "max-w-[220px]",
      render: (v) => (
        <span
          className={portalTableNameTextClass}
          title={typeof v === "string" && v ? v : undefined}
        >
          {typeof v === "string" && v ? v : "—"}
        </span>
      ),
    },
  ];

  if (!urnNo.trim()) {
    return (
      <p className="rounded-lg border border-dashed border-gray-200 bg-gray-50 px-4 py-8 text-center text-sm text-gray-500 dark:border-gray-800 dark:bg-gray-900/40">
        URN is required to manage site visits.
      </p>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-[#2d5a45] dark:text-emerald-400">
          <MapPin className="h-5 w-5 shrink-0" />
          <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">Site visits</h3>
        </div>

        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center sm:justify-end">
          <div className="relative w-full max-w-full shrink-0 sm:w-[320px]">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-gray-400"
              aria-hidden
            />
            <UrnInput
              type="search"
              className="h-10 w-full bg-white pl-9 pr-3 dark:bg-gray-950"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by name..."
              aria-label="Search site visits by name"
            />
          </div>
          {!readOnly ? (
            <Button
              type="button"
              onClick={openAdd}
              className="h-10 w-full shrink-0 gap-1.5 bg-[#28a745] hover:bg-[#218838] sm:w-auto"
            >
              <Plus className="h-4 w-4" />
              Add site location
            </Button>
          ) : null}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-gray-50 py-16 text-sm text-gray-500 shadow-sm dark:border-white/15 dark:bg-[#0b1220]">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading site visits…
        </div>
      ) : (
        <DataTable<TableRow>
          size="sm"
          containerClassName="rounded-xl"
          bodyCellClassName="text-sm"
          actionsColumnClassName="w-28 min-w-28 max-w-28"
          columns={columns}
          data={tableRows}
          getRowKey={(row) => row.id}
          emptyLabel="No site visits scheduled for this URN."
          actions={
            readOnly
              ? [
                  {
                    label: "View",
                    onClick: (row) => setViewVisit(row),
                    icon: <FiEye className="h-4 w-4 text-gray-600 dark:text-gray-300" />,
                  },
                ]
              : [
                  {
                    label: "View",
                    onClick: (row) => setViewVisit(row),
                    icon: <FiEye className="h-4 w-4 text-gray-600 dark:text-gray-300" />,
                  },
                  {
                    label: "Edit",
                    onClick: (row) => openEdit(row),
                    icon: <FiEdit2 className="h-4 w-4 text-gray-600 dark:text-gray-300" />,
                  },
                    {
                      label: "Delete",
                      onClick: (row) => setPendingDelete(row),
                      icon: <FiTrash2 className="h-4 w-4 text-gray-600 dark:text-gray-300" />,
                    },
                ]
          }
        />
      )}

      {!loading ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Showing {rangeStart} to {rangeEnd} of {totalItems} entries
          </p>
          <ListPagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        </div>
      ) : null}

      <UrnSiteVisitFormDrawer
        open={formOpen}
        mode={formMode}
        urnNo={urnNo}
        form={form}
        onFormChange={(next) => {
          setForm(next);
          if (apiNameError) setApiNameError(null);
        }}
        apiNameError={apiNameError}
        saving={saving}
        onClose={() => {
          setApiNameError(null);
          setFormOpen(false);
        }}
        onSave={handleSave}
      />

      <UrnSiteVisitViewDrawer
        open={!!viewVisit}
        visit={viewVisit}
        onClose={() => setViewVisit(null)}
      />

      <ConfirmActionModal
        open={!!pendingDelete}
        title="Delete site visit?"
        description={
          pendingDelete ? (
            <>
              <span className="font-semibold text-gray-900 dark:text-gray-100">
                {pendingDelete.name}
              </span>{" "}
              will be removed from this URN. This action cannot be undone.
            </>
          ) : null
        }
        confirmLabel="Yes, delete"
        confirmVariant="danger"
        overlayClassName="z-[100]"
        closeOnBackdropClick={!deleting}
        isLoading={deleting}
        loadingConfirmLabel="Deleting…"
        onCancel={() => {
          if (deleting) return;
          setPendingDelete(null);
        }}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
