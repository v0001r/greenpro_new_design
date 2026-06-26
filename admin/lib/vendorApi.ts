import { api } from "@/lib/api";

/**
 * POST /admin/vendor/:id/status
 * Sends target active state (`is_active`). Backend may reject PATCH on this path; POST is common for Nest/Express.
 * If your API still 404s, check Swagger for the exact path and body (e.g. `isActive`, or `id` in body only).
 */
export async function updateVendorStatus(id: string, isActive: boolean): Promise<void> {
  const trimmed = String(id ?? "").trim();
  if (!trimmed) throw new Error("Missing vendor id");
  // Team members status endpoint (requested):
  // PATCH /admin/team-member/{id}/status
  await api.patch(`/admin/team-member/${encodeURIComponent(trimmed)}/status`, {
    status: isActive,
    isActive,
    is_active: isActive,
    teamMemberStatus: isActive ? 1 : 0,
  });
}
