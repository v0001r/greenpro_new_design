import axios from "axios";
import {
  getRenewProductPerformance,
  submitRenewProductPerformance,
} from "@/lib/renew/renewQuickView.service";
import { requireRenewalCycleId } from "@/lib/renew/renewCycleContext";

function hasRenewPerformanceHeader(data: Record<string, unknown>): boolean {
  if (
    data.processRenewProductPerformanceId != null ||
    data.process_renew_product_performance_id != null
  ) {
    return true;
  }
  const perf = data.product_performance;
  if (perf && typeof perf === "object" && !Array.isArray(perf)) {
    const rec = perf as Record<string, unknown>;
    if (rec._id != null || rec.id != null) return true;
  }
  return false;
}

function readEoiNoFromQuickView(quickView: Record<string, unknown> | null | undefined): string | undefined {
  if (!quickView) return undefined;
  const products = quickView.products;
  if (!Array.isArray(products) || products.length === 0) return undefined;
  const first = products[0];
  if (!first || typeof first !== "object") return undefined;
  const rec = first as Record<string, unknown>;
  const eoi = String(rec.eoiNo ?? rec.eoi_no ?? "").trim();
  return eoi || undefined;
}

/**
 * Vendor-only routes (`/renew/process-product-performance`).
 * Do **not** call from admin payment approve — admin JWT gets
 * "Authenticated user does not own this URN".
 */
export async function ensureRenewProductPerformanceHeader(
  urnNo: string,
  renewalCycleId: string | null | undefined,
  quickView?: Record<string, unknown> | null
): Promise<void> {
  const cycle = requireRenewalCycleId(renewalCycleId, "approving renewal payment");
  const trimmedUrn = urnNo.trim();
  if (!trimmedUrn) return;

  try {
    const data = await getRenewProductPerformance(trimmedUrn, cycle);
    if (hasRenewPerformanceHeader(data)) return;
  } catch {
    /* no header yet — create stub below */
  }

  try {
    await submitRenewProductPerformance({
      urnNo: trimmedUrn,
      renewalCycleId: cycle,
      eoiNo: readEoiNoFromQuickView(quickView ?? null),
      productPerformanceStatus: 0,
      testReports: [],
      existingDocumentIds: [],
    });
  } catch (error: unknown) {
    if (axios.isAxiosError(error)) {
      const msg = String(
        (error.response?.data as { message?: string })?.message ?? error.message ?? ""
      );
      if (/already exists|duplicate|E11000/i.test(msg)) return;
    }
    throw error;
  }
}

export function isRenewProductPerformanceCycleError(message: string): boolean {
  return /ProcessRenewProductPerformance/i.test(message) && /renewalCycleId/i.test(message);
}

function isVendorUrnOwnershipError(message: string): boolean {
  return /does not own this urn/i.test(message);
}

function isRenewManufacturingDuplicateError(message: string): boolean {
  return (
    /process_renew_manufacturing/i.test(message) &&
    (/E11000|duplicate key/i.test(message) || /uniq_process_renew_manufacturing/i.test(message))
  );
}

function isRenewProductPerformanceDuplicateError(message: string): boolean {
  return (
    /process_renew_product_performance/i.test(message) &&
    (/E11000|duplicate key/i.test(message) ||
      /uniq_process_renew_pp/i.test(message))
  );
}

/** Clarify misleading API errors during admin payment approve. */
export function formatRenewPaymentApproveError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("timeout") && lower.includes("exceeded")) {
    return (
      "Payment approval is taking longer than expected on the server. " +
      "Wait a moment and refresh the page to verify whether it completed."
    );
  }
  if (isVendorUrnOwnershipError(message)) {
    return (
      "Payment approve failed: a vendor-only renew API was called with admin login. " +
      "Retry after the latest admin deploy, or ask backend to fix PATCH /payments for renew " +
      "(must not require vendor URN ownership)."
    );
  }
  if (isRenewManufacturingDuplicateError(message)) {
    return (
      "Payment approve failed on the server: renewal cycle 2 tried to create manufacturing " +
      "process data using only the URN, but cycle 1 already has a row (duplicate key on " +
      "process_renew_manufacturing). Backend must scope upserts by urnNo + renewalCycleId " +
      "and update the unique index to match."
    );
  }
  if (isRenewProductPerformanceDuplicateError(message)) {
    return (
      "Payment approve failed: product performance still uses a legacy MongoDB index " +
      "(uniq_process_renew_pp_urn_eoi on urnNo + eoiNo). Drop that index and ensure " +
      "uniq_process_renew_pp_urn_cycle exists on { urnNo, renewalCycleId }, then redeploy backend."
    );
  }
  if (!isRenewProductPerformanceCycleError(message)) return message;
  return (
    "Payment approve failed on the server: the API tried to update Product Performance " +
    "without a renewal cycle id (not a payment validation error). " +
    "Ask backend to pass renewalCycleId from PATCH /payments into process_renew_product_performance."
  );
}
