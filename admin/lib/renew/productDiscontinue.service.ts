import axios from "axios";
import { api } from "@/lib/api";
import { RENEW_MUTATION_TIMEOUT_MS } from "@/lib/renew/renewMutationTimeout";
import {
  parseProductDiscontinueListResponse,
  productDiscontinueBasePath,
  type RenewDiscontinueProductRow,
} from "@/lib/renew/productDiscontinue";

export type DiscontinueRenewProductResult = {
  success: boolean;
  productId: string;
  eoiNo: string;
  updatedSequenceCount?: number;
  resequenceApplied?: boolean;
  updatedAt?: string;
};

export async function fetchRenewDiscontinueProducts(urnNo: string): Promise<RenewDiscontinueProductRow[]> {
  const { data } = await api.get<unknown>(`${productDiscontinueBasePath(urnNo)}/products`);
  return parseProductDiscontinueListResponse(data);
}

export async function discontinueRenewProduct(payload: {
  urnNo: string;
  productId: string;
  reason?: string;
}): Promise<DiscontinueRenewProductResult> {
  const { data } = await api.patch<unknown>(
    `${productDiscontinueBasePath(payload.urnNo)}/products/${encodeURIComponent(payload.productId)}/discontinue`,
    {
      ...(payload.reason?.trim() ? { reason: payload.reason.trim() } : {}),
    },
    { timeout: RENEW_MUTATION_TIMEOUT_MS }
  );

  const root =
    data && typeof data === "object" && !Array.isArray(data) ? (data as Record<string, unknown>) : {};
  const nested =
    root.data && typeof root.data === "object" && !Array.isArray(root.data)
      ? (root.data as Record<string, unknown>)
      : root;

  const updatedSequenceCount = Number(
    nested.updatedSequenceCount ?? nested.updated_sequence_count ?? root.updatedSequenceCount
  );

  return {
    success: root.success !== false && nested.success !== false,
    productId: String(nested.productId ?? payload.productId),
    eoiNo: String(nested.eoiNo ?? nested.eoi_no ?? ""),
    updatedSequenceCount: Number.isFinite(updatedSequenceCount) ? updatedSequenceCount : undefined,
    resequenceApplied: Boolean(nested.resequenceApplied ?? nested.resequence_applied),
    updatedAt:
      typeof nested.updatedAt === "string"
        ? nested.updatedAt
        : typeof nested.updated_at === "string"
          ? nested.updated_at
          : undefined,
  };
}

export function isProductDiscontinueConflictError(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 409;
}
