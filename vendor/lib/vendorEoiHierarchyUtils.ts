import type { EOIListUrnGroup, EOIProduct } from "@/services/product.service";
import { resolveVendorUrnListDisplayStatus } from "@/lib/vendorUrnListStatus";

export function vendorUrnKey(urn: string): string {
  return urn.trim();
}

function readEoiNumber(product: EOIProduct): string {
  return String(product.eoiNo ?? product.eoiNumber ?? "").trim();
}

function compareEoiTextAsc(a: string, b: string): number {
  if (!a && !b) return 0;
  if (!a) return 1;
  if (!b) return -1;
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
}

/** Ascending EOI order: EOI number, then product name, then product id. */
export function compareEoiProductsAscending(a: EOIProduct, b: EOIProduct): number {
  const eoiCompare = compareEoiTextAsc(readEoiNumber(a), readEoiNumber(b));
  if (eoiCompare !== 0) return eoiCompare;

  const productNameCompare = compareEoiTextAsc(
    String(a.productName ?? "").trim(),
    String(b.productName ?? "").trim()
  );
  if (productNameCompare !== 0) return productNameCompare;

  const aProductId = Number(a.productId ?? a.product_id ?? 0);
  const bProductId = Number(b.productId ?? b.product_id ?? 0);
  return (Number.isFinite(aProductId) ? aProductId : 0) - (Number.isFinite(bProductId) ? bProductId : 0);
}

export function sortEoiProductsAscending(eois: EOIProduct[]): EOIProduct[] {
  return [...eois].sort(compareEoiProductsAscending);
}

/** Manufacturing / plant unit count for an EOI row (hpUnits, plants[], etc.). */
export function getManufacturingUnitsCount(product: EOIProduct): number {
  if (product.hpUnits !== undefined && product.hpUnits !== null) {
    return Number(product.hpUnits) || 0;
  }
  if (Array.isArray(product.plants) && product.plants.length > 0) {
    return product.plants.length;
  }
  if (product.manufacturingUnits !== undefined && product.manufacturingUnits !== null) {
    return Number(product.manufacturingUnits) || 0;
  }
  if (product.mfUnits !== undefined && product.mfUnits !== null) {
    return Number(product.mfUnits) || 0;
  }
  if (product.unitCount !== undefined && product.unitCount !== null) {
    return Number(product.unitCount) || 0;
  }
  return 0;
}

export function getClientNameFromProduct(product?: EOIProduct): string {
  if (!product) return "—";
  const manufacturer = product.manufacturer as Record<string, unknown> | undefined;
  if (manufacturer) {
    const name = String(manufacturer.manufacturerName || manufacturer.name || "").trim();
    if (name) return name;
  }
  const client = String(
    product.clientName || product.client || product.vendorName || product.companyName || ""
  ).trim();
  return client || "—";
}

export function resolveUrnDisplayStatus(
  urn: EOIListUrnGroup,
  getProductStatus: (p: EOIProduct) => number
): string {
  return resolveVendorUrnListDisplayStatus(urn.status, urn.eois, getProductStatus);
}

export const urnStatusVariant: Record<string, "warning" | "success" | "default" | "destructive"> = {
  Pending: "warning",
  Submitted: "success",
  Active: "success",
  Certified: "success",
  Inactive: "default",
  Rejected: "destructive",
  Expired: "default",
};

export const eoiStatusVariant: Record<string, "warning" | "success" | "destructive" | "default"> = {
  Pending: "warning",
  Submitted: "success",
  Approved: "success",
  Certified: "success",
  Rejected: "destructive",
  Expired: "default",
};
