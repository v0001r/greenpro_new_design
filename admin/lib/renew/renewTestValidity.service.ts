import { api, resolveClientApiUrl } from "@/lib/api";
import { resolveRenewApiUrl } from "@/lib/renew/resolveRenewApiUrl";
import { unwrapRenewApiData } from "@/lib/renew/renewApiEnvelope";
import { buildRenewCycleSnapshot } from "@/lib/renew/renewCycleContext";

const LEGACY_PATCH_PATH = "/api/admin/products/renew-validity";

function resolveTestValidityPatchPath(): string {
  const fromEnv =
    typeof process !== "undefined" ? process.env.NEXT_PUBLIC_PATCH_RENEW_VALIDITY_PATH?.trim() : "";
  return fromEnv || "/renew/admin/test-validity";
}

export type PatchRenewTestValidityPayload = {
  urnNo: string;
  validTillDate: string;
  /** When true (default), backend must start a new renewal cycle for testing. */
  startNewRenewalCycle?: boolean;
};

export type PatchRenewTestValidityResult = {
  urnNo: string;
  validTillDate: string;
  renewalCycleId: string | null;
  renewalCycleNo: number | null;
  urnStatus: number;
  productRenewStatus: number;
  cycleStatus: string;
  raw: Record<string, unknown>;
};

function parsePatchResult(
  urnNo: string,
  validTillDate: string,
  response: unknown
): PatchRenewTestValidityResult {
  const raw = unwrapRenewApiData<Record<string, unknown>>(response);
  const snapshot = buildRenewCycleSnapshot(raw);

  return {
    urnNo,
    validTillDate,
    renewalCycleId: snapshot.renewalCycleId,
    renewalCycleNo: snapshot.renewalCycleNo,
    urnStatus: snapshot.urnStatus,
    productRenewStatus: snapshot.productRenewStatus,
    cycleStatus: snapshot.cycleStatus,
    raw,
  };
}

export async function patchRenewTestValidity(
  payload: PatchRenewTestValidityPayload
): Promise<PatchRenewTestValidityResult> {
  const urnNo = payload.urnNo.trim();
  const validTillDate = payload.validTillDate.trim();
  const body = {
    urnNo,
    validTillDate,
    startNewRenewalCycle: payload.startNewRenewalCycle !== false,
  };

  const primaryPath = resolveTestValidityPatchPath();

  try {
    const { data } = await api.patch(resolveRenewApiUrl(primaryPath), body);
    return parsePatchResult(urnNo, validTillDate, data);
  } catch (primaryErr: unknown) {
    if (primaryPath === LEGACY_PATCH_PATH) throw primaryErr;
    const status = (primaryErr as { response?: { status?: number } })?.response?.status;
    if (status !== 404 && status !== 405) throw primaryErr;
    const { data } = await api.patch(resolveClientApiUrl(LEGACY_PATCH_PATH), body);
    return parsePatchResult(urnNo, validTillDate, data);
  }
}
