"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import axios from "axios";
import { Shield, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { ConfirmActionModal } from "@/components/ui/ConfirmActionModal";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/Button";
import { PortalListPage } from "@/components/portal/portal-list-page";
import { PortalPage } from "@/components/portal/portal-page";
import { buildTotalActiveInactiveStats, portalStatCardsToBannerStats } from "@/lib/portalStatCards";
import { indiaMobileNationalDigits } from "@/lib/indiaMobile";
import TeamManagementFiltersBar, {
  EMPTY_TEAM_FILTERS,
  type TeamManagementFilters,
} from "@/components/filters/TeamManagementFiltersBar";
import { TeamMemberDrawer } from "@/components/team-management/TeamMemberDrawer";
import { TeamMemberViewDrawer } from "@/components/team-management/TeamMemberViewDrawer";
import type { TeamMemberFormValues } from "@/components/team-management/TeamMemberForm";
import { TeamMembersCategoryTable } from "@/components/team-management/TeamMembersCategoryTable";
import {
  api,
  getPublicApiBaseUrl,
  getStoredToken,
  postMultipart,
  clearStoredTokens,
  setAuthToken,
} from "@/lib/api";
import { formatApiError } from "@/lib/formatApiError";
import { ensureAdminExportHasData } from "@/lib/adminExportToast";
import { updateVendorStatus } from "@/lib/vendorApi";
import {
  buildTeamMemberCreateFormData,
  buildTeamMemberEditFormData,
  deleteTeamMemberById,
  parseTeamMemberCreateResponse,
  collectClientTeamMemberDuplicateErrors,
  mergeTeamMemberDuplicateFieldErrors,
  parseTeamMemberDuplicateFieldErrors,
  parseTeamMemberDetailResponse,
  parseTeamMemberListResponse,
  fetchAllVendorContactUniquenessSets,
  type TeamMemberDuplicateFieldErrors,
} from "@/lib/teamMemberCreate";
import {
  assignStaffRole,
  fetchRbacRoles,
  fetchStaffRoles,
  parseAnyApiMessage,
  removeStaffRole,
  updateStaffRole,
  type RbacRole,
} from "@/lib/rbac";
import { useModuleActions } from "@/hooks/useModuleActions";
import { portalIos } from "@/lib/portalUiClasses";
import { resetAdminListSearchAfterAction } from "@/lib/resetAdminListSearchAfterAction";

type TeamMember = {
  id: string;
  /** Vendor user id used by RBAC staff-role endpoints (may differ from `id`). */
  vendorUserId?: string;
  name: string;
  designation: string;
  email: string;
  mobile: string;
  displayOrder?: number;
  team?: string;
  status: boolean;
  sNo?: number;
  imageUrl?: string | null;
  facebookUrl?: string;
  twitterUrl?: string;
  linkedinUrl?: string;
  roleIds?: string[];
  sectorIds?: string[];
};

type SortKey =
  | "index"
  | "name"
  | "designation"
  | "email"
  | "mobile"
  | "displayOrder"
  | "team"
  | null;
type SortDir = "asc" | "desc";

export default function TeamManagementPage() {
  const { can: canTeam } = useModuleActions("team-members");
  const router = useRouter();
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [sortKey, setSortKey] = useState<SortKey>(null);
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [pendingMember, setPendingMember] = useState<TeamMember | null>(null);
  const [appliedFilters, setAppliedFilters] =
    useState<TeamManagementFilters>(EMPTY_TEAM_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [appliedSearch, setAppliedSearch] = useState("");
  const [search, setSearch] = useState("");
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null);
  const [editDetailLoading, setEditDetailLoading] = useState(false);
  const [editFormKey, setEditFormKey] = useState(0);
  const [deletingMember, setDeletingMember] = useState<TeamMember | null>(null);
  const [isDeletingMember, setIsDeletingMember] = useState(false);
  const [isTogglingMemberStatus, setIsTogglingMemberStatus] = useState(false);
  const [viewMember, setViewMember] = useState<TeamMember | null>(null);
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [isSavingMember, setIsSavingMember] = useState(false);
  /** Bumps when opening Add (or after a successful create) so the add form remounts empty. */
  const [addFormKey, setAddFormKey] = useState(0);
  const [memberServerFieldErrors, setMemberServerFieldErrors] =
    useState<TeamMemberDuplicateFieldErrors>({});
  const [roles, setRoles] = useState<RbacRole[]>([]);
  const [staffRoleMap, setStaffRoleMap] = useState<Record<string, string[]>>({});
  const [vendorMobileNationalSet, setVendorMobileNationalSet] = useState<
    ReadonlySet<string>
  >(() => new Set());
  const [vendorEmailSet, setVendorEmailSet] = useState<ReadonlySet<string>>(
    () => new Set()
  );

  const loadVendorContactUniquenessSets = useCallback(async () => {
    try {
      const { mobiles, emails } = await fetchAllVendorContactUniquenessSets();
      setVendorMobileNationalSet(mobiles);
      setVendorEmailSet(emails);
    } catch {
      setVendorMobileNationalSet(new Set());
      setVendorEmailSet(new Set());
    }
  }, []);

  const clearMemberServerFieldErrors = (field?: "email" | "mobile") => {
    setMemberServerFieldErrors((prev) => {
      if (!field) return {};
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const existingMembersForForm = members.map((m) => ({
    id: m.id,
    email: m.email,
    mobile: m.mobile,
    displayOrder:
      m.displayOrder != null && Number.isFinite(Number(m.displayOrder))
        ? Number(m.displayOrder)
        : undefined,
  }));

  const resolveDuplicateServerFieldErrors = (
    values: TeamMemberFormValues,
    apiData: unknown,
    editingMemberId?: string | null,
    editingMemberOriginalMobileNational?: string
  ): TeamMemberDuplicateFieldErrors => {
    const apiDup = parseTeamMemberDuplicateFieldErrors(apiData);
    const clientDup = collectClientTeamMemberDuplicateErrors({
      email: values.email,
      mobile: values.mobile,
      editingMemberId: editingMemberId ?? null,
      editingMemberOriginalMobileNational,
      existingMembers: existingMembersForForm,
      existingVendorMobiles: vendorMobileNationalSet,
      existingVendorEmails: vendorEmailSet,
    });
    return mergeTeamMemberDuplicateFieldErrors(clientDup, apiDup);
  };

  const fetchTeamMembers = useCallback(
    async (opts?: { silent?: boolean }) => {
      const base = getPublicApiBaseUrl();
      if (!base) {
        setListLoading(false);
        setMembers([]);
        return;
      }
      const token = getStoredToken();
      if (!token) {
        setListLoading(false);
        setMembers([]);
        return;
      }

      if (!opts?.silent) setListLoading(true);
      try {
        const fetchAllRowsFromPath = async (path: string): Promise<TeamMember[]> => {
          const limit = 100;
          const maxPages = 20;
          let pageNum = 1;
          const seen = new Set<string>();
          const out: TeamMember[] = [];

          while (pageNum <= maxPages) {
            const { data } = await api.get<unknown>(path, {
              headers: { Authorization: `Bearer ${token}` },
                params: { page: pageNum, limit },
            });
            const rows = parseTeamMemberListResponse(data);
            if (rows.length === 0) break;

            let addedThisPage = 0;
            rows.forEach((row) => {
              const key = String(row.id ?? "").trim();
              if (!key || seen.has(key)) return;
              seen.add(key);
              out.push(row as TeamMember);
              addedThisPage += 1;
            });

            // If API ignores page param and keeps returning the same first set, stop safely.
            if (addedThisPage === 0) break;
            if (rows.length < limit) break;
            pageNum += 1;
          }

          return out;
        };

        const rows = await fetchAllRowsFromPath("/admin/team-member/list");
        setMembers(rows);
      } catch (err) {
        // Some environments expose only the basePath alias route (`/team-member/list`).
        // Fallback prevents the listing from breaking when `/admin/team-member/list`
        // returns server errors due to route mount differences.
        if (
          axios.isAxiosError(err) &&
          [404, 405, 500].includes(err.response?.status ?? 0)
        ) {
          try {
            const limit = 100;
            const maxPages = 20;
            let pageNum = 1;
            const seen = new Set<string>();
            const out: TeamMember[] = [];
            while (pageNum <= maxPages) {
              const { data } = await api.get<unknown>("/team-member/list", {
                headers: { Authorization: `Bearer ${token}` },
                params: { page: pageNum, limit },
              });
              const rows = parseTeamMemberListResponse(data);
              if (rows.length === 0) break;
              let addedThisPage = 0;
              rows.forEach((row) => {
                const key = String(row.id ?? "").trim();
                if (!key || seen.has(key)) return;
                seen.add(key);
                out.push(row as TeamMember);
                addedThisPage += 1;
              });
              if (addedThisPage === 0) break;
              if (rows.length < limit) break;
              pageNum += 1;
            }
            setMembers(out);
            return;
          } catch {
            // Let existing error handling below run.
          }
        }
        if (axios.isAxiosError(err) && err.response?.status === 401) {
          clearStoredTokens();
          setAuthToken(null);
          router.push("/login");
          return;
        }
        if (axios.isAxiosError(err)) {
          toast.error(formatApiError(err));
        }
        setMembers([]);
      } finally {
        if (!opts?.silent) setListLoading(false);
      }
    },
    [router]
  );

  const fetchRoles = useCallback(
    async (opts?: { silent?: boolean }) => {
      try {
        const rows = await fetchRbacRoles(true);
        setRoles(rows);
      } catch (err) {
        if (axios.isAxiosError(err) && err.response?.status === 401) {
          clearStoredTokens();
          setAuthToken(null);
          router.push("/login");
          return;
        }
        if (!opts?.silent && axios.isAxiosError(err)) {
          toast.error(formatApiError(err));
        }
      }
    },
    [router]
  );

  const fetchStaffRoleMap = useCallback(async () => {
    try {
      const mappings = await fetchStaffRoles();
      const next: Record<string, string[]> = {};
      mappings.forEach((m) => {
        if (!m.vendorUserId || !m.roleId) return;
        const current = next[m.vendorUserId] ?? [];
        if (!current.includes(m.roleId)) current.push(m.roleId);
        next[m.vendorUserId] = current;
      });
      setStaffRoleMap(next);
    } catch {
      // Non-blocking for listing/editing.
    }
  }, []);

  useEffect(() => {
    fetchTeamMembers();
  }, [fetchTeamMembers]);

  useEffect(() => {
    void loadVendorContactUniquenessSets();
  }, [loadVendorContactUniquenessSets]);

  useEffect(() => {
    if (!isDrawerOpen) return;
    void loadVendorContactUniquenessSets();
  }, [isDrawerOpen, loadVendorContactUniquenessSets]);

  useEffect(() => {
    fetchRoles();
    fetchStaffRoleMap();
  }, [fetchRoles, fetchStaffRoleMap]);

  // Apply top search bar text without requiring Filters -> Apply.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setAppliedSearch(search);
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  // When opening Edit, fetch full member detail (same pattern as View drawer).
  // List rows can be partial/differently-shaped; detail API is source of truth.
  useEffect(() => {
    if (!isDrawerOpen || !editingMember?.id) {
      setEditDetailLoading(false);
      return;
    }

    let cancelled = false;
    const id = String(editingMember.id).trim();
    if (!id) return;

    (async () => {
      const base = getPublicApiBaseUrl();
      const token = getStoredToken();
      if (!base || !token) return;

      setEditDetailLoading(true);
      try {
        const { data } = await api.get<unknown>(
          `/admin/team-member/${encodeURIComponent(id)}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (cancelled) return;

        const parsed = parseTeamMemberDetailResponse(data);
        if (!parsed) return;

        setEditingMember((prev) => {
          if (!prev || String(prev.id) !== String(parsed.id)) return prev;
          const key = parsed.vendorUserId ?? parsed.id;
          return {
            ...prev,
            name: parsed.name || prev.name,
            designation: parsed.designation || prev.designation,
            email: parsed.email || prev.email,
            mobile: parsed.mobile || prev.mobile,
            imageUrl: parsed.imageUrl ?? prev.imageUrl,
            facebookUrl: parsed.facebookUrl ?? prev.facebookUrl,
            twitterUrl: parsed.twitterUrl ?? prev.twitterUrl,
            linkedinUrl: parsed.linkedinUrl ?? prev.linkedinUrl,
            roleIds: staffRoleMap[key] ?? prev.roleIds ?? [],
            displayOrder: parsed.displayOrder ?? prev.displayOrder,
            team: parsed.team ?? prev.team,
            sectorIds: parsed.sectorIds,
          };
        });
        setEditFormKey((k) => k + 1);
      } catch (err) {
        if (cancelled) return;
        if (axios.isAxiosError(err) && err.response?.status === 401) {
          clearStoredTokens();
          setAuthToken(null);
          toast.error("Session expired. Please login again.");
          router.push("/login");
          return;
        }
        // Keep list-row values in the form if detail fails.
      } finally {
        if (!cancelled) setEditDetailLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isDrawerOpen, editingMember?.id, router, staffRoleMap]);

  const handleSaveMember = async (values: TeamMemberFormValues) => {
    if (editingMember) {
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

      setIsSavingMember(true);
      const loadingToast = toast.loading("Updating team member…");
      try {
        const key = editingMember.vendorUserId ?? editingMember.id;
        const prevRoleIds = Array.from(
          new Set((staffRoleMap[key] ?? editingMember.roleIds ?? []).map((id) => String(id ?? "").trim()).filter(Boolean))
        );
        const nextRoleIds = Array.from(
          new Set((values.roleIds ?? []).map((id) => String(id ?? "").trim()).filter(Boolean))
        );

        const emailChanged =
          values.email.trim().toLowerCase() !==
          (editingMember.email ?? "").trim().toLowerCase();
        const hasPortalRole = (values.roleIds ?? []).some((id) => String(id ?? "").trim());
        const fd = buildTeamMemberEditFormData(editingMember.id, values, {
          resendCredentialsForEmailChange: emailChanged && hasPortalRole,
        });
        await postMultipart<unknown>("/admin/team-member/edit", fd);
        const prevKey = prevRoleIds.join("|");
        const nextKey = nextRoleIds.join("|");
        if (prevKey !== nextKey) {
          if (prevRoleIds.length > 0) {
            await removeStaffRole(key);
          }
          for (const roleId of nextRoleIds) {
            await assignStaffRole(key, roleId);
          }
        } else if (nextRoleIds.length === 1 && prevRoleIds.length === 1 && nextRoleIds[0] !== prevRoleIds[0]) {
          // Safety fallback for single-role backends.
          await updateStaffRole(key, nextRoleIds[0]);
        } else if (nextRoleIds.length === 0 && prevRoleIds.length > 0) {
          await removeStaffRole(key);
        }
        await resetAdminListSearchAfterAction(
          { search: [search, appliedSearch], setSearch, setAppliedSearch, setPage },
          () => fetchTeamMembers({ silent: true })
        );
        await fetchStaffRoleMap();
        setMemberServerFieldErrors({});
        toast.success("Team member updated successfully");
        setEditingMember(null);
        setIsDrawerOpen(false);
      } catch (err) {
        if (axios.isAxiosError(err) && err.response?.status === 401) {
          clearStoredTokens();
          setAuthToken(null);
          toast.error("Session expired. Please login again.");
          router.push("/login");
          return;
        }
        if (axios.isAxiosError(err)) {
          const dup = resolveDuplicateServerFieldErrors(
            values,
            err.response?.data,
            editingMember.id,
            indiaMobileNationalDigits(editingMember.mobile)
          );
          if (dup.email || dup.mobile) {
            setMemberServerFieldErrors(dup);
          } else {
            toast.error(formatApiError(err));
          }
        } else {
          toast.error("Something went wrong. Please try again.");
        }
      } finally {
        toast.dismiss(loadingToast);
        setIsSavingMember(false);
      }
      return;
    }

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

    setIsSavingMember(true);
    const loadingToast = toast.loading("Creating team member…");
    try {
      const fd = buildTeamMemberCreateFormData(values);
      const { data } = await postMultipart<unknown>(
        "/admin/team-member/create",
        fd
      );
      const created = parseTeamMemberCreateResponse(data);
      const vendorUserId = String(
        created?.vendorUserId ?? created?.id ?? ""
      ).trim();
      const nextRoleIds = Array.from(
        new Set((values.roleIds ?? []).map((id) => String(id ?? "").trim()).filter(Boolean))
      );
      if (nextRoleIds.length) {
        if (!vendorUserId) {
          toast.error("Member created, but role assignment failed: missing vendor user id.");
        } else {
          for (const roleId of nextRoleIds) {
            await assignStaffRole(vendorUserId, roleId);
          }
        }
      }
      await fetchTeamMembers({ silent: true });
      await fetchStaffRoleMap();
      await resetAdminListSearchAfterAction(
        { search: [search, appliedSearch], setSearch, setAppliedSearch, setPage },
        () => Promise.resolve()
      );
      // Reset any active filter state that can hide newly created rows.
      setAppliedFilters(EMPTY_TEAM_FILTERS);
      // Ensure the freshly created member is visible immediately in the table.
      setSortKey("index");
      setSortDir("desc");
      setPage(1);
      setAddFormKey((k) => k + 1);
      setMemberServerFieldErrors({});
      toast.success("Team member added successfully");
      setEditingMember(null);
      setIsDrawerOpen(false);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        clearStoredTokens();
        setAuthToken(null);
        toast.error("Session expired. Please login again.");
        router.push("/login");
        return;
      }
      if (axios.isAxiosError(err)) {
        const dup = resolveDuplicateServerFieldErrors(values, err.response?.data);
        if (dup.email || dup.mobile) {
          setMemberServerFieldErrors(dup);
        } else {
          toast.error(parseAnyApiMessage(err.response?.data) || formatApiError(err));
        }
      } else {
        toast.error("Something went wrong. Please try again.");
      }
    } finally {
      toast.dismiss(loadingToast);
      setIsSavingMember(false);
    }
  };

  const handleToggleClick = (member: TeamMember) => {
    setPendingMember(member);
  };

  const handleConfirmStatusChange = async () => {
    if (!pendingMember || isTogglingMemberStatus) return;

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

    const id = String(pendingMember.id).trim();
    const displayName = pendingMember.name;
    const nextActive = !pendingMember.status;
    if (!id) {
      toast.error("This row has no member id; refresh the list and try again.");
      setPendingMember(null);
      return;
    }

    setIsTogglingMemberStatus(true);
    try {
      await updateVendorStatus(id, nextActive);
      setMembers((prev) =>
        prev.map((m) =>
          m.id === pendingMember.id ? { ...m, status: nextActive } : m
        )
      );
      toast.success(
        nextActive
          ? `Activated ${displayName} successfully`
          : `Inactivated ${displayName} successfully`
      );
      await resetAdminListSearchAfterAction(
        { search: [search, appliedSearch], setSearch, setAppliedSearch, setPage },
        () => fetchTeamMembers({ silent: true })
      );
      setPendingMember(null);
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
        toast.error("Could not update status. Please try again.");
      }
    } finally {
      setIsTogglingMemberStatus(false);
    }
  };

  const handleCancelStatusChange = () => {
    if (isTogglingMemberStatus) return;
    setPendingMember(null);
  };

  const handleConfirmDelete = async () => {
    if (!deletingMember || isDeletingMember) return;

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

    const id = String(deletingMember.id).trim();
    const displayName = deletingMember.name;
    if (!id) {
      toast.error("This row has no member id; refresh the list and try again.");
      return;
    }

    setIsDeletingMember(true);
    try {
      await deleteTeamMemberById(id);
      await resetAdminListSearchAfterAction(
        { search: [search, appliedSearch], setSearch, setAppliedSearch, setPage },
        () => fetchTeamMembers({ silent: true })
      );
      toast.success(`${displayName} deleted successfully`);
      setDeletingMember(null);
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
        toast.error("Something went wrong. Please try again.");
      }
    } finally {
      setIsDeletingMember(false);
    }
  };

  const handleCancelDelete = () => {
    if (isDeletingMember) return;
    setDeletingMember(null);
  };

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const designationOptions = [
    ...Array.from(new Set(members.map((m) => m.designation)))
      .sort((a, b) => a.localeCompare(b))
      .map((d) => ({ value: d, label: d })),
  ];

  const activeFilterCount = useMemo(
    () => appliedFilters.designation.length + appliedFilters.status.length,
    [appliedFilters]
  );

  const filteredMembers = members.filter((m) => {
    const rawStatus = (appliedFilters as any).status as unknown;
    const statusValues: ("active" | "inactive")[] = Array.isArray(rawStatus)
      ? (rawStatus as unknown[])
          .filter((v): v is "active" | "inactive" => v === "active" || v === "inactive")
      : rawStatus === "active" || rawStatus === "inactive"
        ? [rawStatus]
        : [];

    const hasActive = statusValues.includes("active");
    const hasInactive = statusValues.includes("inactive");
    const matchesStatus =
      statusValues.length === 0 ||
      (hasActive && m.status) ||
      (hasInactive && !m.status);

    const matchesDesignation =
      appliedFilters.designation.length === 0 ||
      appliedFilters.designation.includes(m.designation);

    const searchQ = appliedSearch.trim().toLowerCase();
    const matchesSearch =
      !searchQ ||
      m.name.toLowerCase().includes(searchQ) ||
      m.email.toLowerCase().includes(searchQ) ||
      m.designation.toLowerCase().includes(searchQ) ||
      m.mobile.toLowerCase().includes(searchQ);

    return matchesStatus && matchesDesignation && matchesSearch;
  });

  const sortedMembers = [...filteredMembers].sort((a, b) => {
    if (!sortKey) return 0;
    if (sortKey === "displayOrder") {
      const aHasOrder = Number.isInteger(a.displayOrder) && (a.displayOrder ?? 0) > 0;
      const bHasOrder = Number.isInteger(b.displayOrder) && (b.displayOrder ?? 0) > 0;
      // Keep rows without display order at the end regardless of sort direction.
      if (!aHasOrder && !bHasOrder) {
        return a.name.localeCompare(b.name, undefined, { numeric: true });
      }
      if (!aHasOrder) return 1;
      if (!bHasOrder) return -1;
      const cmp = (a.displayOrder as number) - (b.displayOrder as number);
      return sortDir === "asc" ? cmp : -cmp;
    }
    const aVal =
      sortKey === "index"
        ? (a.sNo ?? 0)
        : sortKey === "name"
          ? a.name
          : sortKey === "designation"
            ? a.designation
            : sortKey === "email"
              ? a.email
              : sortKey === "mobile"
                ? a.mobile
                : (a.team ?? "");
    const bVal =
      sortKey === "index"
        ? (b.sNo ?? 0)
        : sortKey === "name"
          ? b.name
          : sortKey === "designation"
            ? b.designation
            : sortKey === "email"
              ? b.email
              : sortKey === "mobile"
                ? b.mobile
                : (b.team ?? "");
    const cmp =
      typeof aVal === "number"
        ? aVal - (bVal as number)
        : String(aVal).localeCompare(String(bVal), undefined, { numeric: true });
    return sortDir === "asc" ? cmp : -cmp;
  });
  const displayOrderSortedMembers = sortKey
    ? sortedMembers
    : [...sortedMembers].sort((a, b) => {
        const aHasOrder = Number.isInteger(a.displayOrder) && (a.displayOrder ?? 0) > 0;
        const bHasOrder = Number.isInteger(b.displayOrder) && (b.displayOrder ?? 0) > 0;
        if (aHasOrder && bHasOrder && a.displayOrder !== b.displayOrder) {
          return (a.displayOrder as number) - (b.displayOrder as number);
        }
        if (aHasOrder !== bHasOrder) return aHasOrder ? -1 : 1;
        const sa = a.sNo ?? 0;
        const sb = b.sNo ?? 0;
        if (sb !== sa) return sb - sa;
        return b.id.localeCompare(a.id, undefined, { numeric: true });
      });

  const totalItems = displayOrderSortedMembers.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedMembers = displayOrderSortedMembers.slice(startIndex, startIndex + pageSize);

  useEffect(() => {
    setPage((p) => (p > totalPages ? 1 : p));
  }, [totalPages]);

  const handleExportExcel = async () => {
    if (!ensureAdminExportHasData(displayOrderSortedMembers.length)) return;

    const toastId = toast.loading("Exporting team members…");
    try {
      const rows = displayOrderSortedMembers.map((m, idx) => ({
        "S.NO": idx + 1,
        Name: m.name,
        Designation: m.designation,
        Email: m.email,
        Mobile: m.mobile,
        "Display Order": m.displayOrder ?? "",
        Team: m.team ?? "",
        Status: m.status ? "Active" : "Inactive",
      }));

      const XLSX = await import("xlsx");
      const ws = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Team Members");

      const safeDate = new Date().toISOString().slice(0, 10);
      XLSX.writeFile(wb, `team-members-${safeDate}.xlsx`);
      toast.update(toastId, {
        render: "Team members exported successfully",
        type: "success",
        isLoading: false,
        autoClose: 2000,
      });
    } catch {
      toast.update(toastId, {
        render: "Export failed. Please try again.",
        type: "error",
        isLoading: false,
        autoClose: 2500,
      });
    }
  };

  const stats = useMemo(() => {
    const active = members.filter((m) => m.status).length;
    return buildTotalActiveInactiveStats({
      totalLabel: "Total Team Members",
      totalIcon: Users,
      total: members.length,
      active,
      inactive: members.length - active,
    });
  }, [members]);

  return (
    <>
      <PortalPage>
        <PortalListPage
          bannerStats={portalStatCardsToBannerStats(stats)}
        breadcrumbLabel="Team Members"
        title="Team Members"
        subtitle="Manage admin team members"
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by name or email"
        onExport={handleExportExcel}
        onAdd={() => {
          setEditingMember(null);
          setMemberServerFieldErrors({});
          setAddFormKey((k) => k + 1);
          setIsDrawerOpen(true);
        }}
        showAdd={canTeam("add")}
        addLabel="Add Team Member"
        showFilters
        filtersOpen={filtersOpen}
        onFiltersClick={() => setFiltersOpen((v) => !v)}
        filtersActive={activeFilterCount > 0}
        activeFilterCount={activeFilterCount}
        filterPanel={
          <TeamManagementFiltersBar
            title="Filter team members"
            variant="portal"
            activeFilterCount={activeFilterCount}
            appliedFilters={appliedFilters}
            onApply={(next) => {
              setAppliedFilters(next);
              setPage(1);
            }}
            onReset={() => {
              setAppliedFilters(EMPTY_TEAM_FILTERS);
              setPage(1);
            }}
            designationOptions={designationOptions}
            open={filtersOpen}
            onOpenChange={setFiltersOpen}
            showButton={false}
          />
        }
        toolbarExtra={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className={portalIos.btnRoles}
            onClick={() => router.push("/roles")}
          >
            <Shield className="mr-1.5 h-4 w-4 shrink-0 text-[#1C1C1E] dark:text-gray-100" />
            Roles
          </Button>
        }
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setPage}
        totalItems={totalItems}
        startIndex={startIndex}
        pageItemCount={paginatedMembers.length}
        paginationDisabled={listLoading}
      >
        {listLoading ? (
          <p className="px-4 py-12 text-center text-sm text-[#8E8E93] dark:text-gray-400">
            Loading team members…
          </p>
        ) : (
          <TeamMembersCategoryTable
            members={paginatedMembers}
            onToggleStatus={canTeam("update") ? handleToggleClick : undefined}
            onView={(m) => setViewMember(m)}
            onEdit={
              canTeam("update")
                ? (m) => {
                    setMemberServerFieldErrors({});
                    const source = members.find((row) => row.id === m.id);
                    const roleKey = source?.vendorUserId ?? m.id;
                    setEditingMember({
                      ...m,
                      roleIds: staffRoleMap[roleKey] ?? [],
                      sectorIds: source?.sectorIds ?? [],
                    });
                    setIsDrawerOpen(true);
                  }
                : undefined
            }
            onDelete={canTeam("delete") ? (m) => setDeletingMember(m) : undefined}
            startIndex={startIndex}
            sortKey={
              sortKey === "name" ||
              sortKey === "email" ||
              sortKey === "mobile" ||
              sortKey === "team"
                ? sortKey
                : null
            }
            sortDir={sortDir}
            onSortChange={(next) => {
              setSortKey(next.key);
              setSortDir(next.dir);
              setPage(1);
            }}
          />
        )}
      </PortalListPage>
      </PortalPage>

      <ConfirmActionModal
        open={!!pendingMember}
        title={pendingMember?.status ? "Deactivate team member?" : "Activate team member?"}
        description={
          pendingMember ? (
            <span>
              Are you sure you want to {pendingMember.status ? "deactivate" : "activate"}{" "}
              <span className="font-semibold">{pendingMember.name}</span>?
            </span>
          ) : null
        }
        cancelLabel="No"
        confirmLabel={pendingMember?.status ? "Yes, Deactivate" : "Yes, Activate"}
        confirmVariant={pendingMember?.status ? "danger" : "primary"}
        onCancel={handleCancelStatusChange}
        onConfirm={handleConfirmStatusChange}
        isLoading={isTogglingMemberStatus}
        loadingConfirmLabel="Saving…"
      />

      <ConfirmActionModal
        open={!!deletingMember}
        title="Delete team member?"
        description={
          deletingMember ? (
            <span>
              Are you sure you want to delete{" "}
              <span className="font-semibold">{deletingMember.name}</span>?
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
        isLoading={isDeletingMember}
        loadingConfirmLabel="Deleting…"
      />

      <TeamMemberDrawer
        open={isDrawerOpen}
        onClose={() => {
          setEditingMember(null);
          setMemberServerFieldErrors({});
          setIsDrawerOpen(false);
        }}
        onSave={handleSaveMember}
        editMember={editingMember}
        isSaving={isSavingMember || editDetailLoading}
        addFormKey={addFormKey}
        editFormKey={editFormKey}
        existingMembers={existingMembersForForm}
        existingVendorMobiles={vendorMobileNationalSet}
        existingVendorEmails={vendorEmailSet}
        serverFieldErrors={memberServerFieldErrors}
        onClearServerFieldErrors={clearMemberServerFieldErrors}
        roles={roles}
        onOpenAddRole={() => router.push("/roles")}
      />

      <TeamMemberViewDrawer
        open={!!viewMember}
        memberId={viewMember?.id ?? null}
        onClose={() => setViewMember(null)}
      />
    </>
  );
}
