"use client";

import { Component, type ErrorInfo, type ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { toast } from "@/lib/toast";
import { FiEye, FiX } from "react-icons/fi";
import { DatePickerField } from "@/components/ui/DatePickerField";
import { AdminFilterShell } from "@/components/filters/AdminFilterShell";
import { FilterField, FilterGrid } from "@/components/ds/filter-panel";
import { SingleSelectDropdown } from "@/components/ui/filters/SingleSelectDropdown";
import { PortalListPage } from "@/components/portal/portal-list-page";
import {
  auditLogChangeEntries,
  auditLogComparisonEntries,
  auditLogCreatedAt,
  auditLogDescription,
  auditLogDeletedValueEntries,
  auditLogModuleLabel,
  buildAuditLogModuleOptions,
  fetchAuditLogEntries,
  isAuditDeleteAction,
  safeAuditText,
  type AuditLogEntry,
  type AuditLogFilters,
  type AuditLogModuleOption,
} from "@/lib/auditLogApi";
import { api } from "@/lib/api";
import { formatApiError } from "@/lib/formatApiError";
import { listManufacturers } from "@/lib/manufacturerApi";
import { parseTeamMemberListResponse } from "@/lib/teamMemberCreate";
import { ensureAdminExportHasData } from "@/lib/adminExportToast";

const PAGE_SIZE = 10;

const ACTION_TYPE_OPTIONS = ["create", "update", "delete", "approve", "reject", "login"];

const EMPTY_FILTERS = {
  module: "",
  action_type: "",
  actor_user_id: "",
  from: "",
  to: "",
};

type FilterState = typeof EMPTY_FILTERS;
type AuditUserOption = {
  id: string;
  label: string;
  type: "staff" | "vendor";
};
type FilterOption = { value: string; label: string };

const FILTER_FIELD_LABEL_CLASS =
  "mb-1 block !text-[12px] font-medium normal-case tracking-wide text-slate-600 dark:text-gray-400";

function formatLabel(value?: unknown): string {
  const text = safeAuditText(value, "");
  if (!text) return "-";
  return text
    .split("_")
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : part))
    .join(" ");
}

function formatDateTime(value?: string): string {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatDate(value?: string): string {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function dateInputToIso(value: string, boundary: "start" | "end"): string | undefined {
  if (!value) return undefined;
  const date = new Date(`${value}T${boundary === "start" ? "00:00:00.000" : "23:59:59.999"}`);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

function actorLabel(row: AuditLogEntry): string {
  const candidates = [
    row.user_display,
    row.performed_by?.name,
    row.performed_by?.email,
    row.performed_by?.user_id,
    row.actor?.user_id,
  ];
  for (const candidate of candidates) {
    const text = safeAuditText(candidate, "");
    if (text) return text;
  }
  return "-";
}

function rowKey(row: AuditLogEntry, index: number): string {
  const timestamp = auditLogCreatedAt(row) ?? "audit";
  return `${row._id || "audit"}-${timestamp}-${index}`;
}

function AuditValueSection({
  title,
  entries,
  emptyMessage,
}: {
  title: string;
  entries: [string, string][];
  emptyMessage?: string;
}) {
  return (
    <div className="space-y-2">
      <div className="font-semibold text-gray-800 dark:text-gray-100">{title}</div>
      {entries.length === 0 ? (
        <p className="rounded-md bg-gray-50 p-2 text-gray-500 dark:bg-gray-900">
          {emptyMessage ?? "No audit values captured."}
        </p>
      ) : (
        <div className="max-h-56 space-y-2 overflow-auto">
          {entries.map(([entryKey, value]) => (
            <div key={`${title}-${entryKey}`} className="rounded-md bg-gray-50 p-2 dark:bg-gray-900">
              <div className="mb-1 font-medium text-gray-700 dark:text-gray-200">{entryKey}</div>
              <pre className="whitespace-pre-wrap break-words text-gray-600 dark:text-gray-300">{value}</pre>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function AuditLogDetailsPanel({ row, onClose }: { row: AuditLogEntry; onClose: () => void }) {
  const { oldEntries, newEntries } = auditLogComparisonEntries(row);
  const changeEntries = auditLogChangeEntries(row);
  const deletedEntries = auditLogDeletedValueEntries(row);
  const isDelete = isAuditDeleteAction(row);
  const hasComparison = oldEntries.length > 0 || newEntries.length > 0;
  const hasDetails = deletedEntries.length > 0 || hasComparison || changeEntries.length > 0;

  return (
    <div className="absolute right-4 z-20 mt-2 w-80 rounded-lg border border-gray-200 bg-white p-3 text-xs shadow-lg dark:border-gray-700 dark:bg-gray-950">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="font-semibold text-gray-800 dark:text-gray-100">Audit Details</span>
        <button
          type="button"
          onClick={onClose}
          className="rounded p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800"
          aria-label="Close audit details"
        >
          <FiX size={14} />
        </button>
      </div>
      {hasDetails ? (
        <div className="max-h-72 space-y-3 overflow-auto">
          {isDelete && deletedEntries.length > 0 ? (
            <AuditValueSection title="Deleted Values" entries={deletedEntries} />
          ) : null}
          {!isDelete && hasComparison ? (
            <>
              <AuditValueSection
                title="Old Values"
                entries={oldEntries}
                emptyMessage="No old values captured in this audit entry."
              />
              <AuditValueSection
                title="New Values"
                entries={newEntries}
                emptyMessage="No new values captured in this audit entry."
              />
            </>
          ) : null}
          {changeEntries.length > 0 ? <AuditValueSection title="Changes" entries={changeEntries} /> : null}
        </div>
      ) : (
        <p className="text-gray-500">Audit data unavailable for this entry.</p>
      )}
    </div>
  );
}

type AuditLogRowErrorBoundaryProps = {
  children: ReactNode;
  rowId: string;
};

type AuditLogRowErrorBoundaryState = {
  hasError: boolean;
};

class AuditLogRowErrorBoundary extends Component<
  AuditLogRowErrorBoundaryProps,
  AuditLogRowErrorBoundaryState
> {
  state: AuditLogRowErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): AuditLogRowErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`Failed to render audit log row ${this.props.rowId}`, error, info);
  }

  componentDidUpdate(prevProps: AuditLogRowErrorBoundaryProps) {
    if (prevProps.rowId !== this.props.rowId && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <tr className="align-top text-gray-700 dark:text-gray-200">
          <td colSpan={8} className="px-4 py-3 text-sm text-amber-700 dark:text-amber-300">
            Unable to display this audit entry. Audit data may be incomplete or unavailable.
          </td>
        </tr>
      );
    }
    return this.props.children;
  }
}

function AuditLogTableRow({
  row,
  index,
  openValuesFor,
  onToggleValues,
}: {
  row: AuditLogEntry;
  index: number;
  openValuesFor: string | null;
  onToggleValues: (key: string) => void;
}) {
  const key = rowKey(row, index);
  const showDetails = openValuesFor === key;
  const isDelete = isAuditDeleteAction(row);
  const actor = actorLabel(row);

  return (
    <AuditLogRowErrorBoundary rowId={key}>
      <tr
        className={`align-top text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-950/60 ${
          isDelete ? "bg-red-50/60 hover:bg-red-50 dark:bg-red-950/20 dark:hover:bg-red-950/30" : ""
        }`}
      >
        <td className="whitespace-nowrap px-4 py-3">{formatDateTime(auditLogCreatedAt(row))}</td>
        <td className="min-w-[220px] max-w-[320px] px-4 py-3">
          <div
            className="whitespace-normal break-words font-medium leading-snug [overflow-wrap:anywhere]"
            title={actor}
          >
            {actor}
          </div>
          {row.actor?.role ? (
            <div className="mt-1 text-xs text-gray-500">{formatLabel(row.actor.role)}</div>
          ) : null}
        </td>
        <td className="whitespace-nowrap px-4 py-3">{auditLogModuleLabel(row)}</td>
        <td className="px-4 py-3">
          <div
            className={`whitespace-nowrap font-medium ${
              isDelete ? "text-red-700 dark:text-red-300" : ""
            }`}
          >
            {formatLabel(row.action_display || row.action_type)}
          </div>
          {row.action ? (
            <div className="mt-1 max-w-[160px] truncate text-xs text-gray-500">
              {safeAuditText(row.action)}
            </div>
          ) : null}
          {row.related_count && row.related_count > 1 ? (
            <div className="mt-1 max-w-[160px] truncate text-xs text-gray-500">
              {row.related_count} related events
            </div>
          ) : null}
        </td>
        <td className="min-w-[260px] max-w-[360px] px-4 py-3">
          <div>{auditLogDescription(row)}</div>
          {row.resource?.urn_no ? (
            <div className="mt-1 text-xs text-gray-500">URN: {safeAuditText(row.resource.urn_no)}</div>
          ) : null}
        </td>
        <td className="whitespace-nowrap px-4 py-3">{safeAuditText(row.request?.ip)}</td>
        <td className="px-4 py-3">
          <span
            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
              row.outcome === "failure"
                ? "bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300"
                : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
            }`}
          >
            {formatLabel(row.outcome || "success")}
          </span>
        </td>
        <td className="relative px-4 py-3">
          <button
            type="button"
            onClick={() => onToggleValues(key)}
            className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-200"
          >
            <FiEye size={14} />
            View
          </button>
          {showDetails ? <AuditLogDetailsPanel row={row} onClose={() => onToggleValues(key)} /> : null}
        </td>
      </tr>
    </AuditLogRowErrorBoundary>
  );
}

const AUDIT_USER_OPTION_LIMIT = 50;

async function fetchStaffUserOptions(search: string): Promise<AuditUserOption[]> {
  const out: AuditUserOption[] = [];
  const seen = new Set<string>();
  const params: Record<string, string | number> = { page: 1, limit: AUDIT_USER_OPTION_LIMIT };
  const trimmedSearch = search.trim();
  if (trimmedSearch) params.search = trimmedSearch;

  const fetchPath = async (path: string) => {
    const { data } = await api.get<unknown>(path, { params });
    parseTeamMemberListResponse(data).forEach((row) => {
      const id = String(row.vendorUserId ?? row.id ?? "").trim();
      if (!id || seen.has(id)) return;
      seen.add(id);
      const label = [row.name, row.email].filter(Boolean).join(" - ") || id;
      out.push({ id, label: `Staff: ${label}`, type: "staff" });
    });
  };

  try {
    await fetchPath("/admin/team-member/list");
  } catch (err) {
    if (!axios.isAxiosError(err) || ![404, 405, 500].includes(err.response?.status ?? 0)) {
      throw err;
    }
    await fetchPath("/team-member/list");
  }

  return out;
}

async function fetchVendorUserOptions(search: string): Promise<AuditUserOption[]> {
  const out: AuditUserOption[] = [];
  const seen = new Set<string>();
  const trimmedSearch = search.trim();

  const results = await Promise.all(
    (["verified", "unverified"] as const).map((scope) =>
      listManufacturers({
        page: 1,
        limit: Math.ceil(AUDIT_USER_OPTION_LIMIT / 2),
        scope,
        search: trimmedSearch || undefined,
        sortBy: "updatedAt",
        order: "desc",
      })
    )
  );

  results.forEach((res) => {
    res.data.forEach((vendor) => {
      const id = String(vendor.vendorUserId ?? vendor._id ?? "").trim();
      if (!id || seen.has(id)) return;
      seen.add(id);
      const name = vendor.vendor_name || vendor.manufacturerName;
      const label = [name, vendor.vendor_email].filter(Boolean).join(" - ") || id;
      out.push({ id, label: `Vendor: ${label}`, type: "vendor" });
    });
  });

  return out;
}

async function fetchAuditUserOptions(search = ""): Promise<AuditUserOption[]> {
  const [staff, vendors] = await Promise.all([
    fetchStaffUserOptions(search),
    fetchVendorUserOptions(search),
  ]);
  return [...staff, ...vendors].sort((a, b) => a.label.localeCompare(b.label));
}

export default function AuditLogPage() {
  const [rows, setRows] = useState<AuditLogEntry[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [effectiveRange, setEffectiveRange] = useState<{ from?: string; to?: string }>({});
  const [moduleOptions, setModuleOptions] = useState<AuditLogModuleOption[]>([]);
  const [userOptions, setUserOptions] = useState<AuditUserOption[]>([]);
  const [selectedUserLabel, setSelectedUserLabel] = useState("");
  const [usersLoading, setUsersLoading] = useState(false);
  const [openValuesFor, setOpenValuesFor] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [exportBusy, setExportBusy] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<FilterState>(EMPTY_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearchTerm(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const requestFilters = useMemo<AuditLogFilters>(
    () => ({
      module: appliedFilters.module || undefined,
      action_type: appliedFilters.action_type || undefined,
      actor_user_id: appliedFilters.actor_user_id || undefined,
      from: dateInputToIso(appliedFilters.from, "start"),
      to: dateInputToIso(appliedFilters.to, "end"),
      search: searchTerm || undefined,
    }),
    [appliedFilters, searchTerm]
  );

  const loadAuditLog = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const result = await fetchAuditLogEntries({
        ...requestFilters,
        page,
        limit: PAGE_SIZE,
      });
      setRows(result.data);
      setTotal(result.meta.total);
      setTotalPages(Math.max(1, result.meta.pages));
      setEffectiveRange({ from: result.meta.from, to: result.meta.to });
      setModuleOptions((current) => {
        const merged = new Map(current.map((option) => [option.value, option.label]));
        buildAuditLogModuleOptions(result.data).forEach((option) => {
          merged.set(option.value, option.label);
        });
        return Array.from(merged, ([value, label]) => ({ value, label })).sort((a, b) =>
          a.label.localeCompare(b.label)
        );
      });
    } catch (err) {
      const message = axios.isAxiosError(err)
        ? formatApiError(err)
        : "Failed to load audit logs.";
      setRows([]);
      setTotal(0);
      setTotalPages(1);
      setEffectiveRange({});
      setLoadError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [page, requestFilters]);

  useEffect(() => {
    void loadAuditLog();
  }, [loadAuditLog]);

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  useEffect(() => {
    if (!filtersOpen) return;
    let cancelled = false;
    (async () => {
      setUsersLoading(true);
      try {
        const options = await fetchAuditUserOptions("");
        if (cancelled) return;
        setUserOptions(options);
      } catch {
        if (!cancelled) setUserOptions([]);
      } finally {
        if (!cancelled) setUsersLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [filtersOpen]);

  const currentPage = Math.min(page, totalPages);
  const showingFrom = total === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const showingTo = Math.min(currentPage * PAGE_SIZE, total);
  const filtersActive = Object.values(appliedFilters).some(Boolean);
  const activeFilterCount = useMemo(
    () => Object.values(appliedFilters).filter(Boolean).length,
    [appliedFilters]
  );
  const moduleFilterOptions = useMemo<FilterOption[]>(() => {
    const selectedMissing =
      filters.module && !moduleOptions.some((option) => option.value === filters.module);
    return [
      { value: "", label: "All modules" },
      ...(selectedMissing ? [{ value: filters.module, label: formatLabel(filters.module) }] : []),
      ...moduleOptions,
    ];
  }, [filters.module, moduleOptions]);
  const actionFilterOptions = useMemo<FilterOption[]>(
    () => [
      { value: "", label: "All actions" },
      ...ACTION_TYPE_OPTIONS.map((actionType) => ({
        value: actionType,
        label: formatLabel(actionType),
      })),
    ],
    []
  );
  const userFilterOptions = useMemo<FilterOption[]>(() => {
    const selectedMissing =
      filters.actor_user_id &&
      !userOptions.some((user) => user.id === filters.actor_user_id);
    return [
      { value: "", label: usersLoading ? "Loading users..." : "All users" },
      ...(selectedMissing && selectedUserLabel
        ? [{ value: filters.actor_user_id, label: selectedUserLabel }]
        : []),
      ...userOptions.map((user) => ({ value: user.id, label: user.label })),
    ];
  }, [filters.actor_user_id, selectedUserLabel, userOptions, usersLoading]);

  const updateFilter = (key: keyof FilterState, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const applyFilters = () => {
    const selectedUser = userOptions.find((user) => user.id === filters.actor_user_id);
    setSelectedUserLabel(selectedUser?.label ?? "");
    setAppliedFilters(filters);
    setPage(1);
    setFiltersOpen(false);
  };

  const resetFilters = () => {
    setFilters(EMPTY_FILTERS);
    setAppliedFilters(EMPTY_FILTERS);
    setSelectedUserLabel("");
    setPage(1);
    setFiltersOpen(false);
  };

  const handleExportExcel = async () => {
    if (!ensureAdminExportHasData(rows.length)) return;
    setExportBusy(true);
    try {
      const exportRows = rows.map((row) => ({
        "Occurred At": formatDateTime(auditLogCreatedAt(row)),
        User: actorLabel(row),
        Module: auditLogModuleLabel(row),
        Action: formatLabel(row.action_display || row.action_type),
        Description: auditLogDescription(row),
        IP: safeAuditText(row.request?.ip),
        Outcome: formatLabel(row.outcome || "success"),
      }));
      const XLSX = await import("xlsx");
      const ws = XLSX.utils.json_to_sheet(exportRows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Audit Log");
      const safeDate = new Date().toISOString().slice(0, 10);
      XLSX.writeFile(wb, `audit-log-page-${currentPage}-${safeDate}.xlsx`);
      toast.success("Export downloaded");
    } catch (err) {
      if (axios.isAxiosError(err)) toast.error(formatApiError(err));
      else toast.error("Export failed");
    } finally {
      setExportBusy(false);
    }
  };

  const auditFilterPanel = (
    <AdminFilterShell
      showButton={false}
      open={filtersOpen}
      onOpenChange={(open) => {
        setFiltersOpen(open);
        if (open) setFilters(appliedFilters);
      }}
      activeFilterCount={activeFilterCount}
      isActive={activeFilterCount > 0 || filtersActive}
      title="Audit Log Filters"
      onClear={resetFilters}
      onApply={applyFilters}
    >
      <FilterGrid>
        <FilterField label="Module">
          <SingleSelectDropdown
            className="w-full min-w-0"
            label="Module"
            value={filters.module}
            onChange={(value) => updateFilter("module", value)}
            options={moduleFilterOptions}
            searchable
            searchPlaceholder="Search module..."
            listScroll="short"
            labelClassName={FILTER_FIELD_LABEL_CLASS}
          />
        </FilterField>
        <FilterField label="Action">
          <SingleSelectDropdown
            className="w-full min-w-0"
            label="Action"
            value={filters.action_type}
            onChange={(value) => updateFilter("action_type", value)}
            options={actionFilterOptions}
            searchable={false}
            listScroll="short"
            labelClassName={FILTER_FIELD_LABEL_CLASS}
          />
        </FilterField>
        <FilterField label="User">
          <SingleSelectDropdown
            className="w-full min-w-0"
            label="User"
            value={filters.actor_user_id}
            onChange={(value) => updateFilter("actor_user_id", value)}
            options={userFilterOptions}
            searchable
            searchPlaceholder="Search user..."
            listScroll="short"
            labelClassName={FILTER_FIELD_LABEL_CLASS}
            disabled={usersLoading}
          />
        </FilterField>
        <FilterField label="From Date">
          <DatePickerField
            label="From Date"
            value={filters.from}
            onChange={(value) => updateFilter("from", value)}
            className="[&>label]:!text-[12px] [&>label]:!font-medium [&>label]:!normal-case [&>label]:!tracking-wide"
          />
        </FilterField>
        <FilterField label="To Date">
          <DatePickerField
            label="To Date"
            value={filters.to}
            onChange={(value) => updateFilter("to", value)}
            className="[&>label]:!text-[12px] [&>label]:!font-medium [&>label]:!normal-case [&>label]:!tracking-wide"
          />
        </FilterField>
      </FilterGrid>
    </AdminFilterShell>
  );

  const listSummary =
    effectiveRange.from || effectiveRange.to
      ? `Showing ${showingFrom} to ${showingTo} of ${total} audit logs (${formatDate(effectiveRange.from)} – ${formatDate(effectiveRange.to)})`
      : `Showing ${showingFrom} to ${showingTo} of ${total} audit logs`;

  return (
    <PortalListPage
      breadcrumbLabel="Audit Log"
      title="Audit Log"
      subtitle="Activity History"
      search={searchInput}
      onSearchChange={setSearchInput}
      searchPlaceholder="Search audit logs..."
      onExport={() => void handleExportExcel()}
      exportLabel="Export Excel"
      exportLoading={exportBusy}
      showAdd={false}
      showFilters
      filtersOpen={filtersOpen}
      onFiltersClick={() => setFiltersOpen((v) => !v)}
      filtersActive={filtersActive}
      activeFilterCount={activeFilterCount}
      filterPanel={auditFilterPanel}
      beforeCard={
        loadError ? (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
            {loadError}
          </div>
        ) : null
      }
      summary={listSummary}
      currentPage={page}
      totalPages={totalPages}
      onPageChange={setPage}
      totalItems={total}
      startIndex={showingFrom > 0 ? showingFrom - 1 : 0}
      pageItemCount={rows.length}
      paginationDisabled={loading}
    >
        <div className="overflow-x-auto px-4 pb-4 pt-1">
          <table className="min-w-[1120px] w-full text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase tracking-wide text-gray-500 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-400">
              <tr>
                <th className="px-4 py-3 font-semibold">Occurred At</th>
                <th className="px-4 py-3 font-semibold">User</th>
                <th className="px-4 py-3 font-semibold">Module</th>
                <th className="px-4 py-3 font-semibold">Action</th>
                <th className="px-4 py-3 font-semibold">Description</th>
                <th className="px-4 py-3 font-semibold">IP</th>
                <th className="px-4 py-3 font-semibold">Outcome</th>
                <th className="px-4 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-gray-500">
                    Loading audit logs...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-gray-500">
                    No audit log entries found.
                  </td>
                </tr>
              ) : (
                rows.map((row, index) => (
                  <AuditLogTableRow
                    key={rowKey(row, index)}
                    row={row}
                    index={index}
                    openValuesFor={openValuesFor}
                    onToggleValues={(key) =>
                      setOpenValuesFor((current) => (current === key ? null : key))
                    }
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
    </PortalListPage>
  );
}
