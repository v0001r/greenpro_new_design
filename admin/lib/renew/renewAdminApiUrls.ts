import { getPublicApiBaseUrl } from "@/lib/api";
import {
  assertRenewApiPath,
  resolveRenewApiUrl,
  resolveRenewApiUrlWithQuery,
} from "@/lib/renew/resolveRenewApiUrl";

export { assertRenewApiPath } from "@/lib/renew/resolveRenewApiUrl";

/** API origin only — never a Next page path (`/dashboard/...`). */
export function getRenewApiBaseUrl(): string {
  return getPublicApiBaseUrl().replace(/\/api$/i, "").replace(/\/+$/, "");
}

export function renewAdminQuickViewPath(urnNo: string): string {
  return `/renew/admin/quick-view/${encodeURIComponent(urnNo.trim())}`;
}

/** Absolute or same-origin proxy URL for axios/fetch (never `/dashboard/products/renew/...`). */
export function renewAdminQuickViewUrl(urnNo: string, renewalCycleId?: string | null): string {
  const path = renewAdminQuickViewPath(urnNo);
  assertRenewApiPath(path);
  return resolveRenewApiUrlWithQuery(path, {
    renewalCycleId: renewalCycleId?.trim() || undefined,
  });
}

export function renewAdminDetailsPath(urnNo: string): string {
  return `/renew/admin/details/${encodeURIComponent(urnNo.trim())}`;
}

export function renewAdminDetailsUrl(urnNo: string, renewalCycleId?: string | null): string {
  const path = renewAdminDetailsPath(urnNo);
  assertRenewApiPath(path);
  return resolveRenewApiUrlWithQuery(path, {
    renewalCycleId: renewalCycleId?.trim() || undefined,
  });
}
