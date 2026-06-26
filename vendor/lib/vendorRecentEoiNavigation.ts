import type { VendorRecentEoiRow } from "@/lib/vendorDashboardOverviewApi";
import { stripVendorBasePath } from "@/lib/publicPath";
import { eoiService, type EOIProduct } from "@/services/product.service";

function readProductEoiNo(product: EOIProduct): string {
  return String(product.eoiNo ?? product.eoiNumber ?? "").trim();
}

function readProductUrn(product: EOIProduct, fallbackUrn?: string): string {
  return String(product.urnNo ?? product.urnNumber ?? fallbackUrn ?? "").trim();
}

function buildEoiListPath(eoiNo: string, urn?: string): string {
  const eoi = String(eoiNo ?? "").trim();
  if (!eoi || eoi === "—") return "/eoi-list";
  const params = new URLSearchParams({ eoiNo: eoi });
  const urnTrim = String(urn ?? "").trim();
  if (urnTrim && urnTrim !== "—") params.set("urn", urnTrim);
  return `/eoi-list?${params.toString()}`;
}

function normalizeViewPath(href: string, eoiNo?: string): string {
  const trimmed = href.trim();
  if (!trimmed) return trimmed;
  const path = trimmed.startsWith("/") ? stripVendorBasePath(trimmed) : trimmed;
  if (path.startsWith("/eoi-list")) return path;
  if (path.startsWith("/urn-details/")) {
    const urnPart = path.slice("/urn-details/".length).split("?")[0] ?? "";
    const urn = decodeURIComponent(urnPart).trim();
    const query = path.includes("?") ? new URLSearchParams(path.split("?")[1]) : null;
    const eoi =
      eoiNo?.trim() ||
      query?.get("eoiNo")?.trim() ||
      query?.get("eoi_no")?.trim() ||
      "";
    return buildEoiListPath(eoi, urn);
  }
  return path;
}

/** Resolve an in-app route for a Recent EOIs row (without network). */
export function resolveRecentEoiViewPath(row: VendorRecentEoiRow): string | null {
  const explicit = row.viewHref?.trim();
  if (explicit) return normalizeViewPath(explicit, row.eoiNo);

  const eoiNo = row.eoiNo?.trim();
  if (!eoiNo || eoiNo === "—") return null;
  return buildEoiListPath(eoiNo, row.urn);
}

/** Resolve route from row data, falling back to EOI list lookup by EOI number. */
export async function resolveRecentEoiViewPathWithLookup(
  row: VendorRecentEoiRow
): Promise<string | null> {
  const direct = resolveRecentEoiViewPath(row);
  if (direct && direct !== "/eoi-list") return direct;

  const eoiNo = row.eoiNo?.trim();
  if (!eoiNo || eoiNo === "—") return direct;

  if (row.urn?.trim() && row.urn.trim() !== "—") {
    return buildEoiListPath(eoiNo, row.urn);
  }

  const list = await eoiService.getEOIList(1, 100, { search: eoiNo });

  for (const urnGroup of list.urns) {
    const match = urnGroup.eois.find((product) => readProductEoiNo(product) === eoiNo);
    if (!match) continue;
    const urn = readProductUrn(match, urnGroup.urn);
    return buildEoiListPath(eoiNo, urn);
  }

  const flat = list.products.find((product) => readProductEoiNo(product) === eoiNo);
  if (!flat) return buildEoiListPath(eoiNo);
  const urn = readProductUrn(flat);
  return buildEoiListPath(eoiNo, urn);
}
