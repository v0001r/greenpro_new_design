import axios from "axios";
import { api } from "@/lib/api";
import type { RejectedRestoreTarget, UncertifiedUrn } from "@/lib/adminProductsList";

export const PRODUCT_STATUS_UNCERTIFIED = 0;
export const PRODUCT_STATUS_CERTIFIED = 2;
export const PRODUCT_STATUS_REJECTED = 3;

/** Restore may reassign EOIs and write audits — allow more than the default 15s API timeout. */
export const REJECTED_RESTORE_TIMEOUT_MS = 120_000;

export function rejectedRestoreProductSuccessMessage(eoiNo?: string): string {
  const eoi = String(eoiNo ?? "").trim();
  if (eoi && eoi !== "-") return `Product ${eoi} restored successfully.`;
  return "Product restored successfully.";
}

export function rejectedRestoreUrnSuccessMessage(updatedCount: number): string {
  if (updatedCount === 1) return "URN restored successfully. 1 product updated.";
  if (updatedCount > 1) return `URN restored successfully. ${updatedCount} products updated.`;
  return "URN restored successfully.";
}

const OPTIONS_PATH = "/api/admin/products/rejected-restore/options";
const RESTORE_PRODUCT_PATH = "/api/admin/products/rejected-restore/product";
const RESTORE_URN_PATH = "/api/admin/products/rejected-restore/urn";

export type { RejectedRestoreTarget };

export type RejectedRestoreOptions = {
  success?: boolean;
  urnNo: string;
  hasCertifiedProducts: boolean;
  certifiedProductCount?: number;
  rejectedProductCount?: number;
  allowedTargets: RejectedRestoreTarget[];
  targetStatusMap?: { uncertified: number; certified: number };
};

export type RestoreRejectedProductResult = {
  success: boolean;
  urnNo: string;
  productId: string;
  eoiNo?: string;
  fromStatus: number;
  toStatus: number;
  hasCertifiedOnUrn?: boolean;
  updatedAt?: string;
};

export type RestoreRejectedUrnResult = {
  success: boolean;
  urnNo: string;
  targetStatus: number;
  hasCertifiedOnUrn?: boolean;
  updatedProductIds: string[];
  updatedEoiNos: string[];
  updatedCount: number;
};

export function targetStatusForRestore(target: RejectedRestoreTarget): 0 | 2 {
  return target === "certified" ? PRODUCT_STATUS_CERTIFIED : PRODUCT_STATUS_UNCERTIFIED;
}

export function restoreTargetLabel(target: RejectedRestoreTarget): string {
  return target === "certified" ? "Certified" : "Un-certified";
}

function parseAllowedTargets(raw: unknown): RejectedRestoreTarget[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const targets = raw
    .map((t) => String(t).trim().toLowerCase())
    .filter((t): t is RejectedRestoreTarget => t === "uncertified" || t === "certified");
  return targets.length > 0 ? targets : undefined;
}

/** Use list URN fields when present; returns null when options API must be called. */
export function allowedTargetsFromUrnRow(urn: UncertifiedUrn): RejectedRestoreTarget[] | null {
  const fromApi = parseAllowedTargets(urn.allowedTargets);
  if (fromApi?.length) return fromApi;
  if (urn.hasCertifiedProducts === true) return ["certified"];
  if (urn.hasCertifiedProducts === false) return ["uncertified"];
  return null;
}

export async function getRejectedRestoreOptions(urnNo: string): Promise<RejectedRestoreOptions> {
  const { data } = await api.get<unknown>(OPTIONS_PATH, {
    params: { urnNo: urnNo.trim() },
    timeout: REJECTED_RESTORE_TIMEOUT_MS,
  });
  const row = data as Record<string, unknown>;
  return {
    success: row.success === true,
    urnNo: String(row.urnNo ?? urnNo).trim(),
    hasCertifiedProducts: Boolean(row.hasCertifiedProducts),
    certifiedProductCount:
      typeof row.certifiedProductCount === "number" ? row.certifiedProductCount : undefined,
    rejectedProductCount:
      typeof row.rejectedProductCount === "number" ? row.rejectedProductCount : undefined,
    allowedTargets:
      parseAllowedTargets(row.allowedTargets) ??
      (row.hasCertifiedProducts ? ["certified"] : ["uncertified"]),
    targetStatusMap: row.targetStatusMap as RejectedRestoreOptions["targetStatusMap"],
  };
}

export async function restoreRejectedProduct(body: {
  urnNo: string;
  productId: string;
  eoiNo?: string;
  targetStatus: 0 | 2;
}): Promise<RestoreRejectedProductResult> {
  const { data } = await api.patch<unknown>(RESTORE_PRODUCT_PATH, {
    urnNo: body.urnNo.trim(),
    productId: body.productId.trim(),
    eoiNo: body.eoiNo?.trim() || undefined,
    targetStatus: body.targetStatus,
  }, { timeout: REJECTED_RESTORE_TIMEOUT_MS });
  return data as RestoreRejectedProductResult;
}

export async function restoreRejectedUrn(body: {
  urnNo: string;
  targetStatus: 0 | 2;
}): Promise<RestoreRejectedUrnResult> {
  const { data } = await api.patch<unknown>(RESTORE_URN_PATH, {
    urnNo: body.urnNo.trim(),
    targetStatus: body.targetStatus,
  }, { timeout: REJECTED_RESTORE_TIMEOUT_MS });
  return data as RestoreRejectedUrnResult;
}

export function isRejectedRestoreConflictError(err: unknown): boolean {
  return axios.isAxiosError(err) && err.response?.status === 409;
}
