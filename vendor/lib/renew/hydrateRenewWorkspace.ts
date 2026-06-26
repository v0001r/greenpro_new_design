import type { RenewQuickViewData } from '@/services/renew/renewQuickView.service';

function toRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

/** Map `include=full` details root → quick-view shape used across renew tabs. */
export function quickViewFromDetailsRoot(root: Record<string, unknown>): RenewQuickViewData {
  const renewContext = toRecord(root.renewContext) ?? toRecord(root.renew_context);
  const urnStatus =
    renewContext?.urnStatus ??
    renewContext?.urn_status ??
    root.urnStatus ??
    root.urn_status;

  return {
    ...root,
    urnNo: String(root.urnNo ?? root.urn_no ?? '').trim() || undefined,
    urnStatus: urnStatus != null ? Number(urnStatus) : undefined,
    urn_status: urnStatus != null ? Number(urnStatus) : undefined,
    productRenewStatus:
      renewContext?.productRenewStatus ?? renewContext?.product_renew_status ?? root.productRenewStatus,
    product_renew_status:
      renewContext?.productRenewStatus ?? renewContext?.product_renew_status ?? root.product_renew_status,
    vendorId: renewContext?.vendorId ?? renewContext?.vendor_id ?? root.vendorId ?? root.vendor_id,
    manufacturerId:
      renewContext?.manufacturerId ?? renewContext?.manufacturer_id ?? root.manufacturerId ?? root.manufacturer_id,
    category: toRecord(root.category) ?? undefined,
    manufacturer: toRecord(root.manufacturer) ?? undefined,
    products: root.product_details_list ?? root.products ?? root.productDetailsList,
    product_details_list: root.product_details_list ?? root.productDetailsList,
    plants:
      root.plants ??
      root.manufacturingUnits ??
      root.manufacturingUnitsSummary ??
      root.plant_details,
    payment: toRecord(root.payment) ?? undefined,
    payments: Array.isArray(root.payments) ? root.payments : undefined,
    all_renew_product_documents: root.all_renew_product_documents,
    documents: root.all_renew_product_documents ?? root.documents,
    renewContext: renewContext ?? undefined,
    activeRenewalCycle:
      toRecord(renewContext?.activeRenewalCycle) ??
      toRecord(renewContext?.active_renewal_cycle) ??
      undefined,
  } as RenewQuickViewData;
}
