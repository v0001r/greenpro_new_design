"use client";

import { useEffect, useMemo, useState } from "react";
import { fetchStaffRoles } from "@/lib/rbac";

type Action = "view" | "add" | "update" | "delete";

/**
 * Returns action-level RBAC checks for one module.
 * Non-staff users are treated as unrestricted.
 */
export function useModuleActions(moduleKey: string) {
  const [authScope, setAuthScope] = useState<"unknown" | "staff" | "other">("unknown");
  const [allowedActions, setAllowedActions] = useState<Set<string> | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const rawUser = typeof window !== "undefined" ? localStorage.getItem("user") : null;
        const parsedUser = rawUser ? (JSON.parse(rawUser) as Record<string, unknown>) : null;
        const userType = String(parsedUser?.type ?? parsedUser?.role ?? "").toLowerCase().trim();
        const staffLike = userType.includes("staff");
        if (!staffLike) {
          if (!cancelled) {
            setAuthScope("other");
            setAllowedActions(null);
          }
          return;
        }
        const vendorUserId = String(
          parsedUser?.vendorUserId ??
            parsedUser?.userId ??
            parsedUser?._id ??
            parsedUser?.id ??
            parsedUser?.staffId ??
            ""
        ).trim();
        const mappings = await fetchStaffRoles(vendorUserId || undefined);
        if (cancelled) return;
        const actions = new Set<string>();
        mappings
          .filter((m) => !vendorUserId || m.vendorUserId === vendorUserId)
          .forEach((m) => {
            (m.permissions ?? []).forEach((p) => {
              const permission = String(p).trim();
              if (!permission.startsWith(`${moduleKey}.`)) return;
              const action = permission.split(".")[1];
              if (action) actions.add(action);
            });
          });
        setAuthScope("staff");
        setAllowedActions(actions);
      } catch {
        if (!cancelled) {
          setAuthScope("other");
          setAllowedActions(null);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [moduleKey]);

  const can = useMemo(
    () => (action: Action) => {
      if (authScope !== "staff") return true;
      return allowedActions?.has(action) ?? false;
    },
    [authScope, allowedActions]
  );

  return { can, authScope };
}

