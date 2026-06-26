import { useMemo, useState } from "react";
import { ConfirmDeleteDialog } from "@/components/admin/confirm-delete-dialog";
import { CreateRoleSheet, type RoleFormValues } from "@/components/admin/create-role-sheet";
import { useConfirmDelete } from "@/hooks/use-confirm-delete";
import {
  PortalPage,
  PortalDataCard,
  PortalToolbar,
  ROLE_ASSIGNMENT_OPTIONS,
  PortalTableWrap,
  PortalTableHead,
  PortalTableTh,
  PortalTableRow,
  PortalTableFooter,
  PortalActionCell,
  PortalRowActions,
} from "@/components/portal";
import { useToast } from "@/hooks/use-toast";
import type { AdminRole } from "@/lib/admin-rbac";
import { INITIAL_TEAM_MEMBERS } from "@/lib/admin-rbac";
import { loadAdminRoles, saveAdminRoles } from "@/lib/admin-roles-storage";
import { useListFilters } from "@/hooks/use-list-filters";

export default function AdminRoles() {
  const { toast } = useToast();
  const [roles, setRoles] = useState<AdminRole[]>(loadAdminRoles);

  const deleteConfirm = useConfirmDelete<AdminRole>();

  const updateRoles = (next: AdminRole[]) => {
    setRoles(next);
    saveAdminRoles(next);
  };
  const [search, setSearch] = useState("");
  const [showSheet, setShowSheet] = useState(false);
  const [editing, setEditing] = useState<AdminRole | null>(null);
  const { filters, setFilter, clearFilters, activeFilterCount } = useListFilters({
    assignment: "all",
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = roles;
    if (q) {
      list = list.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q)
      );
    }
    if (filters.assignment === "assigned") {
      list = list.filter((r) =>
        INITIAL_TEAM_MEMBERS.some((m) => m.roleIds.includes(r.id))
      );
    } else if (filters.assignment === "unassigned") {
      list = list.filter(
        (r) => !INITIAL_TEAM_MEMBERS.some((m) => m.roleIds.includes(r.id))
      );
    }
    return list;
  }, [roles, search, filters.assignment]);

  const handleSave = (values: RoleFormValues) => {
    const payload = {
      name: values.name.trim(),
      description: values.description.trim(),
      permissions: values.permissions,
    };

    if (editing) {
      updateRoles(
        roles.map((r) => (r.id === editing.id ? { ...r, ...payload } : r))
      );
      toast({ title: "Role updated" });
    } else {
      const id = `role-${Date.now()}`;
      updateRoles([...roles, { id, ...payload }]);
      toast({ title: "Role created" });
    }
    setEditing(null);
  };

  return (
    <PortalPage>
      <PortalDataCard>
        <PortalToolbar
          title="Roles"
          subtitle="Define portal access for team members"
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search roles..."
          activeFilterCount={activeFilterCount}
          onClearFilters={clearFilters}
          filterFields={[
                {
                  id: "assignment",
                  label: "Team assignment",
                  value: filters.assignment,
                  onChange: (v) => setFilter("assignment", v),
                  options: ROLE_ASSIGNMENT_OPTIONS,
                },
              ]}
          showExport={false}
          addLabel="Create Role"
          onAdd={() => {
            setEditing(null);
            setShowSheet(true);
          }}
        />

        <PortalTableWrap minWidth="640px">
          <PortalTableHead>
            <PortalTableTh>Role</PortalTableTh>
            <PortalTableTh>Description</PortalTableTh>
            <PortalTableTh align="center">Actions</PortalTableTh>
          </PortalTableHead>
          <tbody>
            {filtered.map((role) => (
              <PortalTableRow key={role.id}>
                <td className="font-semibold text-[#1C1C1E]">{role.name}</td>
                <td className="text-[#8E8E93]">{role.description || "—"}</td>
                <PortalActionCell>
                  <PortalRowActions
                    showView={false}
                    onEdit={() => {
                      setEditing(role);
                      setShowSheet(true);
                    }}
                    onDelete={() => deleteConfirm.requestDelete(role)}
                  />
                </PortalActionCell>
              </PortalTableRow>
            ))}
          </tbody>
        </PortalTableWrap>
        <PortalTableFooter summary={`Showing ${filtered.length} of ${roles.length} roles`} />
      </PortalDataCard>

      <ConfirmDeleteDialog
        open={deleteConfirm.isOpen}
        onOpenChange={deleteConfirm.setOpen}
        title={
          deleteConfirm.target
            ? `Delete role "${deleteConfirm.target.name}"?`
            : "Delete role?"
        }
        description={
          <>
            This action cannot be undone. Team members assigned to this role will lose the
            permissions linked to it. Portal access may be affected until a new role is assigned.
          </>
        }
        loading={deleteConfirm.loading}
        error={deleteConfirm.error}
        onConfirm={() =>
          deleteConfirm.executeDelete(async () => {
            const role = deleteConfirm.target!;
            if (role.id === "role-1") {
              throw new Error("The Super Admin role is protected and cannot be deleted.");
            }
            const inUse = INITIAL_TEAM_MEMBERS.some((m) => m.roleIds.includes(role.id));
            if (inUse) {
              throw new Error(
                "This role is assigned to one or more team members. Reassign them before deleting."
              );
            }
            updateRoles(roles.filter((r) => r.id !== role.id));
          }, "Role deleted")
        }
      />

      <CreateRoleSheet
        open={showSheet}
        onOpenChange={(open) => {
          setShowSheet(open);
          if (!open) setEditing(null);
        }}
        editing={editing}
        onSave={handleSave}
      />
    </PortalPage>
  );
}
