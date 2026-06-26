import { resolveClientApiUrl } from "@/lib/api";

export function formatRenewDetailsRequestError(err: unknown, urnNo: string): string {
  const fallback = resolveClientApiUrl(`/renew/admin/details/${encodeURIComponent(urnNo)}`);
  const rec = err as {
    message?: string;
    code?: string;
    config?: { url?: string };
    response?: { status?: number; statusText?: string };
  };
  const url = rec.config?.url ?? fallback;
  const status = rec.response?.status;

  if (status) {
    return `Renew details failed (${status} ${rec.response?.statusText ?? ""}). Request: ${url}`.trim();
  }
  if (rec.code === "ERR_NETWORK" || !rec.response) {
    return `Renew details unreachable (${rec.message ?? "network"}). Request: ${url}. Admin UI must proxy to Nest (e.g. http://localhost:3004/admin/renew/... → port 3000), not call port 3000 directly from the browser unless CORS allows :3004.`;
  }
  return rec.message ?? `Renew details failed. Request: ${url}`;
}
