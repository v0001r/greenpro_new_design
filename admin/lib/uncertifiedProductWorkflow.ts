/** Pure helpers for un-certified listing, EOI CRUD routes, and admin URN approve/reject payloads. */

import { urnWorkflowMilestones } from "@/components/products/uncertified/urn-process-blocks";
import { computePurgedRawMaterialStepIds } from "@/lib/productCategoryChange";

export const ADMIN_PRODUCTS_LIST_PATH = "/api/admin/products/list";
export const ADMIN_PRODUCTS_EXPORT_PATH = "/api/admin/products/export";
export const DELETE_PRODUCT_PATH = "/product";
export const UPDATE_PRODUCT_REGISTRATION_PATH = "/product-registration";
/** Admin: PATCH /api/admin/products/urn-status — body: { urnNo, updateStatusType, updateStatusTo }. */
export const PATCH_URN_STATUS_PATH = "/api/admin/products/urn-status";

/** Resolve env template (e.g. `/admin/urn/{urn}/status`) for PATCH URN status. */
export function patchAdminUrnStatusPath(
  urnNo: string,
  template: string = PATCH_URN_STATUS_PATH
): string {
  const trimmed = urnNo.trim();
  if (/\{urn(_no)?\}/i.test(template)) {
    return template.replace(/\{urn(_no)?\}/gi, encodeURIComponent(trimmed));
  }
  return template;
}

export const URN_UPDATE_TYPE_URN_STATUS = "urn_status";
export const URN_STATUS_PROPOSAL_PENDING = 0;
export const URN_STATUS_REGISTRATION_PENDING = 1;
export const PRODUCT_REJECTED_STATUS = 3;

export type ApiMutationResponse = {
  success?: boolean;
  status?: string;
  message?: string;
};

export type PatchAdminUrnStatusBody = {
  urnNo: string;
  updateStatusType: string;
  updateStatusTo: number;
};

export function isApiMutationSuccess(data: ApiMutationResponse | undefined): boolean {
  if (!data) return true;
  if (data.success === false) return false;
  if (typeof data.status === "string" && data.status.toLowerCase() !== "success") return false;
  return true;
}

export function uncertifiedUrnDetailsRoute(urn: string): string {
  return `/dashboard/products/un-certified/urn/${encodeURIComponent(urn.trim())}`;
}

export function deleteProductPath(productId: string): string {
  return `${DELETE_PRODUCT_PATH}/${encodeURIComponent(productId.trim())}`;
}

export function updateProductRegistrationPath(productId: string): string {
  return `${UPDATE_PRODUCT_REGISTRATION_PATH}/${encodeURIComponent(productId.trim())}`;
}

export type AdminUpdateEoiBody = {
  productName: string;
  productDetails: string;
  /** Existing URN — backend must not create a new URN when only name/description change. */
  urnNo: string;
  eoiNo: string;
  /** Category document `_id` when admin changes product category (optional if unchanged). */
  categoryId?: string;
  /**
   * When true, backend reconciles category-specific assessment data to the new category scope:
   * purge steps listed in `purgedRawMaterialStepIds`, keep overlapping raw-material data, and
   * expose any newly required steps as empty for the vendor.
   */
  resetCategoryAssessmentData?: boolean;
  /** Previous category document `_id` when the admin changes category. */
  previousCategoryId?: string;
  /** Raw-material step ids (1–15) to remove because they are outside the new category scope. */
  purgedRawMaterialStepIds?: number[];
};

export type BuildAdminUpdateEoiOptions = {
  categoryId?: string;
  /** Set when `categoryId` differs from the product's previous category. */
  categoryChanged?: boolean;
  previousCategoryId?: string;
  /** `category_raw_material_forms` CSV for the previous category. */
  previousCategoryRawMaterialForms?: string;
  /** `category_raw_material_forms` CSV for the newly selected category. */
  newCategoryRawMaterialForms?: string;
};

export function buildAdminUpdateEoiBody(
  urnNo: string,
  eoiNo: string,
  productName: string,
  productDetails: string,
  categoryIdOrOptions?: string | BuildAdminUpdateEoiOptions
): AdminUpdateEoiBody {
  const options: BuildAdminUpdateEoiOptions =
    typeof categoryIdOrOptions === "string" || categoryIdOrOptions === undefined
      ? { categoryId: categoryIdOrOptions }
      : categoryIdOrOptions;
  const trimmedCategory = options.categoryId?.trim();
  const body: AdminUpdateEoiBody = {
    productName,
    productDetails,
    urnNo: urnNo.trim(),
    eoiNo: eoiNo.trim(),
  };
  if (trimmedCategory) {
    body.categoryId = trimmedCategory;
  }
  if (options.categoryChanged && trimmedCategory) {
    body.resetCategoryAssessmentData = true;
    const previousCategoryId = options.previousCategoryId?.trim();
    if (previousCategoryId) {
      body.previousCategoryId = previousCategoryId;
    }
    const purgedRawMaterialStepIds = computePurgedRawMaterialStepIds(
      options.previousCategoryRawMaterialForms,
      options.newCategoryRawMaterialForms
    );
    if (purgedRawMaterialStepIds.length > 0) {
      body.purgedRawMaterialStepIds = purgedRawMaterialStepIds;
    }
  }
  return body;
}

export function adminProductDetailsByUrnPath(urnNo: string, template = "/api/admin/products/details/{urn}"): string {
  return template.replace(/\{urn\}/gi, encodeURIComponent(urnNo.trim()));
}

export function nextUrnMilestoneAfter(current: number | null): number | null {
  const milestones = [...urnWorkflowMilestones];
  if (current === null || !Number.isFinite(Number(current))) return milestones[0] ?? null;
  const c = Number(current);
  const idx = milestones.findIndex((v) => v === c);
  if (idx >= 0) {
    if (idx >= milestones.length - 1) return null;
    return milestones[idx + 1] ?? null;
  }
  const higher = milestones.find((m) => m > c);
  return higher ?? null;
}

/** Next numeric URN status after admin approves a workflow section (matches UrnProcessDetail). */
export function resolveApproveUrnNextStatus(currentUrnStatus: number | null): number | null {
  if (currentUrnStatus === URN_STATUS_PROPOSAL_PENDING) {
    return URN_STATUS_REGISTRATION_PENDING;
  }
  return nextUrnMilestoneAfter(currentUrnStatus);
}

export function buildApproveUrnPatchBody(
  urnNo: string,
  currentUrnStatus: number | null
): PatchAdminUrnStatusBody | null {
  const updateStatusTo = resolveApproveUrnNextStatus(currentUrnStatus);
  if (updateStatusTo === null) return null;
  return {
    urnNo: urnNo.trim(),
    updateStatusType: URN_UPDATE_TYPE_URN_STATUS,
    updateStatusTo,
  };
}

export function buildRejectUrnPatchBody(urnNo: string): PatchAdminUrnStatusBody {
  return {
    urnNo: urnNo.trim(),
    updateStatusType: "product_status",
    updateStatusTo: PRODUCT_REJECTED_STATUS,
  };
}

export type AdminProductsListRequest = {
  page: number;
  limit: number;
  search?: string;
  status?: string[];
  fromDate?: string;
  toDate?: string;
  productStatus?: number;
};

/** Un-certified tab list payload (`productStatus: 1`). */
export function buildUncertifiedProductsListPayload(
  page: number,
  limit: number,
  filters: {
    search?: string;
    status?: string[];
    fromDate?: string;
    toDate?: string;
  } = {}
): AdminProductsListRequest {
  const payload: AdminProductsListRequest = {
    page,
    limit,
    productStatus: 1,
  };
  const search = filters.search?.trim();
  if (search) payload.search = search;
  if (filters.status?.length) payload.status = filters.status;
  if (filters.fromDate?.trim()) payload.fromDate = filters.fromDate.trim();
  if (filters.toDate?.trim()) payload.toDate = filters.toDate.trim();
  return payload;
}
