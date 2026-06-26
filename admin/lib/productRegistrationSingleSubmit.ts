import { api } from "@/lib/api";

export type ProductRegistrationPlantPayload = {
  plantName: string;
  plantLocation: string;
  countryId: string;
  stateId: string;
  city: string;
};

export type ProductRegistrationSinglePayload = {
  categoryId: string;
  productName: string;
  productDetails: string;
  plants: ProductRegistrationPlantPayload[];
  manufacturerId?: string;
};

function readSuccessMessage(data: unknown): string | undefined {
  if (!data || typeof data !== "object") return undefined;
  const o = data as Record<string, unknown>;
  if (typeof o.message === "string" && o.message.trim()) return o.message.trim();
  return undefined;
}

/**
 * POST `/product-registration/single` — same contract as vendor single registration.
 */
export async function postProductRegistrationSingle(
  payload: ProductRegistrationSinglePayload
): Promise<{ success: boolean; message?: string }> {
  const { data } = await api.post<unknown>("/product-registration/single", payload);
  if (!data || typeof data !== "object") {
    return { success: true };
  }
  const o = data as Record<string, unknown>;
  if (o.success === false) {
    const msg =
      readSuccessMessage(data) ||
      (typeof o.error === "string" ? o.error : undefined) ||
      "Registration failed";
    return { success: false, message: msg };
  }
  return { success: true, message: readSuccessMessage(data) };
}
