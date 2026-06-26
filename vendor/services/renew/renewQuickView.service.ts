import api from '@/utils/api';

export type RenewQuickViewData = Record<string, unknown> & {
  urnNo?: string;
  urnStatus?: number;
  urn_status?: number;
  productRenewStatus?: number;
  product_renew_status?: number;
  vendorId?: string;
  vendor_id?: string;
  activeRenewalCycle?: Record<string, unknown>;
  activeRenewCycle?: Record<string, unknown>;
  renewalCycle?: Record<string, unknown>;
  product_details?: Record<string, unknown>;
  productDetails?: Record<string, unknown>;
  category?: Record<string, unknown>;
  payments?: unknown[];
  products?: unknown[];
  all_renew_product_documents?: unknown[];
  manufacturingUnits?: unknown[];
  plants?: unknown[];
};

type ApiBody = {
  success?: boolean;
  message?: string;
  data?: unknown;
};

function unwrapData(response: unknown): RenewQuickViewData {
  if (!response || typeof response !== 'object') return {};
  const root = response as ApiBody & Record<string, unknown>;
  if (root.success === false) {
    throw new Error(root.message || 'Renew quick view request failed');
  }
  const data = root.data ?? root.item ?? root;
  if (data && typeof data === 'object' && !Array.isArray(data)) {
    return data as RenewQuickViewData;
  }
  return {};
}

export async function getVendorRenewQuickView(
  urnNo: string,
  renewalCycleId?: string | null
): Promise<RenewQuickViewData> {
  const path = `/renew/vendor/quick-view/${encodeURIComponent(urnNo)}`;
  const trimmedCycle = renewalCycleId?.trim();
  const response = await api.get(path, {
    params: trimmedCycle ? { renewalCycleId: trimmedCycle, _t: Date.now() } : { _t: Date.now() },
  });
  return unwrapData(response);
}

export async function getAdminRenewQuickView(urnNo: string): Promise<RenewQuickViewData> {
  const path = `/renew/admin/quick-view/${encodeURIComponent(urnNo)}`;
  const response = await api.get(path);
  return unwrapData(response);
}
