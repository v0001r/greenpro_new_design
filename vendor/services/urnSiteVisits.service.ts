import api from '@/utils/api';
import { parseUrnSiteVisitsListResponse, type UrnSiteVisitsListResult } from '@/lib/urnSiteVisits';

const VENDOR_URN_SITE_VISITS_PATH =
  (typeof process !== 'undefined' && process.env.NEXT_PUBLIC_VENDOR_URN_SITE_VISITS_PATH?.trim()) ||
  '/api/vendor/urn-site-visits';

export async function listVendorUrnSiteVisits(params: {
  urnNo: string;
  page?: number;
  limit?: number;
  search?: string;
}): Promise<UrnSiteVisitsListResult> {
  const { data } = await api.get<unknown>(VENDOR_URN_SITE_VISITS_PATH, {
    params: {
      urnNo: params.urnNo.trim(),
      page: params.page ?? 1,
      limit: params.limit ?? 10,
      search: params.search?.trim() || undefined,
    },
  });
  return parseUrnSiteVisitsListResponse(data);
}
