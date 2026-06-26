import { useEffect, useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PermissionMatrixCard } from "@/components/admin/permission-matrix-card";
import { Label } from "@/components/ui/label";
import { PortalSheet } from "@/components/admin/portal-sheet";
import type { AdminRole, PermissionAction, PermissionModule } from "@/lib/admin-rbac";
import { PERMISSION_MODULES } from "@/lib/admin-rbac";
import { portalIos } from "@/lib/portal-ui-classes";
import { cn } from "@/lib/utils";

export type RoleFormValues = {
  name: string;
  description: string;
  permissions: Record<string, PermissionAction[]>;
};

const emptyRoleForm = (): RoleFormValues => ({
  name: "",
  description: "",
  permissions: {},
});

function roleToForm(role: AdminRole): RoleFormValues {
  return {
    name: role.name,
    description: role.description,
    permissions: { ...role.permissions },
  };
}

interface CreateRoleSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing?: AdminRole | null;
  onSave: (values: RoleFormValues) => void;
}

export function CreateRoleSheet({ open, onOpenChange, editing, onSave }: CreateRoleSheetProps) {
  const [form, setForm] = useState<RoleFormValues>(emptyRoleForm);
  const [moduleSearch, setModuleSearch] = useState("");

  useEffect(() => {
    if (open) {
      setForm(editing ? roleToForm(editing) : emptyRoleForm());
      setModuleSearch("");
    }
  }, [open, editing]);

  const filteredModules = useMemo(() => {
    const q = moduleSearch.trim().toLowerCase();
    if (!q) return PERMISSION_MODULES;
    return PERMISSION_MODULES.filter((m) => m.label.toLowerCase().includes(q));
  }, [moduleSearch]);

  const totalPermissionsSelected = useMemo(
    () => Object.values(form.permissions).reduce((n, arr) => n + arr.length, 0),
    [form.permissions]
  );

  const toggleAction = (moduleId: string, action: PermissionAction) => {
    setForm((prev) => {
      const current = prev.permissions[moduleId] ?? [];
      const next = current.includes(action)
        ? current.filter((a) => a !== action)
        : [...current, action];
      const permissions = { ...prev.permissions };
      if (next.length) permissions[moduleId] = next;
      else delete permissions[moduleId];
      return { ...prev, permissions };
    });
  };

  const selectRow = (mod: PermissionModule) => {
    setForm((prev) => ({
      ...prev,
      permissions: { ...prev.permissions, [mod.id]: [...mod.actions] },
    }));
  };

  const clearRow = (mod: PermissionModule) => {
    setForm((prev) => {
      const permissions = { ...prev.permissions };
      delete permissions[mod.id];
      return { ...prev, permissions };
    });
  };

  const selectAll = () => {
    const permissions: Record<string, PermissionAction[]> = {};
    PERMISSION_MODULES.forEach((mod) => {
      permissions[mod.id] = [...mod.actions];
    });
    setForm((prev) => ({ ...prev, permissions }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    onSave(form);
    onOpenChange(false);
  };

  const title = editing ? "Edit Role" : "Create Role";

  return (
    <PortalSheet open={open} onOpenChange={onOpenChange} maxWidth="max-w-[640px]">
      <form onSubmit={handleSubmit} className="flex h-full flex-col">
        <header className="shrink-0 border-b border-black/[0.06] px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-[17px] font-semibold text-[#1C1C1E]">{title}</h2>
              <p className={cn(portalIos.footnote, "mt-0.5")}>
                Define access by selecting menu-wise permissions.
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8 shrink-0 rounded-full text-[#8E8E93] hover:bg-[#F2F2F7]"
              onClick={() => onOpenChange(false)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Role Name" required>
              <Input
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="Enter Role Name"
                className="h-10 rounded-xl border-black/[0.08] text-[15px]"
              />
            </Field>
            <Field label="Description">
              <Input
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Enter Description"
                className="h-10 rounded-xl border-black/[0.08] text-[15px]"
              />
            </Field>
          </div>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <Label className="text-[15px] font-semibold text-[#1C1C1E]">
                Permission Matrix<span className="text-[#FF3B30]"> *</span>
              </Label>
              <p className={cn(portalIos.footnote, "mt-0.5")}>
                {totalPermissionsSelected} permission{totalPermissionsSelected === 1 ? "" : "s"} selected
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative flex-1 sm:w-52">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E8E93]" />
                <Input
                  value={moduleSearch}
                  onChange={(e) => setModuleSearch(e.target.value)}
                  placeholder="Search module..."
                  className="h-9 rounded-xl border-[#15803D]/20 bg-white pl-9 text-[14px] shadow-[0_1px_2px_rgba(0,0,0,0.03)] focus-visible:ring-[#15803D]/30"
                />
              </div>
              <Button type="button" variant="ghost" className={portalIos.btnToolbar} onClick={selectAll}>
                Select All
              </Button>
            </div>
          </div>

          <div className={cn(portalIos.permissionMatrixSurface, "mt-3 space-y-4")}>
            {filteredModules.map((mod) => (
              <PermissionMatrixCard
                key={mod.id}
                module={mod}
                permissions={form.permissions[mod.id] ?? []}
                onToggleAction={toggleAction}
                onSelectRow={() => selectRow(mod)}
                onClearRow={() => clearRow(mod)}
              />
            ))}
          </div>
        </div>

        <footer className="flex shrink-0 justify-end gap-2 border-t border-black/[0.06] px-5 py-4">
          <Button type="button" variant="ghost" className={portalIos.btnSecondary} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="submit"
            className={cn(portalIos.btnPrimary, "bg-[#15803D] hover:bg-[#166534] text-white")}
          >
            Save
          </Button>
        </footer>
      </form>
    </PortalSheet>
  );
}

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-[13px] font-medium text-[#1C1C1E]">
        {label}
        {required && <span className="text-[#FF3B30]"> *</span>}
      </Label>
      {children}
    </div>
  );
}
