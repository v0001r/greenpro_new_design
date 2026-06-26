import { api } from "@/lib/api";

/** Soft-delete may resequence many active EOIs for the manufacturer — allow more than the default 15s timeout. */
export const EOI_SOFT_DELETE_TIMEOUT_MS = 120_000;

const DELETE_PRODUCT_PATH = "/product";

type ApiMutationResponse = {
  success?: boolean;
  status?: string;
  message?: string;
  data?: unknown;
};

export async function softDeleteEoiProduct(
  productId: string
): Promise<ApiMutationResponse> {
  const { data } = await api.delete<ApiMutationResponse>(
    `${DELETE_PRODUCT_PATH}/${encodeURIComponent(productId)}`,
    { timeout: EOI_SOFT_DELETE_TIMEOUT_MS }
  );
  return data;
}
