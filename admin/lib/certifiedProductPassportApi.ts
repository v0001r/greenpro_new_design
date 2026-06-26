import { api } from "@/lib/api";

type PassportApiResponse = {
  success?: boolean;
  message?: string;
  data?: { passport?: string | null } | null;
  passport?: string | null;
};

export async function updateCertifiedProductPassport(productId: string, passport: string) {
  const { data } = await api.patch<PassportApiResponse>(
    `/api/admin/products/certified/${encodeURIComponent(productId)}/passport`,
    { passport }
  );
  return data;
}

export async function fetchPublicCertifiedProductPassport(productId: string): Promise<string> {
  const { data } = await api.get<PassportApiResponse>(
    `/website/public/products/certified/${encodeURIComponent(productId)}/passport`
  );
  const raw = data?.data?.passport ?? data?.passport ?? "";
  return String(raw ?? "");
}
