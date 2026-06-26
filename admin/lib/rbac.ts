import { api } from "@/lib/api";

export type RbacRoleStatus = "active" | "inactive";

export type RbacRole = {
  id: string;
  name: string;
  description: string;
  permissions: string[];
  status: RbacRoleStatus;
};

export type CreateRbacRolePayload = {
  name: string;
  description?: string;
  permissions: string[];
};

export type UpdateRbacRolePayload = {
  name?: string;
  description?: string;
  permissions?: string[];
};

export type StaffRoleMapping = {
  vendorUserId: string;
  roleId: string;
  roleName?: string;
  permissions?: string[];
  roleDescription?: string;
};

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

function extractId(value: unknown): string {
  if (typeof value === "string" || typeof value === "number") {
    return String(value).trim();
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      const nested = extractId(item);
      if (nested) return nested;
    }
    return "";
  }
  if (value && typeof value === "object") {
    const rec = value as Record<string, unknown>;
    return (
      extractId(rec.id) ||
      extractId(rec._id) ||
      extractId(rec.$oid) ||
      extractId(rec.value) ||
      ""
    );
  }
  return "";
}

function normalizeStatus(value: unknown): RbacRoleStatus {
  if (typeof value === "string") {
    const v = value.toLowerCase();
    if (v === "inactive" || v === "disabled" || v === "false" || v === "0") return "inactive";
    if (v === "active" || v === "enabled" || v === "true" || v === "1") return "active";
  }
  if (typeof value === "number") return value === 1 ? "active" : "inactive";
  if (typeof value === "boolean") return value ? "active" : "inactive";
  return "active";
}

function normalizePermissions(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const out = new Set<string>();
  value.forEach((item) => {
    const raw = String(item ?? "").trim();
    if (!raw) return;
    // Backend may return colon-delimited keys (e.g. "products:view").
    // Frontend RBAC checks expect dot-delimited keys (e.g. "products.view").
    out.add(raw.replace(/:+/g, "."));
  });
  return Array.from(out);
}

function parseRole(raw: unknown): RbacRole | null {
  const r = asRecord(raw);
  const idRaw = r.id ?? r._id ?? r.roleId;
  const id = String(idRaw ?? "").trim();
  if (!id) return null;
  return {
    id,
    name: String(r.name ?? r.roleName ?? "").trim(),
    description: String(r.description ?? "").trim(),
    permissions: normalizePermissions(r.permissions),
    status: normalizeStatus(r.status ?? r.is_active ?? r.isActive),
  };
}

export function parseDuplicateRoleNameError(data: unknown): string | null {
  const body = asRecord(data);
  const message = body.message;
  const text =
    typeof message === "string"
      ? message
      : Array.isArray(message)
        ? message.map((x) => String(x)).join(" ")
        : typeof body.error === "string"
          ? body.error
          : "";
  const lower = text.toLowerCase();
  if (!lower) return null;
  const hasName = lower.includes("role") || lower.includes("name");
  const isDuplicate =
    lower.includes("already") ||
    lower.includes("exists") ||
    lower.includes("duplicate") ||
    lower.includes("unique");
  return hasName && isDuplicate ? text : null;
}

export function parseAnyApiMessage(data: unknown): string {
  const body = asRecord(data);
  const message = body.message;
  if (typeof message === "string") return message;
  if (Array.isArray(message)) return message.map((x) => String(x)).join(", ");
  if (typeof body.error === "string") return body.error;
  return "Something went wrong. Please try again.";
}

export async function fetchRbacRoles(onlyActive = false): Promise<RbacRole[]> {
  const { data } = await api.get<unknown>("/admin/rbac/roles");
  const root = asRecord(data);
  const rows =
    Array.isArray(root.data) ? root.data : Array.isArray(data) ? (data as unknown[]) : [];
  const parsed = rows.map(parseRole).filter((r): r is RbacRole => !!r);
  return onlyActive ? parsed.filter((r) => r.status === "active") : parsed;
}

export async function createRbacRole(payload: CreateRbacRolePayload): Promise<RbacRole | null> {
  const { data } = await api.post<unknown>("/admin/rbac/roles", payload);
  const root = asRecord(data);
  const raw = root.data && typeof root.data === "object" ? root.data : data;
  return parseRole(raw);
}

export async function updateRbacRole(
  roleId: string,
  payload: UpdateRbacRolePayload
): Promise<RbacRole | null> {
  const { data } = await api.patch<unknown>(
    `/admin/rbac/roles/${encodeURIComponent(roleId)}`,
    payload
  );
  const root = asRecord(data);
  const raw = root.data && typeof root.data === "object" ? root.data : data;
  return parseRole(raw);
}

export async function updateRbacRoleStatus(
  roleId: string,
  status: RbacRoleStatus
): Promise<RbacRoleStatus> {
  const { data } = await api.patch<unknown>(
    `/admin/rbac/roles/${encodeURIComponent(roleId)}/status`,
    { status }
  );
  const root = asRecord(data);
  const raw = root.data && typeof root.data === "object" ? asRecord(root.data) : root;
  return normalizeStatus(raw.status ?? raw.is_active ?? raw.isActive);
}

export async function deleteRbacRole(roleId: string): Promise<void> {
  await api.delete(`/admin/rbac/roles/${encodeURIComponent(roleId)}/delete`);
}

export async function assignStaffRole(vendorUserId: string, roleId: string): Promise<void> {
  await api.post("/admin/rbac/staff/roles", { vendorUserId, roleId });
}

export async function updateStaffRole(vendorUserId: string, roleId: string): Promise<void> {
  await api.patch("/admin/rbac/staff/roles", { vendorUserId, roleId });
}

export async function removeStaffRole(vendorUserId: string): Promise<void> {
  const trimmed = String(vendorUserId ?? "").trim();
  if (!trimmed) throw new Error("Missing vendorUserId");
  // Axios supports request body on delete via `data`.
  await api.delete("/admin/rbac/staff/roles", { data: { vendorUserId: trimmed } });
}

export type PermissionCatalogItem = {
  key: string;
  label: string;
  description: string;
};

export type PermissionsCatalog = {
  dashboard: PermissionCatalogItem[];
  allPermissions: string[];
};

export type StaffPermissionContext = {
  effectivePermissions: string[];
  roleId?: string;
  roleName?: string;
};

/** Parent — grants all dashboard KPI sections (backend may expand on save). */
export const DASHBOARD_VIEW_ALL = "dashboard:view";

/** Scoped dashboard KPI sections (colon keys as returned by the catalog API). */
export const DASHBOARD_SECTION_PERMISSIONS = [
  "dashboard:manufacturers:view",
  "dashboard:products:view",
  "dashboard:certification:view",
] as const;

export function permissionKeyVariants(key: string): string[] {
  const trimmed = String(key ?? "").trim();
  if (!trimmed) return [];
  const colon = trimmed.includes(":") ? trimmed : trimmed.replace(/\./g, ":");
  const dot = trimmed.includes(".") ? trimmed : trimmed.replace(/:/g, ".");
  return Array.from(new Set([trimmed, colon, dot]));
}

export function permissionKeyInSet(set: Set<string>, key: string): boolean {
  return permissionKeyVariants(key).some((variant) => set.has(variant));
}

export function permissionKeyToApi(key: string): string {
  const trimmed = String(key ?? "").trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("dashboard")) {
    return trimmed.includes(":") ? trimmed : trimmed.replace(/\./g, ":");
  }
  return trimmed.includes(":") ? trimmed : trimmed.replace(/\./g, ":");
}

/** Revenue analytics — dashboard or payments view (colon or dot keys). */
export function hasRevenueAnalyticsPermission(perms: Set<string> | null | undefined): boolean {
  if (!perms) return true;
  return (
    permissionKeyInSet(perms, DASHBOARD_VIEW_ALL) ||
    permissionKeyInSet(perms, "dashboard.view") ||
    permissionKeyInSet(perms, "payments:view") ||
    permissionKeyInSet(perms, "payments.view")
  );
}

export function hasAnyDashboardSectionPermission(perms: Set<string> | null | undefined): boolean {
  if (!perms) return true;
  if (permissionKeyInSet(perms, DASHBOARD_VIEW_ALL)) return true;
  if (permissionKeyInSet(perms, "dashboard.view")) return true;
  return DASHBOARD_SECTION_PERMISSIONS.some((key) => permissionKeyInSet(perms, key));
}

export type DashboardVisibleSections = {
  manufacturers: boolean;
  products: boolean;
  certification: boolean;
};

/** Map staff dashboard permissions to KPI section visibility. */
export function dashboardVisibleSectionsFromPermissions(
  perms: Set<string>
): DashboardVisibleSections {
  if (
    permissionKeyInSet(perms, DASHBOARD_VIEW_ALL) ||
    permissionKeyInSet(perms, "dashboard.view")
  ) {
    return { manufacturers: true, products: true, certification: true };
  }
  return {
    manufacturers: permissionKeyInSet(perms, "dashboard:manufacturers:view"),
    products: permissionKeyInSet(perms, "dashboard:products:view"),
    certification: permissionKeyInSet(perms, "dashboard:certification:view"),
  };
}

export function expandDashboardPermissionsForSave(perms: string[]): string[] {
  const out = new Set<string>();
  perms.forEach((p) => {
    const apiKey = permissionKeyToApi(p);
    if (apiKey) out.add(apiKey);
  });
  if (out.has(DASHBOARD_VIEW_ALL)) {
    DASHBOARD_SECTION_PERMISSIONS.forEach((key) => out.add(key));
  }
  return Array.from(out);
}

function parsePermissionCatalogItem(raw: unknown): PermissionCatalogItem | null {
  const r = asRecord(raw);
  const key = String(r.key ?? "").trim();
  if (!key) return null;
  return {
    key,
    label: String(r.label ?? key).trim(),
    description: String(r.description ?? "").trim(),
  };
}

export async function fetchPermissionsCatalog(): Promise<PermissionsCatalog> {
  const { data } = await api.get<unknown>("/admin/rbac/permissions/catalog");
  const root = asRecord(data);
  const payload = asRecord(root.data ?? root);
  const dashboardRaw = Array.isArray(payload.dashboard) ? payload.dashboard : [];
  const dashboard = dashboardRaw
    .map(parsePermissionCatalogItem)
    .filter((item): item is PermissionCatalogItem => !!item);
  const allPermissions = Array.isArray(payload.allPermissions)
    ? payload.allPermissions.map((p) => String(p ?? "").trim()).filter(Boolean)
    : [];
  return { dashboard, allPermissions };
}

export async function fetchStaffPermissionContext(
  vendorUserId?: string
): Promise<StaffPermissionContext> {
  const query = vendorUserId ? `?vendorUserId=${encodeURIComponent(vendorUserId)}` : "";
  const { data } = await api.get<unknown>(`/admin/rbac/staff/permission-context${query}`);
  const root = asRecord(data);
  const payload = asRecord(root.data ?? root);
  const effectivePermissions = normalizePermissions(
    payload.effectivePermissions ?? payload.permissions
  );
  return {
    effectivePermissions,
    roleId: String(payload.roleId ?? "").trim() || undefined,
    roleName: String(payload.roleName ?? "").trim() || undefined,
  };
}

export async function fetchStaffRoles(vendorUserId?: string): Promise<StaffRoleMapping[]> {
  const query = vendorUserId ? `?vendorUserId=${encodeURIComponent(vendorUserId)}` : "";
  const { data } = await api.get<unknown>(`/admin/rbac/staff/roles${query}`);
  const root = asRecord(data);
  const rows = Array.isArray(root.data)
    ? root.data
    : root.data && typeof root.data === "object"
      ? [root.data]
      : Array.isArray(data)
        ? (data as unknown[])
        : data && typeof data === "object"
          ? [data]
          : [];
  return rows
    .map((item) => {
      const r = asRecord(item);
      const roleIdObj = asRecord(r.roleId);
      const roleObj = asRecord(r.role);
      const roleSource = Object.keys(roleObj).length ? roleObj : roleIdObj;
      const uid =
        extractId(r.vendorUserId) ||
        extractId(r.userId) ||
        extractId(r.staffId) ||
        extractId(vendorUserId) ||
        "";
      const roleId = typeof r.roleId === "string" ? r.roleId.trim() : extractId(roleSource);
      const permissions = normalizePermissions(
        r.permissions ??
          r.effectivePermissions ??
          roleSource.permissions ??
          roleSource.effectivePermissions ??
          asRecord(r.data).permissions ??
          asRecord(r.data).effectivePermissions
      );
      if (!roleId && permissions.length === 0) return null;
      return {
        vendorUserId: uid || "unknown",
        roleId: roleId || "unknown",
        roleName: String(r.roleName ?? roleSource.name ?? "").trim() || undefined,
        roleDescription:
          String(r.roleDescription ?? roleSource.description ?? "").trim() || undefined,
        permissions,
      } as StaffRoleMapping;
    })
    .filter((m): m is StaffRoleMapping => !!m);
}
