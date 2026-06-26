"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import axios from "axios";
import { FiChevronDown, FiChevronUp, FiEdit2, FiTrash2 } from "react-icons/fi";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/Button";
import { PortalListPage } from "@/components/portal/portal-list-page";
import { PortalPage } from "@/components/portal/portal-page";
import { buildTotalActiveInactiveStats, portalStatCardsToBannerStats } from "@/lib/portalStatCards";
import { Shield } from "lucide-react";
import { Switch } from "@/components/ui/Switch";
import { Tooltip } from "@/components/ui/Tooltip";
import { ConfirmActionModal } from "@/components/ui/ConfirmActionModal";
import { CreateRoleDrawer } from "@/components/team-management/CreateRoleDrawer";
import { adminPath } from "@/lib/adminBasePath";
import { clearStoredTokens, setAuthToken } from "@/lib/api";
import {
  deleteRbacRole,
  fetchRbacRoles,
  parseAnyApiMessage,
  updateRbacRoleStatus,
  type RbacRole,
} from "@/lib/rbac";
import { resetAdminListSearchAfterAction } from "@/lib/resetAdminListSearchAfterAction";

export default function RolesPage() {
  type SortKey = "id" | "role";
  type SortOrder = "asc" | "desc";

  const [roles, setRoles] = useState<RbacRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("id");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<RbacRole | null>(null);
  const [pendingStatusRole, setPendingStatusRole] = useState<RbacRole | null>(null);
  const [pendingDeleteRole, setPendingDeleteRole] = useState<RbacRole | null>(null);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const loadRoles = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await fetchRbacRoles(false);
      setRoles(rows);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        clearStoredTokens();
        setAuthToken(null);
        window.location.href = adminPath("/login");
        return;
      }
      toast.error("Failed to load roles.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRoles();
  }, [loadRoles]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const baseRows = !q
      ? roles
      : roles.filter((role) => role.name.toLowerCase().includes(q));
    const sortedRows = [...baseRows].sort((a, b) => {
      if (sortKey === "id") {
        const delta = String(a.id).localeCompare(String(b.id), undefined, { sensitivity: "base" });
        return sortOrder === "asc" ? delta : -delta;
      }
      const delta = a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
      return sortOrder === "asc" ? delta : -delta;
    });
    return sortedRows;
  }, [query, roles, sortKey, sortOrder]);

  const totalItems = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedRoles = useMemo(
    () => filtered.slice(startIndex, startIndex + pageSize),
    [filtered, startIndex, pageSize]
  );

  useEffect(() => {
    setPage(1);
  }, [query, sortKey, sortOrder]);

  useEffect(() => {
    if (totalItems > 0 && page > totalPages) {
      setPage(totalPages);
    }
  }, [totalItems, totalPages, page]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
      return;
    }
    setSortKey(key);
    setSortOrder("asc");
  };

  const SortChevron = ({ k }: { k: SortKey }) => (
    <span className="inline-flex shrink-0 text-gray-500 dark:text-gray-400" aria-hidden>
      {sortKey === k && sortOrder === "asc" ? <FiChevronUp size={16} /> : <FiChevronDown size={16} />}
    </span>
  );

  const SortableHeader = ({ label, k }: { label: React.ReactNode; k: SortKey }) => (
    <span className="inline-flex items-center justify-center gap-1.5 text-[14px]">
      <span>{label}</span>
      <SortChevron k={k} />
    </span>
  );

  const handleStatusToggle = async () => {
    if (!pendingStatusRole || statusUpdating) return;
    const nextStatus = pendingStatusRole.status === "active" ? "inactive" : "active";
    setStatusUpdating(true);
    try {
      const resolvedStatus = await updateRbacRoleStatus(pendingStatusRole.id, nextStatus);
      setRoles((prev) =>
        prev.map((role) =>
          role.id === pendingStatusRole.id ? { ...role, status: resolvedStatus } : role
        )
      );
      await resetAdminListSearchAfterAction(
        { search: query, setQuery, setPage },
        () => loadRoles()
      );
      toast.success("Role status updated successfully");
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        clearStoredTokens();
        setAuthToken(null);
        window.location.href = adminPath("/login");
        return;
      }
      if (axios.isAxiosError(err) && [400, 404, 409].includes(err.response?.status ?? 0)) {
        toast.error(parseAnyApiMessage(err.response?.data));
      } else {
        toast.error("Failed to update role status.");
      }
    } finally {
      setStatusUpdating(false);
      setPendingStatusRole(null);
    }
  };

  const handleDeleteRole = async () => {
    if (!pendingDeleteRole || deleting) return;
    setDeleting(true);
    try {
      await deleteRbacRole(pendingDeleteRole.id);
      toast.success("Role deleted successfully");
      await resetAdminListSearchAfterAction(
        { search: query, setQuery, setPage },
        () => loadRoles()
      );
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        clearStoredTokens();
        setAuthToken(null);
        window.location.href = adminPath("/login");
        return;
      }
      if (axios.isAxiosError(err) && [400, 404, 409].includes(err.response?.status ?? 0)) {
        const backendMessage = parseAnyApiMessage(err.response?.data);
        if (backendMessage.toLowerCase().includes("assigned to staff")) {
          toast.error(backendMessage);
          toast.error("This role is assigned to staff. Reassign staff roles first.");
        } else {
          toast.error(backendMessage);
        }
      } else {
        toast.error("Failed to delete role.");
      }
    } finally {
      setDeleting(false);
      setPendingDeleteRole(null);
    }
  };

  const stats = useMemo(() => {
    const active = roles.filter((r) => r.status === "active").length;
    return buildTotalActiveInactiveStats({
      totalLabel: "Total Roles",
      totalIcon: Shield,
      total: roles.length,
      active,
      inactive: roles.length - active,
    });
  }, [roles]);

  return (
    <>
      <PortalPage>
        <PortalListPage
          bannerStats={portalStatCardsToBannerStats(stats)}
        breadcrumbLabel="Roles"
        title="Roles"
        search={query}
        onSearchChange={setQuery}
        searchPlaceholder="Search by role name"
        showExport={false}
        onAdd={() => {
          setEditingRole(null);
          setIsDrawerOpen(true);
        }}
        showAdd
        addLabel="Add Role"
        toolbarExtra={
          <Link href={adminPath("/team-management")}>
            <Button variant="outline" size="sm" className="whitespace-nowrap">
              Team Members
            </Button>
          </Link>
        }
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setPage}
        totalItems={totalItems}
        startIndex={startIndex}
        pageItemCount={paginatedRoles.length}
        paginationDisabled={loading}
      >
        <div className="w-full overflow-x-auto px-4 pb-4 pt-1">
        <table className="w-full min-w-[760px] table-fixed">
          <thead>
            <tr className="border-b bg-gray-50 dark:border-gray-800 dark:bg-gray-950/40">
              <th
                className="w-[28%] cursor-pointer select-none p-4 text-left text-[14px] font-semibold text-gray-500 dark:text-gray-400"
                onClick={() => handleSort("role")}
              >
                <SortableHeader label="Role" k="role" />
              </th>
              <th className="w-[42%] p-4 text-left text-[14px] font-semibold text-gray-500 dark:text-gray-400">
                Description
              </th>
              <th className="w-[15%] p-4 text-center text-[14px] font-semibold text-gray-500 dark:text-gray-400">
                Status
              </th>
              <th className="w-[15%] p-4 text-center text-[14px] font-semibold lowercase first-letter:uppercase text-gray-500 dark:text-gray-400">
                actions
              </th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={4} className="p-12 text-center text-sm text-gray-500 dark:text-gray-400">
                  Loading roles...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={4} className="p-12 text-center text-sm text-gray-500 dark:text-gray-400">
                  No roles found.
                </td>
              </tr>
            ) : (
              paginatedRoles.map((role) => (
                <tr
                  key={role.id}
                  className="group border-b border-gray-100 transition-colors last:border-0 hover:bg-[#28a745]/5 dark:border-gray-800 dark:hover:bg-emerald-900/10"
                >
                  <td className="min-w-[140px] max-w-md p-4 align-top text-sm font-semibold text-gray-800 dark:text-gray-100">
                    <span className="block min-w-0 whitespace-normal break-words [overflow-wrap:anywhere]">{role.name}</span>
                  </td>
                  <td className="p-4 align-middle text-sm text-gray-700 dark:text-gray-200">
                    <span className="block truncate" title={role.description || "-"}>
                      {role.description || "-"}
                    </span>
                  </td>
                  <td className="p-4 align-middle text-center">
                    <div className="flex items-center justify-center">
                      <Switch
                        size="sm"
                        checked={role.status === "active"}
                        onClick={() => setPendingStatusRole(role)}
                      />
                    </div>
                  </td>
                  <td className="p-4 align-middle">
                    <div className="flex items-center justify-center gap-1 opacity-70 transition-opacity group-hover:opacity-100">
                      <Tooltip content="Edit" side="bottom">
                        <Button
                          variant="icon"
                          className="h-10 w-10 text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-200"
                          onClick={() => {
                            setEditingRole(role);
                            setIsDrawerOpen(true);
                          }}
                          aria-label="Edit"
                        >
                          <FiEdit2 className="h-5 w-5" />
                        </Button>
                      </Tooltip>
                      <Tooltip content="Delete" side="bottom">
                        <Button
                          variant="icon"
                          className="h-10 w-10 text-gray-500 hover:bg-gray-100 hover:text-red-500 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-red-400"
                          onClick={() => setPendingDeleteRole(role)}
                          aria-label="Delete"
                        >
                          <FiTrash2 className="h-5 w-5" />
                        </Button>
                      </Tooltip>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        </div>
      </PortalListPage>
      </PortalPage>

      <CreateRoleDrawer
        open={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        onSaved={async () => {
          await resetAdminListSearchAfterAction(
            { search: query, setQuery, setPage },
            () => loadRoles()
          );
          toast.success(editingRole ? "Role updated successfully" : "Role created successfully");
        }}
        mode={editingRole ? "edit" : "create"}
        role={editingRole}
        existingRoles={roles}
      />

      <ConfirmActionModal
        open={!!pendingStatusRole}
        title={
          pendingStatusRole?.status === "active"
            ? "Deactivate role?"
            : "Activate role?"
        }
        description={
          pendingStatusRole ? (
            <span>
              Are you sure you want to{" "}
              {pendingStatusRole.status === "active" ? "deactivate" : "activate"}{" "}
              <span className="font-semibold">{pendingStatusRole.name}</span>?
            </span>
          ) : null
        }
        cancelLabel="No"
        confirmLabel={pendingStatusRole?.status === "active" ? "Yes, Deactivate" : "Yes, Activate"}
        confirmVariant={pendingStatusRole?.status === "active" ? "danger" : "primary"}
        onCancel={() => {
          if (statusUpdating) return;
          setPendingStatusRole(null);
        }}
        onConfirm={handleStatusToggle}
        isLoading={statusUpdating}
        loadingConfirmLabel="Saving..."
      />

      <ConfirmActionModal
        open={!!pendingDeleteRole}
        title="Delete role?"
        description={
          pendingDeleteRole ? (
            <span>
              Are you sure you want to delete <span className="font-semibold">{pendingDeleteRole.name}</span>?
              <br />
              You won't be able to revert this.
            </span>
          ) : null
        }
        cancelLabel="No"
        confirmLabel="Yes, Delete"
        confirmVariant="danger"
        onCancel={() => {
          if (deleting) return;
          setPendingDeleteRole(null);
        }}
        onConfirm={handleDeleteRole}
        isLoading={deleting}
        loadingConfirmLabel="Deleting..."
      />
    </>
  );
}
