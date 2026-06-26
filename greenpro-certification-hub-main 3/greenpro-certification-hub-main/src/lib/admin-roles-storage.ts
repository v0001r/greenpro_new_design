import { INITIAL_ROLES, type AdminRole, type PermissionAction } from "@/lib/admin-rbac";

const STORAGE_KEY = "greenpro-admin-roles";
const VALID_ACTIONS: PermissionAction[] = ["add", "update", "delete"];

type LegacyRole = AdminRole & { dashboardExtras?: string[] };

/** Strip removed view permissions and legacy dashboard extras */
export function normalizeAdminRole(role: LegacyRole): AdminRole {
  const permissions: Record<string, PermissionAction[]> = {};

  for (const [moduleId, actions] of Object.entries(role.permissions ?? {})) {
    const filtered = (actions as string[]).filter((a): a is PermissionAction =>
      VALID_ACTIONS.includes(a as PermissionAction)
    );
    if (filtered.length) permissions[moduleId] = filtered;
  }

  if (role.dashboardExtras?.length && !permissions.dashboard) {
    permissions.dashboard = ["add", "update"];
  }

  return {
    id: role.id,
    name: role.name,
    description: role.description,
    permissions,
  };
}

export function loadAdminRoles(): AdminRole[] {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LegacyRole[];
      return parsed.map(normalizeAdminRole);
    }
  } catch {
    /* ignore */
  }
  return INITIAL_ROLES.map(normalizeAdminRole);
}

export function saveAdminRoles(roles: AdminRole[]): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(roles.map(normalizeAdminRole)));
  } catch {
    throw new Error("Unable to save changes. Your browser storage may be full or unavailable.");
  }
}
