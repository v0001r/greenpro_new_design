import { api } from "@/lib/api";
import {
  buildUrnSiteVisitRequestBody,
  parseUrnSiteVisitDetailResponse,
  parseUrnSiteVisitPlantOptionsResponse,
  parseUrnSiteVisitsListResponse,
  type UrnSiteVisit,
  type UrnSiteVisitInput,
  type UrnSiteVisitPlantOption,
  type UrnSiteVisitsListResult,
} from "@/lib/urnSiteVisits";

const ADMIN_URN_SITE_VISITS_PATH =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_ADMIN_URN_SITE_VISITS_PATH?.trim()) ||
  "/api/admin/urn-site-visits";

export async function listAdminUrnSiteVisitPlantOptions(
  urnNo: string
): Promise<UrnSiteVisitPlantOption[]> {
  const { data } = await api.get<unknown>(`${ADMIN_URN_SITE_VISITS_PATH}/plant-options`, {
    params: { urnNo: urnNo.trim() },
  });
  return parseUrnSiteVisitPlantOptionsResponse(data);
}

export async function listAdminUrnSiteVisits(params: {
  urnNo: string;
  page?: number;
  limit?: number;
  search?: string;
}): Promise<UrnSiteVisitsListResult> {
  const { data } = await api.get<unknown>(ADMIN_URN_SITE_VISITS_PATH, {
    params: {
      urnNo: params.urnNo.trim(),
      page: params.page ?? 1,
      limit: params.limit ?? 10,
      search: params.search?.trim() || undefined,
    },
  });
  return parseUrnSiteVisitsListResponse(data);
}

export async function getAdminUrnSiteVisit(id: string): Promise<UrnSiteVisit | null> {
  const { data } = await api.get<unknown>(`${ADMIN_URN_SITE_VISITS_PATH}/${encodeURIComponent(id)}`);
  return parseUrnSiteVisitDetailResponse(data);
}

export async function createAdminUrnSiteVisit(input: UrnSiteVisitInput): Promise<UrnSiteVisit | null> {
  const { data } = await api.post<unknown>(
    ADMIN_URN_SITE_VISITS_PATH,
    buildUrnSiteVisitRequestBody(input, true)
  );
  return parseUrnSiteVisitDetailResponse(data);
}

export async function updateAdminUrnSiteVisit(
  id: string,
  input: UrnSiteVisitInput
): Promise<UrnSiteVisit | null> {
  const { data } = await api.put<unknown>(
    `${ADMIN_URN_SITE_VISITS_PATH}/${encodeURIComponent(id)}`,
    buildUrnSiteVisitRequestBody(input, false)
  );
  return parseUrnSiteVisitDetailResponse(data);
}

export async function deleteAdminUrnSiteVisit(id: string): Promise<void> {
  await api.delete(`${ADMIN_URN_SITE_VISITS_PATH}/${encodeURIComponent(id)}`);
}
