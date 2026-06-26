import { resolveClientApiUrl } from "@/lib/api";

/**
 * Admin renew process comments — use `/renew/admin/*` (admin JWT, no vendor URN ownership).
 * Do not use `/process-comments` (cert status gate) or `/renew/process-comments` (vendor owns URN).
 */
export const RENEW_ADMIN_PROCESS_COMMENTS_POST_PATH =
  (typeof process !== "undefined" &&
    process.env.NEXT_PUBLIC_RENEW_ADMIN_PROCESS_COMMENTS_POST_PATH?.trim()) ||
  "/renew/admin/process-comments";

export function renewAdminProcessCommentsGetByUrnPath(urnNo: string): string {
  const template =
    (typeof process !== "undefined" &&
      process.env.NEXT_PUBLIC_RENEW_ADMIN_PROCESS_COMMENTS_GET_BY_URN_PATH?.trim()) ||
    "/renew/admin/process-comments/{urn}";
  return resolveClientApiUrl(
    template.replace(/\{urn(_no)?\}/gi, encodeURIComponent(urnNo.trim()))
  );
}

export function renewAdminProcessCommentsPostUrl(): string {
  return resolveClientApiUrl(RENEW_ADMIN_PROCESS_COMMENTS_POST_PATH);
}
