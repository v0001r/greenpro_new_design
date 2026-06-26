/** Admin product category change — API flags, URN-wide list patching, and raw-material scope. */



import type { UncertifiedManufacturer, UncertifiedUrn } from "@/lib/adminProductsList";



export const PRODUCT_STATUS_CERTIFIED = 2;

export const URN_SUBMIT_FINAL_REVIEW_STATUS = 6;

export const URN_RENEWAL_STATUS_MIN = 12;

export const URN_RENEWAL_STATUS_MAX = 17;



export const RAW_MATERIAL_STEP_IDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] as const;



export type AdminCategoryChangeResult = {

  changed?: boolean;

  listRefreshRequired?: boolean;

  vendorMustRefillRawMaterials?: boolean;

  categorySyncedAcrossUrn?: boolean;

  syncedEoiCount?: number;

  syncedEoiNos?: string[];

  syncedProductIds?: string[];

  previousCategoryId?: string;

  newCategoryId?: string;

  visibleRawMaterialSteps?: number[];

  purgedSteps?: number[];

  manufacturerListTotals?: {

    previousCategory?: Record<string, number>;

    newCategory?: Record<string, number>;

  };

};



export function parseOptionalNumber(value: unknown): number | null {

  if (typeof value === "number" && Number.isFinite(value)) return value;

  if (typeof value === "string" && value.trim() !== "") {

    const n = Number(value);

    return Number.isFinite(n) ? n : null;

  }

  return null;

}



export function parseProductStatusCode(raw: Record<string, unknown>): number | null {

  return parseOptionalNumber(raw.productStatus ?? raw.product_status);

}



export function parseUrnStatusCode(statusRaw: unknown): number | null {

  return parseOptionalNumber(statusRaw);

}



function pickString(...values: unknown[]): string {

  for (const value of values) {

    if (value == null) continue;

    const text = String(value).trim();

    if (text) return text;

  }

  return "";

}



function record(value: unknown): Record<string, unknown> | null {

  return value && typeof value === "object" && !Array.isArray(value)

    ? (value as Record<string, unknown>)

    : null;

}



function parseStepIdArray(value: unknown): number[] {

  if (!Array.isArray(value)) return [];

  return value

    .map((n) => Number(n))

    .filter((id) => Number.isInteger(id) && id >= 1 && id <= 15);

}



/** Raw material step ids enabled for a category (`category_raw_material_forms` CSV). */

export function parseVisibleRawMaterialSteps(csv: string | undefined): number[] {

  if (!csv) return [...RAW_MATERIAL_STEP_IDS];

  const values = csv

    .split(",")

    .map((x) => Number(x.trim()))

    .filter((x) => Number.isInteger(x) && x >= 1 && x <= 15);

  const unique = Array.from(new Set(values));

  return unique.length > 0 ? unique : [...RAW_MATERIAL_STEP_IDS];

}



/** Raw-material steps present in the previous category but not in the new one (safe to purge). */

export function computePurgedRawMaterialStepIds(

  previousFormsCsv: string | undefined,

  newFormsCsv: string | undefined

): number[] {

  const previous = parseVisibleRawMaterialSteps(previousFormsCsv);

  const next = new Set(parseVisibleRawMaterialSteps(newFormsCsv));

  return previous.filter((id) => !next.has(id));

}



/** Raw-material steps shared by old and new categories (vendor data should be kept). */

export function computePreservedRawMaterialStepIds(

  previousFormsCsv: string | undefined,

  newFormsCsv: string | undefined

): number[] {

  const previous = parseVisibleRawMaterialSteps(previousFormsCsv);

  const next = new Set(parseVisibleRawMaterialSteps(newFormsCsv));

  return previous.filter((id) => next.has(id));

}



/** Raw-material steps newly required by the category (vendor starts empty). */

export function computeAddedRawMaterialStepIds(

  previousFormsCsv: string | undefined,

  newFormsCsv: string | undefined

): number[] {

  const previous = new Set(parseVisibleRawMaterialSteps(previousFormsCsv));

  return parseVisibleRawMaterialSteps(newFormsCsv).filter((id) => !previous.has(id));

}



export type AdminCategoryChangeContext = {

  productStatusCode: number | null;

  urnStatusCode: number | null;

  /** UI status label fallback when numeric product status is missing from list API. */

  productStatusLabel?: string;

};



export function getAdminCategoryChangeBlockReason(ctx: AdminCategoryChangeContext): string | null {

  const certifiedByCode = ctx.productStatusCode === PRODUCT_STATUS_CERTIFIED;

  const certifiedByLabel = (ctx.productStatusLabel || "").trim().toLowerCase() === "certified";

  if (certifiedByCode || certifiedByLabel) {

    return "Product category cannot be changed for certified products.";

  }

  const urnStatus = ctx.urnStatusCode;

  if (urnStatus != null && urnStatus >= URN_RENEWAL_STATUS_MIN && urnStatus <= URN_RENEWAL_STATUS_MAX) {

    return "Product category cannot be changed while the URN is in renewal workflow.";

  }

  if (urnStatus != null && urnStatus >= URN_SUBMIT_FINAL_REVIEW_STATUS) {

    return "Product category cannot be changed after admin final submit.";

  }

  return null;

}



export function canAdminChangeProductCategory(ctx: AdminCategoryChangeContext): boolean {

  return getAdminCategoryChangeBlockReason(ctx) === null;

}



/** Parse list/detail API category edit flags; falls back to workflow rules when API omits `categoryEditable`. */

export function parseEoiCategoryFieldsFromApi(

  raw: Record<string, unknown>,

  urnStatusCode: number | null = null

): {

  categoryEditable: boolean;

  categoryChangeBlockReason: string | null;

  urnWorkflowStatus: number | null;

} {

  const urnWorkflowStatus =

    parseOptionalNumber(

      raw.urnWorkflowStatus ?? raw.urn_workflow_status ?? raw.urnStatus ?? raw.urn_status

    ) ?? urnStatusCode;



  const explicitEditable = raw.categoryEditable ?? raw.category_editable;

  const apiReason = pickString(raw.categoryChangeBlockReason, raw.category_change_block_reason);



  const categoryEditable =

    typeof explicitEditable === "boolean"

      ? explicitEditable

      : canAdminChangeProductCategory({

          productStatusCode: parseProductStatusCode(raw),

          urnStatusCode: urnWorkflowStatus,

        });



  const categoryChangeBlockReason =

    apiReason ||

    (!categoryEditable

      ? getAdminCategoryChangeBlockReason({

          productStatusCode: parseProductStatusCode(raw),

          urnStatusCode: urnWorkflowStatus,

        })

      : null);



  return { categoryEditable, categoryChangeBlockReason, urnWorkflowStatus };

}



export function parseCategoryChangeFromUpdateResponse(data: unknown): AdminCategoryChangeResult | null {

  const root = record(data);

  if (!root) return null;

  const inner = record(root.data) ?? root;

  const change = record(inner.categoryChange ?? inner.category_change);

  if (!change) return null;

  return {

    changed: change.changed === true,

    listRefreshRequired: change.listRefreshRequired === true || change.list_refresh_required === true,

    vendorMustRefillRawMaterials:

      change.vendorMustRefillRawMaterials === true || change.vendor_must_refill_raw_materials === true,

    categorySyncedAcrossUrn:

      change.categorySyncedAcrossUrn === true || change.category_synced_across_urn === true,

    syncedEoiCount: parseOptionalNumber(change.syncedEoiCount ?? change.synced_eoi_count) ?? undefined,

    syncedEoiNos: Array.isArray(change.syncedEoiNos)

      ? change.syncedEoiNos.map(String)

      : Array.isArray(change.synced_eoi_nos)

        ? change.synced_eoi_nos.map(String)

        : undefined,

    syncedProductIds: Array.isArray(change.syncedProductIds)

      ? change.syncedProductIds.map(String)

      : Array.isArray(change.synced_product_ids)

        ? change.synced_product_ids.map(String)

        : undefined,

    previousCategoryId: pickString(change.previousCategoryId, change.previous_category_id) || undefined,

    newCategoryId: pickString(change.newCategoryId, change.new_category_id) || undefined,

    visibleRawMaterialSteps: parseStepIdArray(

      change.visibleRawMaterialSteps ?? change.visible_raw_material_steps

    ),

    purgedSteps: parseStepIdArray(change.purgedSteps ?? change.purged_steps),

    manufacturerListTotals:

      (record(change.manufacturerListTotals) ?? record(change.manufacturer_list_totals)) ?? undefined,

  };

}



export function isAdminCategoryChangeApiErrorMessage(message: string): boolean {

  const t = message.trim().toLowerCase();

  if (!t) return false;

  return (

    t.includes("product category cannot be changed") ||

    t.includes("category cannot be changed") ||

    t.includes("renewal workflow") ||

    t.includes("final submit") ||

    t.includes("certified product")

  );

}



/** Resolve visible raw-material steps from admin/vendor URN details payloads. */

export function extractVisibleRawMaterialStepsFromDetailsPayload(data: unknown): number[] {

  const root = record(data);

  if (!root) return [];



  const inner = record(root.data) ?? root;

  const urnContext = record(inner.urnContext ?? inner.urn_context);



  const candidates: unknown[] = [

    inner.visibleRawMaterialSteps,

    inner.visible_raw_material_steps,

    root.visibleRawMaterialSteps,

    root.visible_raw_material_steps,

    urnContext?.visibleRawMaterialSteps,

    urnContext?.visible_raw_material_steps,

  ];



  for (const candidate of candidates) {

    const steps = parseStepIdArray(candidate);

    if (steps.length > 0) return steps;

  }



  const items = Array.isArray(inner.data)

    ? inner.data

    : Array.isArray(inner.product_details_list)

      ? inner.product_details_list

      : Array.isArray(root.data)

        ? root.data

        : [];



  for (const item of items) {

    const row = record(item);

    if (!row) continue;

    const pd = record(row.product_details ?? row.productDetails);

    const category = record(row.category);

    const fromPd = parseStepIdArray(pd?.visibleRawMaterialSteps ?? pd?.visible_raw_material_steps);

    if (fromPd.length > 0) return fromPd;

    const fromCategory = parseVisibleRawMaterialSteps(

      pickString(

        category?.category_raw_material_forms,

        category?.categoryRawMaterialForms

      ) || undefined

    );

    if (fromCategory.length > 0 && fromCategory.length < RAW_MATERIAL_STEP_IDS.length) {

      return fromCategory;

    }

  }



  const first = record(Array.isArray(items) ? items[0] : null);

  const category = record(first?.category);

  return parseVisibleRawMaterialSteps(

    pickString(category?.category_raw_material_forms, category?.categoryRawMaterialForms) || undefined

  );

}



/** Recompute manufacturer / URN EOI totals after in-place list mutations (e.g. category change). */

export function recomputeManufacturerHierarchyTotals(

  manufacturers: UncertifiedManufacturer[]

): UncertifiedManufacturer[] {

  return manufacturers.map((mfr) => {

    const urns = mfr.urns.map((urnRow) => ({

      ...urnRow,

      totalEoi: urnRow.eois.length,

    }));

    const totalEois = urns.reduce((sum, urnRow) => sum + urnRow.eois.length, 0);

    return {

      ...mfr,

      urns,

      totalUrns: urns.length,

      totalEois,

    };

  });

}



function shouldSyncEoiOnUrn(

  eoi: { productMongoId: string; eoiNumber: string },

  args: {

    editedProductMongoId?: string;

    syncedProductIds?: string[];

    syncedEoiNos?: string[];

    categorySyncedAcrossUrn?: boolean;

  }

): boolean {

  if (args.categorySyncedAcrossUrn) return true;

  const productId = (eoi.productMongoId || "").trim();

  const eoiNo = (eoi.eoiNumber || "").trim();

  const editedId = (args.editedProductMongoId || "").trim();

  if (editedId && productId === editedId) return true;

  if (args.syncedProductIds?.some((id) => id.trim() === productId)) return true;

  if (args.syncedEoiNos?.some((no) => no.trim() === eoiNo)) return true;

  return false;

}



/** Patch all EOIs on a URN after admin category change (URN-wide category sync). */

export function patchManufacturersAfterUrnCategorySync(

  manufacturers: UncertifiedManufacturer[],

  args: {

    urnNo: string;

    categoryMongoId: string;

    categoryLabel: string;

    editedProductMongoId?: string;

    productName?: string;

    productDetails?: string;

    syncedProductIds?: string[];

    syncedEoiNos?: string[];

    categorySyncedAcrossUrn?: boolean;

    categoryEditable?: boolean;

    categoryChangeBlockReason?: string | null;

  }

): UncertifiedManufacturer[] {

  const urnNo = args.urnNo.trim();

  if (!urnNo) return manufacturers;



  const patched = manufacturers.map((mfr) => ({

    ...mfr,

    urns: mfr.urns.map((urnRow) => {

      if (urnRow.urn !== urnNo) return urnRow;

      const eois = urnRow.eois.map((eoi) => {

        if (!shouldSyncEoiOnUrn(eoi, args)) return eoi;

        const isEdited =

          (eoi.productMongoId || "").trim() === (args.editedProductMongoId || "").trim();

        return {

          ...eoi,

          categoryMongoId: args.categoryMongoId,

          category: args.categoryLabel || eoi.category,

          ...(isEdited && args.productName ? { productName: args.productName } : {}),

          ...(isEdited && args.productDetails !== undefined

            ? { productDetails: args.productDetails }

            : {}),

          ...(args.categoryEditable !== undefined ? { categoryEditable: args.categoryEditable } : {}),

          ...(args.categoryChangeBlockReason !== undefined

            ? { categoryChangeBlockReason: args.categoryChangeBlockReason }

            : {}),

        };

      });

      return { ...urnRow, eois, totalEoi: eois.length };

    }),

  }));



  return recomputeManufacturerHierarchyTotals(patched);

}



/** @deprecated Use patchManufacturersAfterUrnCategorySync for category changes. */

export function patchManufacturersAfterEoiCategoryChange(

  manufacturers: UncertifiedManufacturer[],

  args: {

    productMongoId: string;

    urnNo: string;

    categoryMongoId: string;

    categoryLabel: string;

    productName: string;

    productDetails: string;

  }

): UncertifiedManufacturer[] {

  return patchManufacturersAfterUrnCategorySync(manufacturers, {

    urnNo: args.urnNo,

    categoryMongoId: args.categoryMongoId,

    categoryLabel: args.categoryLabel,

    editedProductMongoId: args.productMongoId,

    productName: args.productName,

    productDetails: args.productDetails,

    categorySyncedAcrossUrn: true,

  });

}



export function resolveUrnRowByUrnNo(

  manufacturers: UncertifiedManufacturer[],

  urnNo: string

): UncertifiedUrn | null {

  const trimmed = urnNo.trim();

  if (!trimmed) return null;

  for (const mfr of manufacturers) {

    const urn = mfr.urns.find((row) => row.urn === trimmed);

    if (urn) return urn;

  }

  return null;

}



export function categoryChangeConfirmMessage(syncedEoiCount?: number): string {

  const countHint =

    syncedEoiCount != null && syncedEoiCount > 1

      ? ` This will update all ${syncedEoiCount} EOIs on this URN.`

      : " This will update every EOI on this URN.";

  return (

    "Changing the product category will remove raw materials and other assessment data " +

    "that no longer apply to the new category. Data for raw-material sections that exist " +

    "in both categories will be kept; any newly required sections will be added empty for " +

    "the vendor to complete." +

    countHint +

    " Continue?"

  );

}



export function isEoiCategoryChanged(

  originalCategoryId: string,

  nextCategoryId: string

): boolean {

  return originalCategoryId.trim() !== nextCategoryId.trim();

}


