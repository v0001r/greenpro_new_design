/**
 * Global admin UI lock: while an action is in progress, the rest of the panel
 * stays non-interactive until API work (or a short sync action) completes.
 */

import { FILTERS_FLOATING_LAYER_ATTR } from "@/lib/filtersFloatingLayer";

declare module "axios" {
  export interface AxiosRequestConfig {
    skipAdminActionLock?: boolean;
    adminActionLock?: boolean;
    _adminActionLockHeld?: boolean;
  }
}

type Listener = () => void;

let apiLockCount = 0;
let clickLockActive = false;
const listeners = new Set<Listener>();

export function isAdminActionLocked(): boolean {
  return apiLockCount > 0 || clickLockActive;
}

export function getAdminApiLockCount(): number {
  return apiLockCount;
}

export function subscribeAdminActionLock(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notify(): void {
  listeners.forEach((listener) => listener());
}

export function beginAdminApiActionLock(): void {
  apiLockCount += 1;
  notify();
}

export function endAdminApiActionLock(): void {
  apiLockCount = Math.max(0, apiLockCount - 1);
  notify();
}

let clickReleaseTimer: ReturnType<typeof setTimeout> | null = null;
let clickReleaseRaf = 0;

export function beginAdminClickActionLock(): void {
  clickLockActive = true;
  notify();
}

export function endAdminClickActionLock(): void {
  clickLockActive = false;
  notify();
}

/** After an action control is activated, hold the lock until in-flight API work settles. */
export function scheduleAdminClickActionLockRelease(): void {
  beginAdminClickActionLock();
  if (clickReleaseTimer) clearTimeout(clickReleaseTimer);
  if (clickReleaseRaf) cancelAnimationFrame(clickReleaseRaf);

  const started = Date.now();
  const minHoldMs = 180;

  const tryRelease = () => {
    if (apiLockCount > 0) {
      clickReleaseRaf = requestAnimationFrame(tryRelease);
      return;
    }
    const elapsed = Date.now() - started;
    const wait = Math.max(0, minHoldMs - elapsed);
    clickReleaseTimer = setTimeout(() => {
      clickReleaseTimer = null;
      endAdminClickActionLock();
    }, wait);
  };

  clickReleaseTimer = setTimeout(() => {
    clickReleaseTimer = null;
    tryRelease();
  }, 0);
}

export async function runAdminAction<T>(fn: () => T | Promise<T>): Promise<T> {
  beginAdminClickActionLock();
  try {
    const result = await fn();
    return result;
  } finally {
    scheduleAdminClickActionLockRelease();
  }
}

function normalizeAxiosPath(url?: string): string {
  const raw = String(url ?? "").split("?")[0].toLowerCase();
  if (!raw) return "";
  try {
    if (raw.startsWith("http://") || raw.startsWith("https://")) {
      return new URL(raw).pathname.toLowerCase();
    }
  } catch {
    /* ignore */
  }
  return raw.startsWith("/") ? raw : `/${raw}`;
}

export type AdminActionLockRequestMeta = {
  method?: string;
  url?: string;
  skipAdminActionLock?: boolean;
  adminActionLock?: boolean;
};

/** Decide whether an axios call should keep the global admin UI locked. */
export function shouldAdminApiRequestLock(config: AdminActionLockRequestMeta): boolean {
  if (config.skipAdminActionLock) return false;
  if (config.adminActionLock === true) return true;
  if (config.adminActionLock === false) return false;

  const method = String(config.method ?? "get").toLowerCase();
  if (method === "get" || method === "head" || method === "options") return false;

  const path = normalizeAxiosPath(config.url);
  if (!path) return false;

  if (path.includes("/auth/refresh")) return false;
  if (path.includes("/admin/products/list/filter-options")) return false;
  if (/\/admin\/products\/list\/?$/.test(path)) return false;
  if (/\/admin\/products\/export\/?$/.test(path)) return false;

  return true;
}

export function isAdminFilePickerInteraction(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  if (target.closest("[data-admin-lock-exempt]")) return true;
  if (target instanceof HTMLInputElement && target.type === "file") return true;
  if (target.closest('input[type="file"]')) return true;
  const label = target.closest("label[for]");
  if (label instanceof HTMLLabelElement) {
    const id = label.htmlFor;
    if (id) {
      const linked = label.ownerDocument.getElementById(id);
      if (linked instanceof HTMLInputElement && linked.type === "file") return true;
    }
  }
  return false;
}

export function isAdminActionClickTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  if (target.closest("[data-admin-lock-exempt]")) return false;
  if (target.closest(`[${FILTERS_FLOATING_LAYER_ATTR}]`)) return false;

  const el = target.closest(
    'button, input[type="submit"], input[type="image"], a[href]:not([href=""]):not([href="#"]), [role="button"]'
  );
  if (!el) return false;
  if (el instanceof HTMLButtonElement && el.disabled) return false;
  if (el instanceof HTMLInputElement && el.disabled) return false;
  if (el instanceof HTMLAnchorElement && el.getAttribute("aria-disabled") === "true") return false;

  return true;
}
