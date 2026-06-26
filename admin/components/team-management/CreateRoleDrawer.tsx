"use client";

import * as React from "react";
import * as ReactDOM from "react-dom";
import axios from "axios";
import { FiX } from "react-icons/fi";
import { Button } from "@/components/ui/Button";
import {
  createRbacRole,
  DASHBOARD_SECTION_PERMISSIONS,
  DASHBOARD_VIEW_ALL,
  expandDashboardPermissionsForSave,
  fetchPermissionsCatalog,
  parseAnyApiMessage,
  parseDuplicateRoleNameError,
  permissionKeyInSet,
  permissionKeyToApi,
  permissionKeyVariants,
  updateRbacRole,
  updateRbacRoleStatus,
  type PermissionCatalogItem,
  type UpdateRbacRolePayload,
  type RbacRole,
} from "@/lib/rbac";

type ModuleDefinition = {
  key: string;
  label: string;
  actions: Array<"view" | "add" | "update" | "delete">;
};

const FALLBACK_DASHBOARD_CATALOG: PermissionCatalogItem[] = [
  {
    key: DASHBOARD_VIEW_ALL,
    label: "Dashboard (all stats)",
    description: "View all dashboard KPI sections",
  },
  {
    key: "dashboard:manufacturers:view",
    label: "View — Manufacturers",
    description: "Manufacturers KPI on admin home",
  },
  {
    key: "dashboard:products:view",
    label: "View — Products",
    description: "Product submissions KPI on admin home",
  },
  {
    key: "dashboard:certification:view",
    label: "View — Certification",
    description: "Certification progress on admin home",
  },
];

const DASHBOARD_CATALOG_ORDER = [
  DASHBOARD_VIEW_ALL,
  ...DASHBOARD_SECTION_PERMISSIONS,
] as const;

const MODULES: ModuleDefinition[] = [
  { key: "categories", label: "Categories", actions: ["view", "add", "update", "delete"] },
  { key: "manage-sectors", label: "Manage Sectors", actions: ["view", "add", "update", "delete"] },
  { key: "manage-standards", label: "Manage Standards", actions: ["view", "add", "update", "delete"] },
  { key: "manufacturers", label: "Manufacturers", actions: ["view", "add", "update", "delete"] },
  { key: "products", label: "Products", actions: ["view", "add", "update", "delete"] },
  { key: "payment-history", label: "Payment History", actions: ["view"] },
  { key: "events", label: "Events", actions: ["view", "add", "update", "delete"] },
  { key: "inquiries", label: "Inquiries", actions: ["view"] },
  { key: "subscriber-list", label: "Subscriber List", actions: ["view"] },
  { key: "banners", label: "Banners", actions: ["view", "add", "update", "delete"] },
  { key: "team-members", label: "Team Members", actions: ["view", "add", "update", "delete"] },
  { key: "profile", label: "Profile", actions: ["view", "update"] },
];

const ALL_PERMISSION_KEYS = MODULES.flatMap((m) => m.actions.map((action) => `${m.key}.${action}`));
const ROLE_NAME_MAX_LENGTH = 75;
const ROLE_DESCRIPTION_MAX_LENGTH = 75;

function getRenderableActions(moduleDef: ModuleDefinition): Array<"view" | "add" | "update" | "delete"> {
  const hasNonView = moduleDef.actions.some((action) => action !== "view");
  if (!hasNonView) return moduleDef.actions;
  return moduleDef.actions.filter((action) => action !== "view");
}

function enforceModuleViewDependency(
  selectedSet: Set<string>,
  moduleDef: ModuleDefinition
): Set<string> {
  const next = new Set(selectedSet);
  if (!moduleDef.actions.includes("view")) return next;
  const nonViewKeys = moduleDef.actions
    .filter((action) => action !== "view")
    .map((action) => `${moduleDef.key}.${action}`);
  if (nonViewKeys.length === 0) return next;
  const hasAnyNonView = nonViewKeys.some((key) => next.has(key));
  const viewKey = `${moduleDef.key}.view`;
  if (hasAnyNonView) next.add(viewKey);
  else next.delete(viewKey);
  return next;
}

function enforceAllViewDependencies(selectedSet: Set<string>): Set<string> {
  let next = new Set(selectedSet);
  MODULES.forEach((moduleDef) => {
    next = enforceModuleViewDependency(next, moduleDef);
  });
  return next;
}

function splitPermissionKey(permission: string): { module: string; action: string } | null {
  const trimmed = permission.trim();
  if (!trimmed || trimmed.startsWith("dashboard")) return null;
  if (trimmed.includes(":")) {
    const idx = trimmed.lastIndexOf(":");
    return { module: trimmed.slice(0, idx), action: trimmed.slice(idx + 1) };
  }
  const dot = trimmed.lastIndexOf(".");
  if (dot < 0) return null;
  return { module: trimmed.slice(0, dot), action: trimmed.slice(dot + 1) };
}

function expandPermissionAliases(perms: string[]): string[] {
  const next = new Set<string>();
  perms.forEach((permission) => {
    if (permission.startsWith("dashboard")) {
      next.add(permissionKeyToApi(permission));
      return;
    }
    const parts = splitPermissionKey(permission);
    if (!parts) return;
    const { module, action } = parts;
    const dotKey = `${module}.${action}`;
    const colonKey = `${module}:${action}`;
    next.add(dotKey);
    next.add(colonKey);
    if (module === "inquiries") {
      next.add(`contacts.${action}`);
      next.add(`contact.${action}`);
      next.add(`inquiry.${action}`);
      next.add(`contacts:${action}`);
      next.add(`contact:${action}`);
      next.add(`inquiry:${action}`);
    }
    if (module === "contacts") {
      next.add(`inquiries.${action}`);
      next.add(`inquiry.${action}`);
      next.add(`contact.${action}`);
      next.add(`inquiries:${action}`);
      next.add(`inquiry:${action}`);
      next.add(`contact:${action}`);
    }
  });
  return Array.from(next);
}

function permissionsForApiPayload(perms: string[]): string[] {
  return expandDashboardPermissionsForSave(
    expandPermissionAliases(perms).map((permission) => permissionKeyToApi(permission))
  );
}

function sortDashboardCatalog(items: PermissionCatalogItem[]): PermissionCatalogItem[] {
  const order = new Map<string, number>(
    DASHBOARD_CATALOG_ORDER.map((key, index) => [key, index])
  );
  return [...items].sort(
    (a, b) => (order.get(a.key) ?? 99) - (order.get(b.key) ?? 99)
  );
}

function rolePermissionsToSelected(perms: string[]): Set<string> {
  const next = new Set<string>();
  const incoming = new Set(perms);
  perms.forEach((permission) => {
    permissionKeyVariants(permission).forEach((variant) => incoming.add(variant));
  });

  DASHBOARD_CATALOG_ORDER.forEach((key) => {
    if (permissionKeyInSet(incoming, key)) next.add(key);
  });

  ALL_PERMISSION_KEYS.forEach((key) => {
    if (permissionKeyInSet(incoming, key)) next.add(key);
  });

  return enforceAllViewDependencies(next);
}

function isDashboardCatalogKey(key: string): boolean {
  return (
    key === DASHBOARD_VIEW_ALL ||
    (DASHBOARD_SECTION_PERMISSIONS as readonly string[]).includes(key)
  );
}

const ALL_SELECTABLE_PERMISSION_KEYS = [
  ...ALL_PERMISSION_KEYS,
  ...DASHBOARD_CATALOG_ORDER,
] as const;

function toPermissionLabel(permission: string): string {
  if (permission.startsWith("dashboard")) {
    const item = FALLBACK_DASHBOARD_CATALOG.find((row) => permissionKeyInSet(new Set([row.key]), permission));
    return item?.label ?? permission.replace(/:/g, " · ");
  }
  const [module, action] = permission.split(".");
  return `${module.replace(/-/g, " ")}: ${action}`;
}

function isImplicitHiddenViewPermission(permission: string): boolean {
  const [module, action] = permission.split(".");
  if (!module || action !== "view") return false;
  const moduleDef = MODULES.find((m) => m.key === module);
  if (!moduleDef) return false;
  // Modules that have non-view actions hide "view" in UI and auto-include it in background.
  return moduleDef.actions.some((a) => a !== "view");
}

function Portal({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return ReactDOM.createPortal(children, document.body);
}

type CreateRoleDrawerProps = {
  open: boolean;
  onClose: () => void;
  onSaved: () => Promise<void> | void;
  mode?: "create" | "edit";
  role?: RbacRole | null;
  existingRoles?: RbacRole[];
};

function collapseConsecutiveSpaces(value: string): string {
  return value.replace(/\s{2,}/g, " ");
}

/** Letters (any script) and spaces only; strips digits and special characters. */
function sanitizeRoleNameInput(raw: string): string {
  let s = String(raw).replace(/\u00a0/g, " ");
  s = s.replace(/[^\p{L}\s]/gu, "");
  s = collapseConsecutiveSpaces(s);
  return s.replace(/^\s+/, "");
}

const ROLE_NAME_LETTERS_AND_SPACES_REGEX = /^[\p{L}]+(?: [\p{L}]+)*$/u;

export function CreateRoleDrawer({
  open,
  onClose,
  onSaved,
  mode = "create",
  role = null,
  existingRoles = [],
}: CreateRoleDrawerProps) {
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [search, setSearch] = React.useState("");
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [nameError, setNameError] = React.useState("");
  const [descriptionError, setDescriptionError] = React.useState("");
  const [permissionsError, setPermissionsError] = React.useState("");
  const [stickyError, setStickyError] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [catalogLoading, setCatalogLoading] = React.useState(false);
  const [dashboardCatalog, setDashboardCatalog] = React.useState<PermissionCatalogItem[]>(
    FALLBACK_DASHBOARD_CATALOG
  );
  const nameFieldRef = React.useRef<HTMLDivElement | null>(null);
  const descriptionFieldRef = React.useRef<HTMLDivElement | null>(null);
  const permissionsFieldRef = React.useRef<HTMLElement | null>(null);
  const nameInputRef = React.useRef<HTMLInputElement | null>(null);
  const descriptionInputRef = React.useRef<HTMLInputElement | null>(null);
  const nameErrorRef = React.useRef<HTMLParagraphElement | null>(null);
  const descriptionErrorRef = React.useRef<HTMLParagraphElement | null>(null);
  const permissionsErrorRef = React.useRef<HTMLParagraphElement | null>(null);
  const scrollBodyRef = React.useRef<HTMLDivElement | null>(null);

  const normalizeRoleName = React.useCallback((value: string): string => {
    return value.trim().replace(/\s{2,}/g, " ").toLowerCase();
  }, []);

  const knownSelectedCount = React.useMemo(() => {
    let count = 0;
    selected.forEach((permission) => {
      if (ALL_PERMISSION_KEYS.includes(permission) || isDashboardCatalogKey(permission)) {
        count += 1;
      }
    });
    return count;
  }, [selected]);

  const validateName = React.useCallback((value: string): string => {
    const trimmed = value.trim().replace(/\s{2,}/g, " ");
    if (!trimmed) return "Role name is required.";
    if (trimmed.length < 3) return "Role name must be at least 3 characters.";
    if (trimmed.length > ROLE_NAME_MAX_LENGTH) {
      return `Role name cannot exceed ${ROLE_NAME_MAX_LENGTH} characters.`;
    }
    if (!ROLE_NAME_LETTERS_AND_SPACES_REGEX.test(trimmed)) {
      return "Use only letters and spaces (single spaces between words). Numbers and special characters are not allowed.";
    }
    const normalizedCurrent = normalizeRoleName(trimmed);
    const hasDuplicate = existingRoles.some((existing) => {
      if (role?.id && existing.id === role.id) return false;
      return normalizeRoleName(existing.name) === normalizedCurrent;
    });
    if (hasDuplicate) return "Role name already exists.";
    return "";
  }, [existingRoles, normalizeRoleName, role?.id]);

  const validateDescription = React.useCallback((value: string): string => {
    if (value.trim().length > ROLE_DESCRIPTION_MAX_LENGTH) {
      return `Description cannot exceed ${ROLE_DESCRIPTION_MAX_LENGTH} characters.`;
    }
    return "";
  }, []);

  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  React.useLayoutEffect(() => {
    if (!open) return;
    scrollBodyRef.current?.scrollTo(0, 0);
  }, [open, mode, role?.id]);

  React.useEffect(() => {
    if (!open) return;
    const mainEl = document.getElementById("dashboard-main-scroll");
    const originalBody = document.body.style.overflow;
    const originalHtml = document.documentElement.style.overflow;
    const originalMain = mainEl?.style.overflow ?? "";
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    if (mainEl) mainEl.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalBody;
      document.documentElement.style.overflow = originalHtml;
      if (mainEl) mainEl.style.overflow = originalMain;
    };
  }, [open]);

  React.useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setCatalogLoading(true);
    (async () => {
      try {
        const catalog = await fetchPermissionsCatalog();
        if (cancelled) return;
        const items =
          catalog.dashboard.length > 0
            ? sortDashboardCatalog(catalog.dashboard)
            : FALLBACK_DASHBOARD_CATALOG;
        setDashboardCatalog(items);
      } catch {
        if (!cancelled) setDashboardCatalog(FALLBACK_DASHBOARD_CATALOG);
      } finally {
        if (!cancelled) setCatalogLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open]);

  React.useEffect(() => {
    if (!open) return;
    setName(sanitizeRoleNameInput(role?.name ?? ""));
    setDescription(role?.description ?? "");
    setSearch("");
    setSelected(rolePermissionsToSelected(role?.permissions ?? []));
    setNameError("");
    setDescriptionError("");
    setPermissionsError("");
    setStickyError("");
    setSaving(false);
  }, [open, role]);

  const filteredModules = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return MODULES;
    return MODULES.filter((m) => m.label.toLowerCase().includes(q) || m.key.includes(q));
  }, [search]);

  const showDashboardSection = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      "dashboard".includes(q) ||
      dashboardCatalog.some(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          item.key.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q)
      )
    );
  }, [dashboardCatalog, search]);

  const toggleDashboardPermission = (key: string) => {
    if (saving) return;
    setPermissionsError("");
    setSelected((prev) => {
      const next = new Set(prev);
      const isParent = key === DASHBOARD_VIEW_ALL;
      if (isParent) {
        if (permissionKeyInSet(next, key)) {
          next.delete(DASHBOARD_VIEW_ALL);
          DASHBOARD_SECTION_PERMISSIONS.forEach((child) => next.delete(child));
        } else {
          next.add(DASHBOARD_VIEW_ALL);
          DASHBOARD_SECTION_PERMISSIONS.forEach((child) => next.add(child));
        }
        return next;
      }
      if (permissionKeyInSet(next, key)) next.delete(key);
      else next.add(key);
      const allChildrenSelected = DASHBOARD_SECTION_PERMISSIONS.every((child) =>
        permissionKeyInSet(next, child)
      );
      if (allChildrenSelected) next.add(DASHBOARD_VIEW_ALL);
      else next.delete(DASHBOARD_VIEW_ALL);
      return next;
    });
  };

  const visibleSelectedPermissions = React.useMemo(() => {
    return Array.from(selected).filter((permission) => !isImplicitHiddenViewPermission(permission));
  }, [selected]);
  const selectedCount = visibleSelectedPermissions.length;
  const isAllSelected =
    ALL_SELECTABLE_PERMISSION_KEYS.length > 0 &&
    ALL_SELECTABLE_PERMISSION_KEYS.every((key) => permissionKeyInSet(selected, key));

  const togglePermission = (moduleKey: string, action: "view" | "add" | "update" | "delete") => {
    if (saving) return;
    const permission = `${moduleKey}.${action}`;
    setPermissionsError("");
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(permission)) next.delete(permission);
      else next.add(permission);
      const moduleDef = MODULES.find((m) => m.key === moduleKey);
      return moduleDef ? enforceModuleViewDependency(next, moduleDef) : next;
    });
  };

  const toggleRow = (moduleKey: string) => {
    if (saving) return;
    setPermissionsError("");
    const moduleDef = MODULES.find((m) => m.key === moduleKey);
    if (!moduleDef) return;
    const rowKeys = getRenderableActions(moduleDef).map((action) => `${moduleDef.key}.${action}`);
    setSelected((prev) => {
      const next = new Set(prev);
      const hasAll = rowKeys.every((k) => next.has(k));
      rowKeys.forEach((k) => {
        if (hasAll) next.delete(k);
        else next.add(k);
      });
      return enforceModuleViewDependency(next, moduleDef);
    });
  };

  const toggleAll = () => {
    if (saving) return;
    setPermissionsError("");
    setSelected((prev) => {
      if (isAllSelected) return new Set();
      return enforceAllViewDependencies(new Set(ALL_SELECTABLE_PERMISSION_KEYS));
    });
  };

  const validate = () => {
    let ok = true;
    const nextName = name.trim();
    const nameValidationError = validateName(name);
    setNameError(nameValidationError);
    let firstInvalidField: "name" | "description" | "permissions" | null = null;
    if (nameValidationError) {
      ok = false;
      firstInvalidField = "name";
    }

    const descriptionValidationError = validateDescription(description);
    const nextDescription = description.trim();
    const normalizedInputName = nextName.toLowerCase();
    const duplicateName = existingRoles.some((item) => {
      if (mode === "edit" && role?.id && item.id === role.id) return false;
      return item.name.trim().toLowerCase() === normalizedInputName;
    });

    if (descriptionValidationError) {
      setStickyError(descriptionValidationError);
      if (!firstInvalidField) firstInvalidField = "description";
      ok = false;
    } else if (/\s{2,}/.test(name)) {
      setNameError("Role name cannot contain consecutive spaces.");
      if (!firstInvalidField) firstInvalidField = "name";
      ok = false;
    } else if (duplicateName) {
      setNameError("Role name already exists.");
      if (!firstInvalidField) firstInvalidField = "name";
      ok = false;
    }

    if (/\s{2,}/.test(description)) {
      setDescriptionError("Description cannot contain consecutive spaces.");
      if (!firstInvalidField) firstInvalidField = "description";
      ok = false;
    } else if (nextDescription.length > ROLE_DESCRIPTION_MAX_LENGTH) {
      setDescriptionError(`Only max ${ROLE_DESCRIPTION_MAX_LENGTH} characters are allowed.`);
      if (!firstInvalidField) firstInvalidField = "description";
      ok = false;
    } else {
      setDescriptionError("");
    }

    if (selected.size === 0) {
      setPermissionsError("Select at least one permission.");
      if (!firstInvalidField) firstInvalidField = "permissions";
      ok = false;
    } else {
      setPermissionsError("");
    }

    if (!ok) {
      requestAnimationFrame(() => {
        if (firstInvalidField === "name") {
          (nameErrorRef.current ?? nameFieldRef.current)?.scrollIntoView({
            behavior: "smooth",
            block: "center",
          });
          nameInputRef.current?.focus({ preventScroll: true });
        } else if (firstInvalidField === "description") {
          (descriptionErrorRef.current ?? descriptionFieldRef.current)?.scrollIntoView({
            behavior: "smooth",
            block: "center",
          });
          descriptionInputRef.current?.focus({ preventScroll: true });
        } else if (firstInvalidField === "permissions") {
          (permissionsErrorRef.current ?? permissionsFieldRef.current)?.scrollIntoView({
            behavior: "smooth",
            block: "center",
          });
        }
      });
    }
    return ok;
  };

  const handleSubmit = async () => {
    if (saving) return;
    setStickyError("");
    if (!validate()) return;

    const basePayload: UpdateRbacRolePayload = {
      name: name.trim(),
      description: description.trim(),
      permissions: permissionsForApiPayload(Array.from(selected)),
    };

    setSaving(true);
    try {
      if (mode === "edit" && role?.id) {
        await updateRbacRole(role.id, basePayload);
      } else {
        const createdRole = await createRbacRole({
          name: basePayload.name ?? "",
          description: basePayload.description,
          permissions: basePayload.permissions ?? [],
        });
        // Ensure newly created roles are active by default.
        if (createdRole?.id) {
          await updateRbacRoleStatus(createdRole.id, "active");
        }
      }
      await onSaved();
      onClose();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const duplicate = parseDuplicateRoleNameError(err.response?.data);
        if (duplicate) {
          setNameError(duplicate);
        } else {
          setStickyError(parseAnyApiMessage(err.response?.data));
        }
      } else {
        setStickyError(
          mode === "edit"
            ? "Unable to update role right now. Please try again."
            : "Unable to create role right now. Please try again."
        );
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Portal>
      <div
        className={`fixed inset-0 z-[70] ${open ? "pointer-events-auto" : "pointer-events-none"}`}
        aria-hidden={!open}
      >
        <div
          className={`absolute inset-0 bg-black/50 transition-opacity duration-200 ${open ? "opacity-100" : "opacity-0"}`}
          onClick={() => {
            if (!saving) onClose();
          }}
        />
        <aside
          className={`absolute right-0 top-0 flex h-full w-full flex-col border-l border-gray-200 bg-white shadow-xl transition-transform duration-300 dark:border-gray-800 dark:bg-gray-900 sm:w-[760px] ${
            open ? "translate-x-0" : "translate-x-full"
          }`}
          role="dialog"
          aria-modal="true"
          aria-label={mode === "edit" ? "Edit Role" : "Create Role"}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 dark:border-gray-800">
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                {mode === "edit" ? "Edit Role" : "Create Role"}
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Define access by selecting menu-wise permissions.
              </p>
            </div>
            <Button
              variant="icon"
              onClick={onClose}
              disabled={saving}
              aria-label={mode === "edit" ? "Close edit role drawer" : "Close create role drawer"}
            >
              <FiX size={18} />
            </Button>
          </div>

          {stickyError ? (
            <div className="mx-5 mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/70 dark:bg-red-950/40 dark:text-red-300">
              {stickyError}
            </div>
          ) : null}

          <div ref={scrollBodyRef} className="flex-1 space-y-5 overflow-y-auto p-5">
            <section className="grid gap-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-950/30 md:grid-cols-2">
              <div ref={nameFieldRef} className="space-y-1 md:col-span-1">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Role Name <span className="text-red-600">*</span>
                </label>
                <input
                  ref={nameInputRef}
                  value={name}
                  disabled={saving}
                  onChange={(e) => {
                    const raw = e.target.value;
                    const sanitized = sanitizeRoleNameInput(raw).slice(0, ROLE_NAME_MAX_LENGTH);
                    setName(sanitized);
                    if (raw !== sanitized) {
                      setNameError("Only letters and spaces are allowed.");
                    } else if (sanitized.length >= ROLE_NAME_MAX_LENGTH) {
                      setNameError(`Only max ${ROLE_NAME_MAX_LENGTH} characters are allowed.`);
                    } else {
                      const t = sanitized.trim();
                      if (t && !ROLE_NAME_LETTERS_AND_SPACES_REGEX.test(t)) {
                        setNameError("Use letters with single spaces between words only.");
                      } else if (nameError) {
                        setNameError("");
                      }
                    }
                  }}
                  placeholder="Enter Role Name"
                  maxLength={ROLE_NAME_MAX_LENGTH}
                  aria-invalid={!!nameError}
                  className={`h-10 w-full rounded-lg border bg-white px-3 text-sm outline-none transition focus:ring-2 dark:bg-gray-900 ${
                    nameError
                      ? "border-red-500 focus:border-red-500 focus:ring-red-200 dark:focus:ring-red-900/40"
                      : "border-gray-300 focus:border-[#28a745] focus:ring-[#28a745]/20 dark:border-gray-700"
                  }`}
                />
                {nameError ? (
                  <p ref={nameErrorRef} className="text-sm text-red-600 dark:text-red-400">
                    {nameError}
                  </p>
                ) : null}
              </div>

              <div ref={descriptionFieldRef} className="space-y-1 md:col-span-1">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Description</label>
                <input
                  ref={descriptionInputRef}
                  value={description}
                  disabled={saving}
                  onChange={(e) => {
                    const nextDescription = collapseConsecutiveSpaces(e.target.value).slice(
                      0,
                      ROLE_DESCRIPTION_MAX_LENGTH
                    );
                    setDescription(nextDescription);
                    if (nextDescription.length >= ROLE_DESCRIPTION_MAX_LENGTH) {
                      setDescriptionError(
                        `Only max ${ROLE_DESCRIPTION_MAX_LENGTH} characters are allowed.`
                      );
                    } else if (descriptionError) {
                      setDescriptionError("");
                    }
                  }}
                  maxLength={ROLE_DESCRIPTION_MAX_LENGTH}
                  placeholder="Enter Description"
                  aria-invalid={!!descriptionError}
                  className={`h-10 w-full rounded-lg border bg-white px-3 text-sm outline-none transition focus:ring-2 dark:bg-gray-900 ${
                    descriptionError
                      ? "border-red-500 focus:border-red-500 focus:ring-red-200 dark:focus:ring-red-900/40"
                      : "border-gray-300 focus:border-[#28a745] focus:ring-[#28a745]/20 dark:border-gray-700"
                  }`}
                />
                {descriptionError ? (
                  <p ref={descriptionErrorRef} className="text-sm text-red-600 dark:text-red-400">
                    {descriptionError}
                  </p>
                ) : null}
              </div>
            </section>

            <section
              ref={permissionsFieldRef}
              className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-950/30"
            >
              <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                    Permission Matrix <span className="text-red-600">*</span>
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {selectedCount} permission{selectedCount === 1 ? "" : "s"} selected
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    value={search}
                    disabled={saving}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search module..."
                    className="h-9 rounded-lg border border-gray-300 bg-white px-3 text-sm outline-none focus:border-[#28a745] focus:ring-2 focus:ring-[#28a745]/20 dark:border-gray-700 dark:bg-gray-900"
                  />
                  <Button variant="outline" onClick={toggleAll} disabled={saving}>
                    {isAllSelected ? "Unselect All" : "Select All"}
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                {showDashboardSection ? (
                  <div className="rounded-lg border border-gray-200 p-3 dark:border-gray-700">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                        Dashboard
                      </p>
                      {catalogLoading ? (
                        <span className="text-xs text-gray-500 dark:text-gray-400">Loading…</span>
                      ) : null}
                    </div>
                    <div className="flex flex-col gap-2">
                      {dashboardCatalog.map((item) => {
                        const checked = permissionKeyInSet(selected, item.key);
                        const isParent = item.key === DASHBOARD_VIEW_ALL;
                        return (
                          <label
                            key={item.key}
                            className={`flex cursor-pointer items-start gap-2 rounded-lg border px-3 py-2 text-sm transition ${
                              checked
                                ? "border-[#28a745] bg-[#28a745]/10 text-[#1d6b35] dark:text-emerald-300"
                                : "border-gray-200 text-gray-700 hover:border-gray-300 dark:border-gray-600 dark:text-gray-300"
                            } ${!isParent ? "ml-4" : ""}`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={saving || catalogLoading}
                              onChange={() => toggleDashboardPermission(item.key)}
                              className="mt-0.5 h-3.5 w-3.5 rounded border-gray-300 text-[#28a745] focus:ring-[#28a745]"
                            />
                            <span>
                              <span className="font-medium">{item.label}</span>
                              {item.description ? (
                                <span className="mt-0.5 block text-xs font-normal opacity-80">
                                  {item.description}
                                </span>
                              ) : null}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ) : null}

                {filteredModules.length === 0 && !showDashboardSection ? (
                  <div className="rounded-lg border border-dashed border-gray-300 p-4 text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
                    No module found.
                  </div>
                ) : (
                  filteredModules.map((moduleDef) => {
                    const renderableActions = getRenderableActions(moduleDef);
                    const rowKeys = renderableActions.map((action) => `${moduleDef.key}.${action}`);
                    const selectedInRow = rowKeys.filter((k) => selected.has(k)).length;
                    return (
                      <div
                        key={moduleDef.key}
                        className="rounded-lg border border-gray-200 p-3 dark:border-gray-700"
                      >
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                            {moduleDef.label}
                          </p>
                          <Button
                            variant="outline"
                            className="h-8 px-2 py-1 text-xs"
                            disabled={saving}
                            onClick={() => toggleRow(moduleDef.key)}
                          >
                            {selectedInRow === rowKeys.length ? "Unselect Row" : "Select Row"}
                          </Button>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {renderableActions.map((action) => {
                            const permission = `${moduleDef.key}.${action}`;
                            const checked = selected.has(permission);
                            return (
                              <label
                                key={permission}
                                className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                                  checked
                                    ? "border-[#28a745] bg-[#28a745]/10 text-[#1d6b35] dark:text-emerald-300"
                                    : "border-gray-300 text-gray-600 hover:border-gray-400 dark:border-gray-600 dark:text-gray-300"
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  disabled={saving}
                                  onChange={() => togglePermission(moduleDef.key, action)}
                                  className="h-3.5 w-3.5 rounded border-gray-300 text-[#28a745] focus:ring-[#28a745]"
                                />
                                <span className="capitalize">{action}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
              {permissionsError ? (
                <p ref={permissionsErrorRef} className="mt-2 text-sm text-red-600 dark:text-red-400">
                  {permissionsError}
                </p>
              ) : null}

              {selectedCount > 0 ? (
                <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-900/60">
                  <p className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
                    Selected Permissions
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {Array.from(selected)
                      .filter((permission) => !isImplicitHiddenViewPermission(permission))
                      .slice(0, 14)
                      .map((permission) => (
                        <span
                          key={permission}
                          className="rounded-full bg-white px-2.5 py-1 text-xs text-gray-700 ring-1 ring-gray-200 dark:bg-gray-800 dark:text-gray-200 dark:ring-gray-700"
                        >
                          {toPermissionLabel(permission)}
                        </span>
                      ))}
                    {visibleSelectedPermissions.length > 14 ? (
                      <span className="rounded-full bg-white px-2.5 py-1 text-xs text-gray-500 ring-1 ring-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:ring-gray-700">
                        +{visibleSelectedPermissions.length - 14} more
                      </span>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </section>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-gray-100 px-5 py-4 dark:border-gray-800">
            <Button variant="outline" disabled={saving} onClick={onClose}>
              Cancel
            </Button>
            <Button
              variant="primary"
              disabled={saving}
              onClick={handleSubmit}
            >
              {saving ? "Saving..." : "Save"}
            </Button>
          </div>
        </aside>
      </div>
    </Portal>
  );
}

export const TEAM_ROLE_MODULES = MODULES;
