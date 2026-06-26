import { resolveRenewApiUrl } from '@/lib/renew/resolveRenewApiUrl';
import { formatAxiosRequestUrl } from '@/utils/api';

export function formatRenewDetailsRequestError(err: unknown, urnNo: string): string {
  const fallback = resolveRenewApiUrl(`/renew/details/${encodeURIComponent(urnNo)}`);
  const rec = err as {
    message?: string;
    code?: string;
    config?: { url?: string; baseURL?: string };
    response?: { status?: number; statusText?: string };
  };
  const url = formatAxiosRequestUrl(rec.config) || fallback;
  const status = rec.response?.status;

  if (status) {
    return `Renew details failed (${status} ${rec.response?.statusText ?? ''}). Request: ${url}`.trim();
  }
  if (rec.code === 'ERR_NETWORK' || !rec.response) {
    return `Renew details unreachable (${rec.message ?? 'network'}). Expected API host, e.g. ${url} — not the Next UI port.`;
  }
  return rec.message ?? `Renew details failed. Request: ${url}`;
}
