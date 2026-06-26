import { api, resolveClientApiUrl } from "@/lib/api";
import { requireRenewalCycleId } from "@/lib/renew/renewCycleContext";
import { paymentsPatchByUrnPath } from "@/lib/renew/payments";
import { RENEW_MUTATION_TIMEOUT_MS } from "@/lib/renew/renewMutationTimeout";

export type PatchRenewPaymentPayload = {
  urnNo: string;
  renewalCycleId: string | null | undefined;
  paymentStatus: 2 | 3;
  paymentId?: string | null;
  paymentRejectionRemarks?: string;
};

/** PATCH /payments/{urn} scoped to the active renewal cycle (body + query). */
export async function patchRenewPaymentByUrn(payload: PatchRenewPaymentPayload): Promise<unknown> {
  const cycle = requireRenewalCycleId(payload.renewalCycleId, "updating renewal payment");
  const body: Record<string, unknown> = {
    paymentType: "renew",
    paymentStatus: payload.paymentStatus,
    renewalCycleId: cycle,
    renewal_cycle_id: cycle,
  };
  const paymentId = payload.paymentId?.trim();
  if (paymentId) {
    body.paymentId = paymentId;
    body.payment_id = paymentId;
  }
  if (payload.paymentRejectionRemarks?.trim()) {
    body.paymentRejectionRemarks = payload.paymentRejectionRemarks.trim();
  }

  const { data } = await api.patch(resolveClientApiUrl(paymentsPatchByUrnPath(payload.urnNo)), body, {
    params: { renewalCycleId: cycle, renewal_cycle_id: cycle },
    timeout: RENEW_MUTATION_TIMEOUT_MS,
  });
  return data;
}
