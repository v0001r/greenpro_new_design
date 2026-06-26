import { api } from "@/lib/api";
import { renewAdminDetailsUrl } from "@/lib/renew/renewAdminApiUrls";
import { enrichAdminRenewUrnDetails } from "@/lib/renew/enrichRenewUrnDetails";
import {
  parseEmbeddedProcessComments,
  parseEmbeddedTabReviews,
} from "@/lib/renew/hydrateRenewWorkspace";
import type { UrnTabReviewResponse } from "@/lib/urnTabReview";
import {
  normalizeProductDetailsPayload,
  pickMongoId,
  resolveUrnPaymentVendorId,
  type NormalizedProductDetailsItem,
} from "@/lib/urnProductDetailsNormalize";

export type RenewUrnContext = {
  urnNo: string;
  urnStatus: number;
  productRenewStatus: number;
  vendorId: string;
  manufacturerId: string;
};

export type RenewContext = {
  urnNo: string;
  urnStatus: number;
  productRenewStatus: number;
  vendorId?: string;
  manufacturerId?: string;
  renewalCycleId?: string;
  activeRenewalCycle?: Record<string, unknown>;
};

export type RenewDetailsInclude = "summary" | "full";

export type AdminRenewUrnDetailsResult = {
  items: NormalizedProductDetailsItem[];
  productDetailsList: NormalizedProductDetailsItem[];
  urnContext: RenewUrnContext;
  renewContext: RenewContext | null;
  siteVisits: unknown[];
  rawRoot: Record<string, unknown>;
  /** Present when `include=full` and backend embeds admin tab review payload. */
  tabReviews?: UrnTabReviewResponse | null;
  /** Present when `include=full` and backend embeds admin process comments. */
  processComments?: Record<string, unknown> | null;
  requestedIncludeFull?: boolean;
};

type ApiBody = {
  success?: boolean;
  message?: string;
  data?: unknown;
};

function toRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function pickString(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
  }
  return "";
}

function parseNumber(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function unwrapDetailsRoot(response: unknown): Record<string, unknown> {
  if (!response || typeof response !== "object") return {};
  const root = response as ApiBody & Record<string, unknown>;
  if (root.success === false) {
    throw new Error(root.message || "Renew URN details request failed");
  }

  const inner = root.data ?? root.item;
  if (Array.isArray(inner)) {
    return {
      ...root,
      data: inner,
      product_details_list: root.product_details_list ?? root.productDetailsList ?? inner,
      products: root.products ?? inner,
      all_renew_product_documents: root.all_renew_product_documents,
      all_urn_product_documents: root.all_urn_product_documents,
      documents: root.documents,
    };
  }

  const innerRec = toRecord(inner);
  if (innerRec) {
    const rows = Array.isArray(innerRec.data)
      ? innerRec.data
      : Array.isArray(innerRec.products)
        ? innerRec.products
        : [innerRec];
    return {
      ...root,
      ...innerRec,
      data: rows,
      product_details_list:
        root.product_details_list ?? root.productDetailsList ?? innerRec.product_details_list ?? rows,
      renewContext: root.renewContext ?? root.renew_context ?? innerRec.renewContext ?? innerRec.renew_context,
      urnContext: root.urnContext ?? root.urn_context ?? innerRec.urnContext ?? innerRec.urn_context,
    };
  }

  return { ...root };
}

function parseRenewContext(root: Record<string, unknown>, urnNo: string): RenewContext | null {
  const ctx = toRecord(root.renewContext) ?? toRecord(root.renew_context);
  if (!ctx) return null;

  const activeCycle =
    toRecord(ctx.activeRenewalCycle) ??
    toRecord(ctx.active_renewal_cycle) ??
    toRecord(ctx.activeRenewCycle);

  const renewalCycleId = pickString(
    ctx.renewalCycleId,
    ctx.renewal_cycle_id,
    activeCycle?.id,
    activeCycle?._id,
    activeCycle?.renewalCycleId
  );

  return {
    urnNo: pickString(ctx.urnNo, ctx.urn_no, urnNo),
    urnStatus: parseNumber(ctx.urnStatus ?? ctx.urn_status),
    productRenewStatus: parseNumber(
      ctx.productRenewStatus ?? ctx.product_renew_status ?? ctx.productRenewStatus
    ),
    vendorId: pickMongoId(ctx.vendorId, ctx.vendor_id) || undefined,
    manufacturerId: pickMongoId(ctx.manufacturerId, ctx.manufacturer_id) || undefined,
    renewalCycleId: renewalCycleId || undefined,
    activeRenewalCycle: activeCycle ?? undefined,
  };
}

function parseUrnContext(
  root: Record<string, unknown>,
  urnNo: string,
  items: NormalizedProductDetailsItem[],
  renewContext: RenewContext | null
): RenewUrnContext {
  const ctx = toRecord(root.urnContext) ?? toRecord(root.urn_context) ?? {};
  let vendorId = pickMongoId(ctx.vendorId, ctx.vendor_id, renewContext?.vendorId);
  let manufacturerId = pickMongoId(ctx.manufacturerId, ctx.manufacturer_id, renewContext?.manufacturerId);

  if (!vendorId) {
    vendorId = resolveUrnPaymentVendorId(items, []);
  }
  if (!manufacturerId && items.length > 0) {
    const first = items[0] as Record<string, unknown>;
    const mfg = toRecord(first.manufacturer);
    manufacturerId = pickMongoId(
      mfg?._id,
      mfg?.id,
      mfg?.manufacturerId,
      first.manufacturerId,
      first.manufacturer_id
    );
  }

  return {
    urnNo: pickString(ctx.urnNo, ctx.urn_no, renewContext?.urnNo, root.urnNo, root.urn_no, urnNo),
    urnStatus: parseNumber(
      ctx.urnStatus ?? ctx.urn_status ?? renewContext?.urnStatus ?? root.urnStatus ?? root.urn_status
    ),
    productRenewStatus: parseNumber(
      ctx.productRenewStatus ??
        ctx.product_renew_status ??
        renewContext?.productRenewStatus ??
        root.productRenewStatus ??
        root.product_renew_status
    ),
    vendorId,
    manufacturerId,
  };
}

export type GetAdminRenewUrnDetailsOptions = {
  /** When false (default), skip parallel section GETs on load — tabs fetch section data when opened. */
  enrich?: boolean;
  /** `full` = one-shot workspace load (quick-view fields + all process sections + admin extras). */
  include?: RenewDetailsInclude;
};

export async function getAdminRenewUrnDetails(
  urnNo: string,
  renewalCycleId?: string | null,
  options?: GetAdminRenewUrnDetailsOptions
): Promise<AdminRenewUrnDetailsResult> {
  const trimmed = urnNo.trim();
  const trimmedCycle = renewalCycleId?.trim();
  const includeFull = options?.include === "full";
  const url = renewAdminDetailsUrl(trimmed, trimmedCycle);
  const params: Record<string, string | number> = { _t: Date.now() };
  if (includeFull) params.include = "full";
  const { data } = await api.get<unknown>(url, {
    params,
    headers: { "Cache-Control": "no-cache", Pragma: "no-cache" },
  });

  const root = unwrapDetailsRoot(data);
  const items = normalizeProductDetailsPayload(root) as NormalizedProductDetailsItem[];
  const listRaw = root.product_details_list ?? root.productDetailsList;
  const productDetailsList = Array.isArray(listRaw)
    ? (listRaw as NormalizedProductDetailsItem[])
    : items;

  const siteVisitsRaw = root.siteVisits ?? root.site_visits;
  const siteVisits = Array.isArray(siteVisitsRaw) ? siteVisitsRaw : [];
  const renewContext = parseRenewContext(root, trimmed);

  const base: AdminRenewUrnDetailsResult = {
    items,
    productDetailsList,
    renewContext,
    urnContext: parseUrnContext(root, trimmed, items, renewContext),
    siteVisits,
    rawRoot: root,
    tabReviews: includeFull ? parseEmbeddedTabReviews(root) : undefined,
    processComments: includeFull ? parseEmbeddedProcessComments(root) : undefined,
    requestedIncludeFull: includeFull,
  };

  if (options?.enrich === true) {
    return enrichAdminRenewUrnDetails(trimmed, base);
  }
  return base;
}
