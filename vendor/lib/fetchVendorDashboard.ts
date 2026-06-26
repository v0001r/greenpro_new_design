import api from "@/utils/api";
import type { DashboardData } from "@/services/vendor.service";
import { unwrapVendorDashboardPayload } from "@/lib/unwrapVendorDashboard";

type DashboardApiBody = {
  success?: boolean;
  message?: string;
  data?: unknown;
};

/** GET /vendor/dashboard — vendor panel only; checks success wrapper when present. */
export async function fetchVendorDashboard(urn?: string): Promise<DashboardData> {
  const trimmed = urn?.trim();
  const params = trimmed ? { urn: trimmed } : undefined;
  const res = (await api.get("/api/vendor/dashboard", { params })) as DashboardApiBody & unknown;

  if (res && typeof res === "object" && res.success === false) {
    throw new Error(res.message || "Failed to load dashboard");
  }

  const raw = res && typeof res === "object" && "data" in res ? res.data : res;
  const payload = unwrapVendorDashboardPayload(raw);
  if (!payload) {
    throw new Error("Empty dashboard response");
  }
  return payload;
}
