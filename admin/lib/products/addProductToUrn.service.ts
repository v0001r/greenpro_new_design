import axios from "axios";
import { api } from "@/lib/api";
import type { ProductRegistrationPlantPayload } from "@/lib/productRegistrationSingleSubmit";

export type AddProductToUrnContext = {
  success?: boolean;
  urnNo: string;
  categoryId: string;
  categoryName: string;
  manufacturerId?: string;
  manufacturerName?: string;
  urnStatus?: number;
  existingEoiCount?: number;
  activeEoiCount?: number;
  siblingProductStatuses?: number[];
  defaultProductStatus?: number;
  canAddProduct: boolean;
  blockReason?: string | null;
  suggestedPlants?: ProductRegistrationPlantPayload[];
};

export type AddProductToUrnResult = {
  success: boolean;
  urnNo: string;
  productId: string;
  eoiNo: string;
  productStatus: number;
  categoryId?: string;
  categoryName?: string;
  message?: string;
};

function contextPath(urnNo: string): string {
  return `/api/admin/products/urn/${encodeURIComponent(urnNo.trim())}/add-product/context`;
}

function addProductPath(urnNo: string): string {
  return `/api/admin/products/urn/${encodeURIComponent(urnNo.trim())}/add-product`;
}

export async function getAddProductToUrnContext(urnNo: string): Promise<AddProductToUrnContext> {
  const { data } = await api.get<unknown>(contextPath(urnNo));
  const row = data as Record<string, unknown>;
  return {
    success: row.success === true,
    urnNo: String(row.urnNo ?? urnNo).trim(),
    categoryId: String(row.categoryId ?? "").trim(),
    categoryName: String(row.categoryName ?? "").trim() || "—",
    manufacturerId: row.manufacturerId != null ? String(row.manufacturerId) : undefined,
    manufacturerName: row.manufacturerName != null ? String(row.manufacturerName) : undefined,
    urnStatus: typeof row.urnStatus === "number" ? row.urnStatus : undefined,
    existingEoiCount:
      typeof row.existingEoiCount === "number" ? row.existingEoiCount : undefined,
    activeEoiCount: typeof row.activeEoiCount === "number" ? row.activeEoiCount : undefined,
    siblingProductStatuses: Array.isArray(row.siblingProductStatuses)
      ? row.siblingProductStatuses.filter((s): s is number => typeof s === "number")
      : undefined,
    defaultProductStatus:
      typeof row.defaultProductStatus === "number" ? row.defaultProductStatus : undefined,
    canAddProduct: row.canAddProduct !== false,
    blockReason: row.blockReason != null ? String(row.blockReason) : null,
    suggestedPlants: Array.isArray(row.suggestedPlants)
      ? (row.suggestedPlants as ProductRegistrationPlantPayload[])
      : undefined,
  };
}

function unwrapRecord(data: unknown): Record<string, unknown> {
  if (!data || typeof data !== "object") return {};
  const root = data as Record<string, unknown>;
  if (root.data != null && typeof root.data === "object" && !Array.isArray(root.data)) {
    return root.data as Record<string, unknown>;
  }
  return root;
}

function parseAddProductToUrnResult(data: unknown, urnNo: string): AddProductToUrnResult {
  const row = unwrapRecord(data);
  return {
    success: row.success !== false,
    urnNo: String(row.urnNo ?? row.urn_no ?? urnNo).trim(),
    productId: String(row.productId ?? row.product_id ?? "").trim(),
    eoiNo: String(row.eoiNo ?? row.eoi_no ?? "").trim(),
    productStatus: Number(row.productStatus ?? row.product_status ?? 0),
    categoryId: row.categoryId != null ? String(row.categoryId) : undefined,
    categoryName: row.categoryName != null ? String(row.categoryName) : undefined,
    message: row.message != null ? String(row.message) : undefined,
  };
}

export function formatAddProductToUrnSuccessMessage(
  result: AddProductToUrnResult,
  productName?: string
): string {
  const apiMessage = result.message?.trim();
  if (apiMessage) return apiMessage;

  const name = productName?.trim();
  const eoi = result.eoiNo?.trim();
  if (name && eoi) return `Product "${name}" (${eoi}) added to URN successfully.`;
  if (eoi) return `Product ${eoi} added to URN successfully.`;
  if (name) return `Product "${name}" added to URN successfully.`;
  return "Product added to URN successfully.";
}

export async function addProductToUrn(
  urnNo: string,
  body: {
    productName: string;
    productDetails: string;
    plants: ProductRegistrationPlantPayload[];
  }
): Promise<AddProductToUrnResult> {
  const { data } = await api.post<unknown>(addProductPath(urnNo), body);
  return parseAddProductToUrnResult(data, urnNo);
}

export function isAddProductToUrnConflictError(err: unknown): boolean {
  return axios.isAxiosError(err) && err.response?.status === 409;
}
