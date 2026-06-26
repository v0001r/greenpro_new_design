import { requireRenewalCycleId } from "@/lib/renew/renewCycleContext";
import { RENEW_URN_STATUS } from "@/lib/renew/urnStatus";
import { resolveRenewApiUrl } from "@/lib/renew/resolveRenewApiUrl";
import { RENEW_MUTATION_TIMEOUT_MS } from "@/lib/renew/renewMutationTimeout";
import { api } from "@/lib/api";

export type PatchRenewUrnStatusPayload = {
  urnNo: string;
  renewalCycleId?: string | null;
  updateStatusTo: number;
};

function assertRenewStatusResponse(response: unknown): void {
  if (!response || typeof response !== "object") return;
  const root = response as Record<string, unknown>;
  if (root.success === false) {
    throw new Error(String(root.message ?? "Failed to update renewal URN status"));
  }
}

/**
 * Renewal statuses (11–17) must use `PATCH /renew/urn-status`, not cert
 * `PATCH /api/admin/products/urn-status` (0–11 only).
 */
export async function patchRenewUrnStatus(payload: PatchRenewUrnStatusPayload): Promise<unknown> {
  const body: Record<string, unknown> = {
    urnNo: payload.urnNo.trim(),
    updateStatusType: "urn_status",
    updateStatusTo: payload.updateStatusTo,
  };
  body.renewalCycleId = requireRenewalCycleId(
    payload.renewalCycleId,
    "updating renewal status"
  );

  const response = await api.patch(resolveRenewApiUrl("/renew/urn-status"), body, {
    timeout: RENEW_MUTATION_TIMEOUT_MS,
  });
  assertRenewStatusResponse(response);
  return response;
}

/** Admin Quick View: 15 → 16 (resend to vendor). */
export async function resendRenewToVendor(payload: {
  urnNo: string;
  renewalCycleId?: string | null;
}): Promise<unknown> {
  return patchRenewUrnStatus({
    urnNo: payload.urnNo,
    renewalCycleId: payload.renewalCycleId,
    updateStatusTo: RENEW_URN_STATUS.VENDOR_RESPONSE_PENDING,
  });
}

/**
 * Admin Quick View: 15 → request `17` → server persists `11` + renewal complete in one transaction.
 * See admin/docs/BACKEND-RENEW-COMPLETE-ON-FINAL-REVIEW.md.
 */
export async function submitRenewForFinalReview(payload: {
  urnNo: string;
  renewalCycleId?: string | null;
}): Promise<unknown> {
  return patchRenewUrnStatus({
    urnNo: payload.urnNo,
    renewalCycleId: payload.renewalCycleId,
    updateStatusTo: RENEW_URN_STATUS.FINAL_VERIFICATION_PENDING,
  });
}

/** Payment approve: → 14 */
export async function approveRenewPaymentUrnStatus(payload: {
  urnNo: string;
  renewalCycleId?: string | null;
}): Promise<unknown> {
  return patchRenewUrnStatus({
    urnNo: payload.urnNo,
    renewalCycleId: payload.renewalCycleId,
    updateStatusTo: RENEW_URN_STATUS.PAYMENT_APPROVED,
  });
}
