import axios from "axios";

/** Payment approve/reject and urn-status updates may trigger backend audits and section bootstrap. */
export const RENEW_MUTATION_TIMEOUT_MS = 120_000;

export function isAxiosTimeoutError(err: unknown): boolean {
  if (!axios.isAxiosError(err)) return false;
  const lower = String(err.message ?? "").toLowerCase();
  return err.code === "ECONNABORTED" && lower.includes("timeout");
}
