import axios from "axios";
import { api } from "@/lib/api";
import {
  extractApiMessageFromBody,
  formatApiError,
  isApiPathLikeMessage,
  sanitizeApiUserMessage,
} from "@/lib/formatApiError";
import { isApiMutationSuccess } from "@/lib/uncertifiedProductWorkflow";

export const PRODUCT_STATUS_CERTIFIED = 2;
export const PRODUCT_STATUS_REJECTED = 3;

const REJECT_PRODUCT_PATH = "/api/admin/products/certified-reject/product";
const REJECT_URN_PATH = "/api/admin/products/certified-reject/urn";

export type RejectCertifiedProductBody = {
  urnNo: string;
  productId: string;
  eoiNo?: string;
};

export type RejectCertifiedProductResult = {
  success: boolean;
  urnNo: string;
  productId: string;
  eoiNo?: string;
  fromStatus: number;
  toStatus: number;
  updatedAt?: string;
};

export type RejectCertifiedUrnResult = {
  success: boolean;
  urnNo: string;
  updatedProductIds: string[];
  updatedEoiNos: string[];
  updatedCount: number;
};

function toRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function pickString(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

function pickNumber(...values: unknown[]): number {
  for (const value of values) {
    const n = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
    if (Number.isFinite(n)) return n;
  }
  return 0;
}

function pickStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((entry) => String(entry ?? "").trim()).filter(Boolean);
}

function unwrapRejectPayload(data: unknown): Record<string, unknown> {
  const root = toRecord(data);
  if (!root) return {};
  const inner = toRecord(root.data);
  return inner ?? root;
}

function assertRejectMutationSuccess(data: unknown, fallbackError: string): void {
  if (isApiMutationSuccess(data as { success?: boolean; status?: string } | undefined)) return;
  const raw = extractApiMessageFromBody(data);
  throw new Error(sanitizeApiUserMessage(raw, fallbackError));
}

function normalizeRejectProductResult(data: unknown): RejectCertifiedProductResult {
  const rec = unwrapRejectPayload(data);
  return {
    success: rec.success !== false,
    urnNo: pickString(rec.urnNo, rec.urn_no),
    productId: pickString(rec.productId, rec.product_id),
    eoiNo: pickString(rec.eoiNo, rec.eoi_no) || undefined,
    fromStatus: pickNumber(rec.fromStatus, rec.from_status),
    toStatus: pickNumber(rec.toStatus, rec.to_status, PRODUCT_STATUS_REJECTED),
    updatedAt: pickString(rec.updatedAt, rec.updated_at) || undefined,
  };
}

function normalizeRejectUrnResult(data: unknown): RejectCertifiedUrnResult {
  const rec = unwrapRejectPayload(data);
  const updatedProductIds = pickStringArray(rec.updatedProductIds ?? rec.updated_product_ids);
  const updatedEoiNos = pickStringArray(rec.updatedEoiNos ?? rec.updated_eoi_nos);
  const updatedCountRaw = pickNumber(rec.updatedCount, rec.updated_count);
  return {
    success: rec.success !== false,
    urnNo: pickString(rec.urnNo, rec.urn_no),
    updatedProductIds,
    updatedEoiNos,
    updatedCount: updatedCountRaw > 0 ? updatedCountRaw : updatedProductIds.length || updatedEoiNos.length,
  };
}

export function certifiedRejectProductSuccessMessage(eoiNo?: string): string {
  const eoi = (eoiNo ?? "").trim();
  if (eoi && eoi !== "-") return `Product ${eoi} rejected successfully.`;
  return "Product rejected successfully.";
}

export function certifiedRejectUrnSuccessMessage(updatedCount: number): string {
  if (updatedCount === 1) return "1 product rejected successfully.";
  if (updatedCount > 1) return `${updatedCount} products rejected successfully.`;
  return "Product status updated successfully.";
}

export function resolveCertifiedRejectErrorMessage(err: unknown): string {
  if (isCertifiedRejectConflictError(err)) {
    return "Product status was updated elsewhere. Refreshing list.";
  }
  if (axios.isAxiosError(err)) {
    return formatApiError(err);
  }
  if (err instanceof Error) {
    return sanitizeApiUserMessage(err.message, "Failed to reject product. Please try again.");
  }
  return "Failed to reject product. Please try again.";
}

export async function rejectCertifiedProduct(
  body: RejectCertifiedProductBody
): Promise<RejectCertifiedProductResult> {
  const { data } = await api.patch<unknown>(REJECT_PRODUCT_PATH, {
    urnNo: body.urnNo.trim(),
    productId: body.productId.trim(),
    eoiNo: body.eoiNo?.trim() || undefined,
  });
  assertRejectMutationSuccess(data, "Failed to reject product. Please try again.");
  return normalizeRejectProductResult(data);
}

export async function rejectCertifiedUrn(urnNo: string): Promise<RejectCertifiedUrnResult> {
  const { data } = await api.patch<unknown>(REJECT_URN_PATH, {
    urnNo: urnNo.trim(),
  });
  assertRejectMutationSuccess(data, "Failed to reject products on this URN. Please try again.");
  return normalizeRejectUrnResult(data);
}

export function isCertifiedRejectConflictError(err: unknown): boolean {
  return axios.isAxiosError(err) && err.response?.status === 409;
}

export function isCertifiedRejectApiPathMessage(message: string): boolean {
  return isApiPathLikeMessage(message);
}
