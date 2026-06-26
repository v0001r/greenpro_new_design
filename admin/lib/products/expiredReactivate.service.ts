import axios from "axios";
import { api } from "@/lib/api";

export const PRODUCT_STATUS_CERTIFIED = 2;
export const PRODUCT_STATUS_EXPIRED = 4;

const REACTIVATE_PRODUCT_PATH = "/api/admin/products/expired-reactivate/product";
const REACTIVATE_URN_PATH = "/api/admin/products/expired-reactivate/urn";

export type ReactivateExpiredProductBody = {
  urnNo: string;
  productId: string;
  eoiNo?: string;
};

export type ReactivateExpiredUrnBody = {
  urnNo: string;
};

export type ReactivateExpiredProductResult = {
  success: boolean;
  urnNo: string;
  productId: string;
  eoiNo?: string;
  fromStatus: number;
  toStatus: number;
  updatedAt?: string;
};

export type ReactivateExpiredUrnResult = {
  success: boolean;
  urnNo: string;
  updatedProductIds: string[];
  updatedEoiNos: string[];
  updatedCount: number;
};

export async function reactivateExpiredProduct(
  body: ReactivateExpiredProductBody
): Promise<ReactivateExpiredProductResult> {
  const { data } = await api.patch<unknown>(REACTIVATE_PRODUCT_PATH, {
    urnNo: body.urnNo.trim(),
    productId: body.productId.trim(),
    eoiNo: body.eoiNo?.trim() || undefined,
  });
  return data as ReactivateExpiredProductResult;
}

export async function reactivateExpiredUrn(
  urnNo: string
): Promise<ReactivateExpiredUrnResult> {
  const { data } = await api.patch<unknown>(REACTIVATE_URN_PATH, {
    urnNo: urnNo.trim(),
  });
  return data as ReactivateExpiredUrnResult;
}

export function isExpiredReactivateConflictError(err: unknown): boolean {
  return axios.isAxiosError(err) && err.response?.status === 409;
}

/** Mongo `_id` or numeric `productId` from list rows — never synthetic React keys (`eoi-*`). */
export function readExpiredReactivateProductId(eoi: {
  productMongoId?: string;
  productApiId?: string;
}): string {
  return (eoi.productApiId || eoi.productMongoId || "").trim();
}
