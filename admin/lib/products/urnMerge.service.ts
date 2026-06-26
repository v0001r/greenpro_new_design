import { api } from "@/lib/api";

export type UrnMergeBlocker = {
  code: string;
  message: string;
};

export type UrnMergeEoiRow = {
  productId: number;
  eoiNo: string;
  productName: string;
  productStatus: number;
};

export type UrnMergeSectionConflict = {
  collection: string;
  sourceHasData: boolean;
  targetHasData: boolean;
  action: string;
};

export type UrnMergePreview = {
  success: boolean;
  canMerge: boolean;
  sourceUrnNo: string;
  targetUrnNo: string;
  categoryId?: string;
  categoryName?: string;
  blockers: UrnMergeBlocker[];
  eoisToMove: UrnMergeEoiRow[];
  urnLevelConflicts: UrnMergeSectionConflict[];
  urnLevelMoves: UrnMergeSectionConflict[];
  warnings?: string[];
};

export type UrnMergeExecuteBody = {
  sourceUrnNo: string;
  targetUrnNo: string;
  moveAllCertifiedEois: boolean;
  urnLevelStrategy: string;
};

export type UrnMergeExecuteResult = {
  success: boolean;
  mergeId?: string;
  sourceUrnNo: string;
  targetUrnNo: string;
  movedProductIds: number[];
  movedEoiNos: string[];
  urnSectionsRekeyed?: string[];
  urnSectionsSkipped?: string[];
};

const URN_MERGE_PREVIEW_PATH = "/api/admin/products/urn-merge/preview";
const URN_MERGE_EXECUTE_PATH = "/api/admin/products/urn-merge";

/** Preview can scan many URN-level collections; allow more than the default 15s API timeout. */
export const URN_MERGE_PREVIEW_TIMEOUT_MS = 60_000;

/** Execute re-keys products and related collections; large URNs can take several minutes. */
export const URN_MERGE_EXECUTE_TIMEOUT_MS = 180_000;

function unwrapPayload<T>(data: unknown): T {
  if (!data || typeof data !== "object") {
    throw new Error("Invalid URN merge response");
  }
  const root = data as Record<string, unknown>;
  if (root.data && typeof root.data === "object") {
    return root.data as T;
  }
  return root as T;
}

export async function fetchUrnMergePreview(
  sourceUrnNo: string,
  targetUrnNo: string
): Promise<UrnMergePreview> {
  const { data } = await api.get<unknown>(URN_MERGE_PREVIEW_PATH, {
    params: { sourceUrnNo: sourceUrnNo.trim(), targetUrnNo: targetUrnNo.trim() },
    timeout: URN_MERGE_PREVIEW_TIMEOUT_MS,
  });
  return unwrapPayload<UrnMergePreview>(data);
}

export async function executeUrnMerge(payload: UrnMergeExecuteBody): Promise<UrnMergeExecuteResult> {
  const { data } = await api.post<unknown>(URN_MERGE_EXECUTE_PATH, payload, {
    timeout: URN_MERGE_EXECUTE_TIMEOUT_MS,
  });
  return unwrapPayload<UrnMergeExecuteResult>(data);
}

