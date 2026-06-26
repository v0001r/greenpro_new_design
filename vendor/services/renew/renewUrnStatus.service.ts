import { requireRenewalCycleId } from '@/lib/renew/renewCycleContext';
import { RENEW_URN_STATUS } from '@/lib/renew/urnStatus';
import { resolveRenewApiUrl } from '@/lib/renew/resolveRenewApiUrl';
import api from '@/utils/api';

export type PatchRenewUrnStatusPayload = {
  urnNo: string;
  renewalCycleId?: string | null;
  updateStatusTo: number;
};

function assertRenewStatusResponse(response: unknown): void {
  if (!response || typeof response !== 'object') return;
  const root = response as Record<string, unknown>;
  if (root.success === false) {
    throw new Error(String(root.message ?? 'Failed to update renewal URN status'));
  }
}

/**
 * Renewal URN statuses (12–17, 11) must use `/renew/urn-status`, not `PATCH /products/urn-status`
 * (certification only allows 0–11).
 */
export async function patchRenewUrnStatus(payload: PatchRenewUrnStatusPayload): Promise<unknown> {
  const body: Record<string, unknown> = {
    urnNo: payload.urnNo.trim(),
    updateStatusType: 'urn_status',
    updateStatusTo: payload.updateStatusTo,
  };
  body.renewalCycleId = requireRenewalCycleId(
    payload.renewalCycleId,
    'updating renewal status'
  );

  const response = await api.patch(resolveRenewApiUrl('/renew/urn-status'), body);
  assertRenewStatusResponse(response);
  return response;
}

/** Vendor Quick View → Submit for review: 14 or 16 → 15 (Check Process Forms). */
export async function submitRenewProcessForReview(payload: {
  urnNo: string;
  renewalCycleId?: string | null;
}): Promise<unknown> {
  return patchRenewUrnStatus({
    urnNo: payload.urnNo,
    renewalCycleId: payload.renewalCycleId,
    updateStatusTo: RENEW_URN_STATUS.CHECK_PROCESS_FORMS,
  });
}
