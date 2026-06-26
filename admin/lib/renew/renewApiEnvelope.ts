const RENEW_ENVELOPE_KEYS = [
  "renewContext",
  "renew_context",
  "urnContext",
  "urn_context",
  "products",
  "urnNo",
  "urn_no",
  "urnStatus",
  "urn_status",
  "productRenewStatus",
  "product_renew_status",
  "vendorId",
  "vendor_id",
  "manufacturerId",
  "manufacturer_id",
  "activeRenewalCycle",
  "active_renewal_cycle",
  "activeRenewCycle",
  "renewalCycle",
  "renewalCycleId",
  "renewal_cycle_id",
  "payments",
  "payment",
  "category",
  "documents",
  "all_renew_product_documents",
  "all_urn_product_documents",
] as const;

function toRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function copyEnvelopeFields(target: Record<string, unknown>, source: Record<string, unknown>): void {
  for (const key of RENEW_ENVELOPE_KEYS) {
    if (source[key] !== undefined && source[key] !== null) {
      target[key] = source[key];
    }
  }
}

type ApiBody = {
  success?: boolean;
  message?: string;
  data?: unknown;
  item?: unknown;
};

/** Unwrap `{ success, data, renewContext, ... }` without dropping top-level renew fields. */
export function unwrapRenewApiData<T extends Record<string, unknown>>(response: unknown): T {
  if (!response || typeof response !== "object") return {} as T;
  const root = response as ApiBody & Record<string, unknown>;
  if (root.success === false) {
    throw new Error(root.message || "Renew API request failed");
  }

  const inner = root.data ?? root.item;
  const merged: Record<string, unknown> = {};

  if (Array.isArray(inner)) {
    merged.data = inner;
    if (!Array.isArray(root.products)) merged.products = inner;
  } else {
    const innerRec = toRecord(inner);
    if (innerRec) Object.assign(merged, innerRec);
  }

  copyEnvelopeFields(merged, root);

  if (Array.isArray(root.products) && !merged.products) {
    merged.products = root.products;
  }

  return merged as T;
}

/** Read active renewal cycle id from quick-view or details envelope. */
export function pickRenewalCycleId(source: Record<string, unknown> | null | undefined): string | null {
  if (!source) return null;

  const direct = source.renewalCycleId ?? source.renewal_cycle_id;
  if (direct != null && String(direct).trim()) return String(direct).trim();

  const renewCtx = toRecord(source.renewContext) ?? toRecord(source.renew_context);
  if (renewCtx) {
    const fromCtx = renewCtx.renewalCycleId ?? renewCtx.renewal_cycle_id;
    if (fromCtx != null && String(fromCtx).trim()) return String(fromCtx).trim();

    const active =
      toRecord(renewCtx.activeRenewalCycle) ??
      toRecord(renewCtx.active_renewal_cycle) ??
      toRecord(renewCtx.activeRenewCycle);
    if (active) {
      const id = active.id ?? active._id ?? active.renewalCycleId ?? active.renewal_cycle_id;
      if (id != null && String(id).trim()) return String(id).trim();
    }
  }

  const active =
    toRecord(source.activeRenewalCycle) ??
    toRecord(source.active_renewal_cycle) ??
    toRecord(source.activeRenewCycle) ??
    toRecord(source.renewalCycle);
  if (active) {
    const id = active.id ?? active._id ?? active.renewalCycleId ?? active.renewal_cycle_id;
    if (id != null && String(id).trim()) return String(id).trim();
  }

  return null;
}
