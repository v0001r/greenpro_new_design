"use client";

import { Fragment, useState, useEffect, useMemo, useCallback, useRef, type ChangeEvent, type ReactNode } from "react";
import axios from "axios";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronLeft,
  ChevronDown,
  Download,
  Check,
  X,
  Package,
  MapPin,
  CheckCircle2,
  Circle,
  Loader2,
  ChevronRight,
  Cloud,
  Upload,
  Plus,
  Award,
  CreditCard,
  Droplets,
} from "lucide-react";
import { formatInrCompact } from "@/lib/formatInrCompact";
import { Button } from "@/components/ui/Button";
import { useModuleActions } from "@/hooks/useModuleActions";
import {
  ConfirmActionModal,
  type ConfirmActionModalConfirmVariant,
} from "@/components/ui/ConfirmActionModal";
import { PaymentRejectRemarksModal } from "@/components/payment/PaymentRejectRemarksModal";
import { UrnInput, UrnLabel, UrnReadOnlyAmountField, UrnTextarea } from "./urnProcessPrimitives";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/cn";
import { api, patchMultipart, postMultipart } from "@/lib/api";
import {
  getPaymentProposalFileError,
  PAYMENT_PROPOSAL_FILE_ACCEPT,
  paymentProposalFileSizeHint,
} from "@/lib/paymentFileUpload";
import { DocumentStreamProvider } from "@/context/DocumentStreamContext";
import {
  buildStreamQueryForCertificationDoc,
  dedupeUrnDocRowsByStream,
  streamQueryFromPaymentFile,
  type DocumentStreamContext,
  type DocumentStreamQuery,
  type PaymentDocumentSlotKey,
} from "@/lib/documentStream";
import { DocumentVersionHistory } from "@/components/products/uncertified/DocumentVersionHistory";
import {
  PAYMENT_FILE_FIELD_KEYS,
  pickPaymentFileRef,
  resolveUploadFileUrl,
} from "@/lib/uploadFileUrl";
import { formatApiError } from "@/lib/formatApiError";
import { AddProductToUrnDrawer } from "@/components/products/AddProductToUrnDrawer";
import {
  addProductToUrn,
  getAddProductToUrnContext,
  isAddProductToUrnConflictError,
  type AddProductToUrnContext,
} from "@/lib/products/addProductToUrn.service";
import type { ProductRegistrationPlantPayload } from "@/lib/productRegistrationSingleSubmit";
import {
  UrnContentCard,
  UrnDetailsSidebar,
  UrnDetailsTabHeader,
  UrnStatusBadge,
  statusLabelToBadgeVariant,
  urnDetailsTheme,
  UrnDetailsPageHeader,
  type UrnDetailsStatItem,
  type UrnSidebarTabMeta,
  type UrnTabReviewVisual,
} from "@/components/products/urn-details";
import { AdminQuickViewSection } from "@/components/products/urn-details/AdminQuickViewSection";
import { CalcSummary, CalcSummarySingle } from "@/components/products/urn-details/section-primitives";
import { UrnDetailsSectionChips } from "@/components/products/urn-details/UrnDetailsSectionChips";
import {
  fadeIn,
  allTabs,
  getWorkflowStepsByUrnStatus,
  milestoneIndexForUrnStatus,
  urnWorkflowMilestones,
  SectionHeader,
  ProductDesignIntroductionContent,
  ProductDesignExamplesIntroductionContent,
  ReadOnlyUrnDocumentsTable,
  ReadOnlyUrnAllDocumentsTable,
  type ReadOnlyUrnDocumentRow,
  type ReadOnlyUrnAllDocumentsRow,
} from "./urn-process-blocks";
import {
  buildPaymentFileInputs,
  collectUrnCertificationDocuments,
  filterCertificationDocumentsForAdminQuickView,
  sortCertificationDocumentsForQuickView,
} from "@/lib/urnCertificationDocuments";
import { downloadUrnDocumentsAsZip, triggerDownloadFromUrl } from "@/lib/downloadUrnDocumentsZip";
import { extractVisibleRawMaterialStepsFromDetailsPayload } from "@/lib/productCategoryChange";
import {
  dedupeUrnManufacturingPlants,
  normalizeProductDetailsPayload,
  resolveUrnPaymentVendorId,
} from "@/lib/urnProductDetailsNormalize";
import { extractProductPerformanceTestReportsFromDetailsItems } from "@/lib/productPerformanceFromUrn";
import { extractHazardousDetailsFromDetailsItems } from "@/lib/rawMaterialsHazardousFromUrn";
import {
  appendRawMaterialsPayloadValue,
  normalizeAlternativeUtilizationUnitRowsForAdmin,
  utilizationDetailRecordsFromRawMaterialsData,
  utilizationManufacturingUnitsFromRawMaterialsData,
} from "@/lib/rawMaterialsUtilizationFromUrn";
import {
  aggregateAdditivesPercentages,
  additivesRowsFromRawMaterialsData,
  ADMIN_ADDITIVES_ROW_LABELS,
  formatAdminAdditivesPercent,
  normalizeAdditivesRowsForAdmin,
} from "@/lib/rawMaterialsAdditivesFromUrn";
import {
  RECYCLED_CONTENT_INTRO_DESCRIPTION,
  RECYCLED_CONTENT_PARAMETER_LABELS,
  formatRecycledContentMeasurementUnit,
} from "@/lib/recycledContentDisplay";
import {
  REGIONAL_MATERIALS_EXEMPLARY_PERFORMANCE_TEXT,
  REGIONAL_MATERIALS_INTRO_DESCRIPTION,
  REGIONAL_MATERIALS_PARAMETER_LABELS,
} from "@/lib/regionalMaterialsDisplay";
import {
  RAPIDLY_RENEWABLE_MATERIALS_INTENT_PARAGRAPHS,
  RAPIDLY_RENEWABLE_MATERIALS_INTRO_DESCRIPTION,
  RAPIDLY_RENEWABLE_MATERIALS_PARAMETER_LABELS,
} from "@/lib/rapidlyRenewableMaterialsDisplay";
import {
  SOLAR_RECOVERY_INTRO_DESCRIPTION,
  SOLAR_RECOVERY_PARAMETER_LABELS,
  SOLAR_RECOVERY_PARAMETER_TEXT_CLASS,
  SOLAR_RECOVERY_TITLE,
  formatSolarRecoveryMeasurementUnit,
} from "@/lib/solarRecoveryDisplay";
import {
  buildEnergyConsumptionDisplayRows,
  buildManufacturingWeightedTotals,
  buildWaterConsumptionUnitMetrics,
  calcOffsiteRenewableKcal,
  calcOnsiteRenewableKcal,
  formatEcd2,
} from "@/lib/manufacturingEcdMetrics";
import {
  buildHazardousWasteUnitMetrics,
  buildNonHazardousWasteUnitMetrics,
  buildWasteManagementFooterTotals,
  formatWmMetric,
} from "@/lib/wasteManagementReadMetrics";
import {
  dedupeManufacturingDocuments,
  dedupeManufacturingUnits,
  dedupeUrnDocumentRecords,
  formatRenewableEnergyUtilizationLabel,
  isRenewableEnergyUtilizationYes,
  manufacturingUnitDedupeKey,
  pickLatestProcessManufacturing,
} from "@/lib/processManufacturingAggregate";
import {
  extractCreatedPaymentFromResponse,
  filterPaymentsByUrn,
  mergePaymentsIntoDetailItems,
  parsePaymentsPayload,
} from "@/lib/urnPayments";
import {
  formatQuickViewActivityName,
  formatQuickViewNextActivity,
} from "@/lib/activityLogDisplay";
import { resolveQuickViewTimelineLog } from "@/lib/quickViewActivityTimeline";
import {
  computeAutoGstTdsFromQuote,
  computeRegistrationFormTotal,
  isValidMoneyInput,
  parseMoneyInput,
} from "@/lib/registrationFeeForm";
import {
  STANDARD_DOCUMENT_ACCEPT_STRING,
  STANDARD_DOCUMENT_UPLOAD_HINT,
  STANDARD_DOCUMENT_USER_MESSAGE,
  isStandardDocumentFileAllowed,
} from "@/lib/standardDocumentUpload";
import {
  buildCertifiableProductOptions,
  buildUrnProductLookup,
  formatCertifiedProductLabel,
  formatCertifiedProductsDisplay,
  formatProductStatusLabel,
  hasValidCertifiedProductIds,
  stringifyCertifiedProductIds,
} from "@/lib/certificationPaymentProducts";
import { resolveMediaUrl } from "@/lib/resolveMediaUrl";
import {
  findUrnAssessmentReportDocument,
  uploadAdminUrnAssessmentReport,
  canUploadUrnAssessmentReport,
  formatUrnAssessmentReportUploadError,
} from "@/lib/urnAssessmentReport";
import { UploadAssessmentReportModal } from "./UploadAssessmentReportModal";
import {
  resolveVendorProposalApprovalStatus,
  vendorProposalApprovalLabel,
} from "@/lib/paymentProposalApproval";
import { AdminRichReviewSection } from "./AdminRichReviewSection";
import { AdminTabReviewActions } from "./AdminTabReviewActions";
import { UrnSiteVisitsPanel } from "./UrnSiteVisitsPanel";
import { patchAdminUrnStatusPath } from "@/lib/uncertifiedProductWorkflow";
import {
  buildSectionCommentPayload,
  hasMeaningfulAdminComment,
  hasMeaningfulAdminSectionReviewContent,
  parseSectionComment,
  stripHtmlToPlainText,
} from "@/lib/processSectionComments";
import { canEditUncertifiedAdminProcessComments } from "@/lib/adminProcessCommentEdit";
import {
  ADMIN_PROCESS_TAB_KEYS,
  aggregateRawMaterialsTabStatus,
  buildReviewStatusMap,
  canShowUncertifiedAdminTabReviewActions,
  deriveQuickViewActions,
  fetchUrnTabReviews,
  formatUrnTabReviewToastMessage,
  getTabReviewStatus,
  resolveTabReviewButtonLoading,
  reviewLookupKey,
  submitUrnTabReview,
  URN_STATUS_ADMIN_REVIEW_PENDING,
  type TabReviewStatusCode,
  type UrnTabReviewResponse,
} from "@/lib/urnTabReview";
const LIST_HREF = "/dashboard/products/un-certified";

export type UrnProcessDetailProps = {
  /** Certified product view: same data as un-certified flow, no edits or workflow actions. */
  readOnly?: boolean;
  /** Breadcrumb / back target (default: un-certified list). */
  listHref?: string;
  listLabel?: string;
};

type UrnConfirmRequest = {
  title: string;
  description: ReactNode;
  confirmLabel: string;
  confirmVariant: ConfirmActionModalConfirmVariant;
};

/** `PATCH` payment by URN — default `/payments/{urn}`. Override with `{urn}` placeholder if needed. */
function paymentsPatchByUrnPath(urnNo: string): string {
  const template =
    (typeof process !== "undefined" && process.env.NEXT_PUBLIC_PATCH_PAYMENTS_BY_URN_PATH?.trim()) ||
    "/payments/{urn}";
  return template.replace(/\{urn\}/gi, encodeURIComponent(urnNo.trim()));
}

const PROCESS_COMMENTS_POST_PATH =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_PROCESS_COMMENTS_POST_PATH?.trim()) ||
  "/process-comments";
const POST_PAYMENTS_PATH =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_PAYMENTS_POST_PATH?.trim()) || "/payments";
const ACTIVITY_LOG_GET_PATH =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_ACTIVITY_LOG_GET_BY_URN_PATH?.trim()) ||
  "/activity-log/{urn}";

function normalizeQuotedAmountInput(raw: string): string {
  const input = String(raw ?? "");
  const noInvalid = input.replace(/[^0-9.]/g, "");
  const firstDot = noInvalid.indexOf(".");
  const collapsed =
    firstDot === -1
      ? noInvalid
      : `${noInvalid.slice(0, firstDot + 1)}${noInvalid.slice(firstDot + 1).replace(/\./g, "")}`;
  const [whole = "", decimal] = collapsed.split(".");
  if (decimal === undefined) return whole;
  return `${whole}.${decimal.slice(0, 2)}`;
}

function processCommentsGetByUrnPath(urnNo: string): string {
  const template =
    (typeof process !== "undefined" && process.env.NEXT_PUBLIC_PROCESS_COMMENTS_GET_BY_URN_PATH?.trim()) ||
    "/process-comments/{urn}";
  return template.replace(/\{urn\}/gi, encodeURIComponent(urnNo.trim()));
}

function activityLogGetByUrnPath(urnNo: string): string {
  return ACTIVITY_LOG_GET_PATH.replace(/\{urn(_no)?\}/gi, encodeURIComponent(urnNo.trim()));
}

/**
 * Admin URN status update — not vendor `PATCH /products/urn-status` (manufacturer-scoped).
 * Override if your Nest route differs.
 */
const PATCH_URN_STATUS_PATH =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_PATCH_URN_STATUS_PATH?.trim()) ||
  "/api/admin/products/urn-status";

/**
 * Swagger: `GET /api/admin/products/details/{urn}` — same payload as vendor details, admin auth, URN-only lookup.
 * Override with `NEXT_PUBLIC_ADMIN_URN_DETAILS_GET_PATH` using `{urn}` as placeholder if your path differs.
 */
function adminProductDetailsByUrnPath(urnNo: string): string {
  const template =
    (typeof process !== "undefined" && process.env.NEXT_PUBLIC_ADMIN_URN_DETAILS_GET_PATH?.trim()) ||
    "/api/admin/products/details/{urn}";
  return template.replace(/\{urn\}/gi, encodeURIComponent(urnNo.trim()));
}

/** Align with backend DTO for `PATCH …/urn-status` (approve vs reject transitions). */
const URN_UPDATE_TYPE_URN_STATUS = "urn_status";
const URN_REJECT_TARGET_STATUS = 4;
const URN_RESEND_TO_VENDOR_STATUS = 5;
const URN_SUBMIT_FINAL_REVIEW_STATUS = 6;
const URN_ASSIGN_CERTIFICATION_STATUS = 7;
const URN_CERTIFICATION_FEE_PENDING_STATUS = 8;
const URN_CERTIFIED_STATUS = 11;
const PRODUCT_APPROVED_STATUS = 2;
const PRODUCT_REJECTED_STATUS = 3;

/** Admin “proposal review” stage — matches first workflow milestone (`0` = EOI submitted). Adjust if your API uses another code. */
const URN_STATUS_PROPOSAL_PENDING = 0;
const URN_STATUS_REGISTRATION_PENDING = 1;
/** Admin stage: registration fee exists — open Payment tab to approve/reject vendor payment. */
const URN_STATUS_APPROVE_REGISTRATION_FEES = 2;
/** Registration fee approved / registration payment done stage. */
const URN_STATUS_REGISTRATION_PAYMENT_DONE = 3;
const RESTRICTED_FORM_TAB_VALUES = new Set([
  "site-visits",
  "product-design",
  "product-performance",
  "raw-materials",
  "manufacturing-process",
  "waste-management",
  "life-cycle-approach",
  "product-stewardship",
  "innovation",
]);

const WORKFLOW_STATUS_LABEL_BY_URN_STATUS: Record<number, string> = {
  0: "Proposal / Admin Approval Pending",
  1: "Registration Payment Pending (Vendor Action)",
  2: "Registration Payment Verification Pending (Admin Action)",
  3: "Process Forms In Progress (Vendor)",
  4: "Admin Review Pending",
  5: "Vendor Response Pending (After Resend)",
  6: "Admin Final Verification Pending",
  7: "Certification Payment Pending (Vendor Action)",
  8: "Certification Payment Verification Pending (Admin Action)",
  9: "Payment Rejected",
  10: "Process Verified / Certification Fee Assignment Stage",
  11: "Certified / Certification Complete",
};

function RegProposalFileSelectedLabel({ file }: { file: File | null }) {
  if (!file) return null;
  return (
    <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400" aria-live="polite">
      Selected: {file.name}
    </p>
  );
}

function nextUrnMilestoneAfter(current: number | null): number | null {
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

/** Matches Swagger: GET /products/details/{urn_no} under API base (e.g. …/api). */
function productDetailsByUrnPath(urnNo: string): string {
  return `/products/details/${encodeURIComponent(urnNo.trim())}`;
}

type ProductDetailsItem = {
  urnStatus?: number;
  product_details?: {
    productId?: number;
    eoiNo?: string;
    productName?: string;
    plantCount?: number;
    productStatus?: number;
    urnStatus?: number;
    categoryName?: string;
    category_name?: string;
  } | null;
  category?: {
    _id?: string;
    categoryName?: string;
    category_name?: string;
    category_raw_material_forms?: string;
  } | null;
  manufacturer?: {
    _id?: string;
    manufacturerName?: string;
  } | null;
  vendor?: {
    _id?: string;
    companyName?: string;
    vendorName?: string;
    contactPersonName?: string;
    email?: string;
    phone?: string;
    stateName?: string;
  } | null;
  plants?: Array<{
    eoiNo?: string;
    plantName?: string;
    plantLocation?: string;
  }>;
  payments?: Array<{
    totalAmount?: number | string;
    feeType?: string;
    feeTypeLabel?: string;
    paymentType?: string;
    quoteTotal?: number | string;
    quoteAmount?: number | string;
    quotedAmount?: number | string;
    quoteGstAmount?: number | string;
    quoteTdsAmount?: number | string;
    gstAmount?: number | string;
    tdsAmount?: number | string;
    status?: string | number;
    paymentStatus?: string | number;
    proposalFile?: string;
    proposalFileDetails?: string;
    proposalFileName?: string;
    vendorProposalApprovalStatus?: number;
    vendor_proposal_approval_status?: number;
    proposalRejectionRemarks?: string;
    proposal_rejection_remarks?: string;
    paymentRejectionRemarks?: string;
    payment_rejection_remarks?: string;
    adminPaymentRejectionRemarks?: string;
    admin_payment_rejection_remarks?: string;
    paymentMode?: string;
    referenceNo?: string;
    referenceNumber?: string;
    paymentReferenceNo?: string;
    vendorId?: string;
    tdsFile?: string;
    productsToBeCertified?: string;
    productsToCertify?: string;
  }>;
  product_design?: {
    _id?: string;
    productDesignId?: number;
    statergies?: string;
    strategies?: string;
    measuresAndBenefits?: Array<{
      measuresImplemented?: string;
      benefitsAchieved?: string;
      _id?: string;
    }>;
    ecoVisionUpload?: number;
    productDesignSupportingDocument?: number;
    productDesignStatus?: number;
    urnNo?: string;
    createdDate?: string;
    updatedDate?: string;
  } | null;
  product_design_documents?: Array<{
    _id?: string;
    productDocumentId?: number;
    formPrimaryId?: number;
    documentLink?: string;
    documentOriginalName?: string;
    documentName?: string;
    documentForm?: string;
    documentFormSubsection?: string;
    urnNo?: string;
    eoiNo?: string;
    createdDate?: string;
    updatedDate?: string;
  }>;
  product_design_measures?: Array<{
    productDesignMeasureId?: number;
    productDesignId?: number;
    measures?: string;
    benefits?: string;
    _id?: string;
    createdDate?: string;
    updatedDate?: string;
  }>;
  product_performance?: {
    _id?: string;
    productName?: string;
    testReportFileName?: string;
    testReports?: Array<{
      productName?: string;
      testReportFileName?: string;
      product_name?: string;
      test_report_file_name?: string;
      fileName?: string;
      file_name?: string;
    }>;
    productPerformanceStatus?: number;
  } | null;
  product_performance_test_reports?: Array<{
    productName?: string;
    testReportFileName?: string;
    product_name?: string;
    test_report_file_name?: string;
  }>;
  product_performance_documents?: UrnDocumentRecord[];
  raw_materials_hazardous?:
    | {
        details?: string;
        eoiNo?: string;
        urnNo?: string;
        rawMaterialsHazardousId?: number;
      }
    | Array<{
        details?: string;
        eoiNo?: string;
        urnNo?: string;
        rawMaterialsHazardousId?: number;
      }>;
  raw_materials_hazardous_products?: Array<{
    _id?: string;
    productsName?: string;
    productsTestReport?: string;
    productsTestReportFileName?: string;
  }>;
  raw_materials_hazardous_products_documents?: UrnDocumentRecord[];
  process_manufacturing?: {
    _id?: string;
    portableWaterDemand?: string | number;
    rainWaterHarvesting?: string | number;
    beyondTheFenceInitiatives?: string | number;
    totalEnergyConsumption?: string | number;
  } | null;
  process_manufacturing_documents?: UrnDocumentRecord[];
  process_mp_manufacturing_units?: Array<{
    _id?: string;
    unitName?: string;
    renewableEnergyUtilization?: string;
    ecdYear1?: string;
    ecdYear2?: string;
    ecdYear3?: string;
    wcdYear1?: string;
    wcdYear2?: string;
    wcdYear3?: string;
    measuresImplementedMpUnits?: string;
    detailsOfRainWaterHarvestingMpUnits?: string;
  }>;
  process_waste_management?: {
    _id?: string;
    wmImplementationDetails?: string;
  } | null;
  process_waste_management_documents?: UrnDocumentRecord[];
  process_wm_manufacturing_units?: Array<{
    _id?: string;
    unitName?: string;
    wmImplementationDetailsWmUnits?: string;
  }>;
  process_life_cycle_approach?: {
    _id?: string;
    lifeCycleImplementationDetails?: string;
  } | null;
  process_life_cycle_approach_documents?: UrnDocumentRecord[];
  all_urn_product_documents?: UrnDocumentRecord[];
  process_product_stewardship?: {
    _id?: string;
    qualityManagementDetails?: string;
    eprImplementedDetails?: string;
    eprGreenPackagingDetails?: string;
  } | null;
  process_product_stewardship_documents?: UrnDocumentRecord[];
  process_innovation?: {
    _id?: string;
    innovationImplementationDetails?: string;
  } | null;
  process_innovation_documents?: UrnDocumentRecord[];
  process_comments?: Record<string, unknown> | null;
};

type UrnDocumentRecord = {
  _id?: string;
  productDocumentId?: number;
  documentLink?: string;
  documentOriginalName?: string;
  documentName?: string;
  documentForm?: string;
  documentFormSubsection?: string;
  documentTag?: string;
  urnNo?: string;
  eoiNo?: string;
  createdDate?: string;
  updatedDate?: string;
};

type ProductPaymentRow = NonNullable<ProductDetailsItem["payments"]>[number];
type ActivityLogItem = {
  activity?: string;
  status?: string | number;
  activity_status?: string | number;
  responsibility?: string;
  next_activity?: string;
  next_responsibility?: string;
  created_at?: string;
  updated_at?: string;
};

const COMMENT_FIELD_BY_TAB: Record<string, string> = {
  "product-design": "productDesign",
  "product-performance": "productPerformance",
  "raw-materials": "rawMaterials31",
  "manufacturing-process": "manfacturingProcess",
  "waste-management": "wasteManagement",
  "life-cycle-approach": "lifeCycleApproach",
  "product-stewardship": "productStewardship",
  innovation: "productInnovation",
};

const RAW_MATERIAL_STEP_IDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] as const;

function rawMaterialCommentField(stepId: number): string {
  return `rawMaterials3${stepId}`;
}

function extractProcessCommentsPayload(data: unknown): Record<string, unknown> | null {
  if (!data || typeof data !== "object") return null;
  const root = data as Record<string, unknown>;
  if (root.data && typeof root.data === "object" && !Array.isArray(root.data)) {
    return root.data as Record<string, unknown>;
  }
  return root;
}

function extractActivityLogsPayload(data: unknown): ActivityLogItem[] {
  if (!data || typeof data !== "object") return [];
  const root = data as Record<string, unknown>;
  if (Array.isArray(root.data)) return root.data as ActivityLogItem[];
  if (root.data && typeof root.data === "object" && Array.isArray((root.data as Record<string, unknown>).items)) {
    return (root.data as Record<string, unknown>).items as ActivityLogItem[];
  }
  if (Array.isArray(root.items)) return root.items as ActivityLogItem[];
  return [];
}

function activityStatusLabel(v: unknown): string {
  const n = parseOptionalNumber(v);
  if (n === 1) return "In Progress";
  if (n === 2) return "Completed";
  if (n === 3) return "Rejected";
  if (typeof v === "string" && v.trim()) return v.trim();
  return "In Progress";
}

/** Newest-first for Manufacturing Process supporting docs (matches Quick View recency). */
function compareManufacturingProcessDocsNewestFirst(a: UrnDocumentRecord, b: UrnDocumentRecord): number {
  const rec = (d: UrnDocumentRecord) => d as Record<string, unknown>;
  const sortMs = (d: UrnDocumentRecord) => {
    const r = rec(d);
    for (const c of [d.updatedDate, d.createdDate, r.updated_date, r.created_date]) {
      if (c == null || c === "") continue;
      const t = new Date(String(c)).getTime();
      if (Number.isFinite(t) && t > 0) return t;
    }
    const id = Number(d.productDocumentId ?? r.product_document_id ?? 0);
    return Number.isFinite(id) ? id : 0;
  };
  const tb = sortMs(b);
  const ta = sortMs(a);
  if (tb !== ta) return tb - ta;
  const idb = Number(rec(b).product_document_id ?? b.productDocumentId ?? 0);
  const ida = Number(rec(a).product_document_id ?? a.productDocumentId ?? 0);
  return idb - ida;
}

function streamQueryForUrnDoc(
  d: UrnDocumentRecord,
  ctx: DocumentStreamContext | null | undefined,
  sectionForm: string,
  options?: {
    subsectionOverride?: string;
    lifeCycleKind?: "assessment" | "implementation";
  },
): DocumentStreamQuery | undefined {
  if (!ctx?.urnNo) return undefined;
  return (
    buildStreamQueryForCertificationDoc(
      { ...d, documentForm: d.documentForm || sectionForm },
      ctx,
      {
        sectionKey: sectionForm,
        subsectionOverride: options?.subsectionOverride,
        lifeCycleKind: options?.lifeCycleKind,
      },
    ) ?? undefined
  );
}

/** Manufacturing tab: both supporting subsections in one list, newest first (preserves `docs` order). */
function mapManufacturingSupportingDocRowsSorted(
  docs: UrnDocumentRecord[],
  ctx?: DocumentStreamContext | null,
): ReadOnlyUrnDocumentRow[] {
  const subs = new Set(["energy_conservation_supporting_documents", "energy_consumption_documents"]);
  const rows = docs
    .filter(
      (d) =>
        subs.has((d.documentFormSubsection || "").toLowerCase()) &&
        (!(d.documentForm || "").trim() || (d.documentForm || "").toLowerCase() === "process_manufacturing")
    )
    .map((d) => {
      const subsection = (d.documentFormSubsection || "").toLowerCase();
      const link = (d.documentLink || "").trim();
      const href = link ? resolveMediaUrl(link) : "";
      return {
        _id: (d._id || "").trim(),
        productDocumentId: d.productDocumentId ?? null,
        subsectionKey: subsection,
        previewUrl: href,
        originalName: d.documentOriginalName?.trim() || "\u2014",
        storedName: (d.documentName || d.urnNo || "\u2014").trim(),
        streamQuery: streamQueryForUrnDoc(d, ctx, "process_manufacturing"),
      };
    });

  const deduped = Array.from(
    new Map(
      rows.map((row) => {
        const key = [
          row._id,
          String(row.productDocumentId ?? ""),
          row.subsectionKey,
          row.previewUrl,
          row.originalName,
          row.storedName,
        ].join("|");
        return [key, row] as const;
      })
    ).values()
  );

  return deduped.map(({ previewUrl, originalName, storedName, subsectionKey, streamQuery }) => ({
    previewUrl,
    originalName,
    storedName,
    subsectionKey,
    streamQuery,
  }));
}

function mapDocsToRows(
  docs: UrnDocumentRecord[],
  sectionForm: string,
  subsection: string,
  ctx?: DocumentStreamContext | null,
): ReadOnlyUrnDocumentRow[] {
  const rows = docs
    .filter(
      (d) =>
        (!(d.documentForm || "").trim() || (d.documentForm || "").toLowerCase() === sectionForm.toLowerCase()) &&
        (d.documentFormSubsection || "").toLowerCase() === subsection.toLowerCase()
    )
    .map((d) => {
      const link = (d.documentLink || "").trim();
      const href = link ? resolveUploadFileUrl(link) : "";
      return {
        _id: (d._id || "").trim(),
        productDocumentId: d.productDocumentId ?? null,
        subsectionKey: (d.documentFormSubsection || subsection).toLowerCase(),
        previewUrl: href,
        originalName: d.documentOriginalName?.trim() || "—",
        storedName: (d.documentName || d.urnNo || "—").trim(),
        streamQuery: streamQueryForUrnDoc(d, ctx, sectionForm, {
          subsectionOverride: subsection,
        }),
      };
    });

  const deduped = Array.from(
    new Map(
      rows.map((row) => {
        const key = [
          row._id,
          String(row.productDocumentId ?? ""),
          row.subsectionKey,
          row.previewUrl,
          row.originalName,
          row.storedName,
        ].join("|");
        return [key, row] as const;
      })
    ).values()
  );

  return deduped.map(({ previewUrl, originalName, storedName, subsectionKey, streamQuery }) => ({
    previewUrl,
    originalName,
    storedName,
    subsectionKey,
    streamQuery,
  }));
}

function mapDocsToRowsBySubsections(
  docs: UrnDocumentRecord[],
  sectionForm: string,
  subsections: string[],
  ctx?: DocumentStreamContext | null,
): ReadOnlyUrnDocumentRow[] {
  const normalized = subsections.map((s) => s.toLowerCase());
  const merged = normalized.flatMap((sub) => mapDocsToRows(docs, sectionForm, sub, ctx));
  return Array.from(
    new Map(
      merged.map((row) => [
        `${row.subsectionKey}|${row.previewUrl}|${row.originalName}|${row.storedName}`,
        row,
      ] as const)
    ).values()
  );
}

/** Product performance test reports — includes renew alias subsection `product_performance`. */
function mapProductPerformanceTestReportDocRows(
  docs: UrnDocumentRecord[],
  ctx?: DocumentStreamContext | null,
): ReadOnlyUrnDocumentRow[] {
  const isPerformanceTestReportDoc = (d: UrnDocumentRecord): boolean => {
    const form = (d.documentForm || "").trim().toLowerCase();
    const sub = (d.documentFormSubsection || "").trim().toLowerCase();

    if (form && form !== "product_performance") return false;
    if (sub === "test_report_files" || sub === "product_performance") return true;
    if (!form && (sub === "test_report_files" || sub === "product_performance")) return true;
    if (form === "product_performance" && !sub) return true;
    return false;
  };

  const rows = docs
    .filter(isPerformanceTestReportDoc)
    .map((d) => {
      const link = (d.documentLink || "").trim();
      const href = link ? resolveUploadFileUrl(link) : "";
      return {
        productDocumentId: d.productDocumentId ?? null,
        subsectionKey: "test_report_files",
        previewUrl: href,
        originalName: d.documentOriginalName?.trim() || "\u2014",
        storedName: (d.documentName || d.urnNo || "\u2014").trim(),
        streamQuery: streamQueryForUrnDoc(d, ctx, "product_performance", {
          subsectionOverride: "test_report_files",
        }),
      };
    });

  return dedupeUrnDocRowsByStream(rows).map(
    ({ previewUrl, originalName, storedName, subsectionKey, streamQuery }) => ({
      previewUrl,
      originalName,
      storedName,
      subsectionKey,
      streamQuery,
    }),
  );
}

/**
 * Waste Management supporting files on the admin tab must match Quick View coverage:
 * some API rows omit `documentFormSubsection` or use legacy keys while still living on
 * `process_waste_management_documents`.
 */
function mapWasteManagementSupportingDocRows(
  docs: UrnDocumentRecord[],
  ctx?: DocumentStreamContext | null,
): ReadOnlyUrnDocumentRow[] {
  const isWasteManagementSupporting = (d: UrnDocumentRecord): boolean => {
    const form = (d.documentForm || "").trim().toLowerCase();
    const sub = (d.documentFormSubsection || "").trim().toLowerCase();

    if (form && form !== "process_waste_management") return false;

    if (sub === "wm_supporting_documents" || sub === "wm_supporting_document") return true;

    if (form === "process_waste_management") {
      if (!sub) return true;
      if (sub === "supporting_documents") return true;
    }

    if (!form && (sub === "wm_supporting_documents" || sub === "wm_supporting_document")) return true;

    return false;
  };

  const rows = docs
    .filter(isWasteManagementSupporting)
    .map((d) => {
      const link = (d.documentLink || "").trim();
      const href = link ? resolveMediaUrl(link) : "";
      const subsection = (d.documentFormSubsection || "wm_supporting_documents").toLowerCase();
      return {
        _id: (d._id || "").trim(),
        productDocumentId: d.productDocumentId ?? null,
        subsectionKey: subsection,
        previewUrl: href,
        originalName: d.documentOriginalName?.trim() || "—",
        storedName: (d.documentName || d.urnNo || "—").trim(),
        streamQuery: streamQueryForUrnDoc(d, ctx, "process_waste_management", {
          subsectionOverride: subsection,
        }),
      };
    });

  const deduped = Array.from(
    new Map(
      rows.map((row) => {
        const key = [
          row._id,
          String(row.productDocumentId ?? ""),
          row.subsectionKey,
          row.previewUrl,
          row.originalName,
          row.storedName,
        ].join("|");
        return [key, row] as const;
      })
    ).values()
  );

  return deduped.map(({ previewUrl, originalName, storedName, subsectionKey, streamQuery }) => ({
    previewUrl,
    originalName,
    storedName,
    subsectionKey,
    streamQuery,
  }));
}

const LCA_ASSESSMENT_SUBSECTIONS = new Set([
  "life_cycle_assesment_reports",
  "life_cycle_assessment_reports",
  "life_cycle_assessment_report",
  "lca_assessment_report",
  "lca_reports",
]);

const LCA_IMPLEMENTATION_SUBSECTIONS = new Set([
  "life_cycle_implementation_documents",
  "life_cycle_implementation_document",
  "life_cycle_supporting_documents",
  "supporting_documents",
]);

function isLifeCycleApproachDocumentForm(form: string): boolean {
  const f = form.trim().toLowerCase();
  return !f || f === "process_life_cycle_approach" || f === "life_cycle_approach";
}

/**
 * Life Cycle tab + Quick View: include rows when subsection is missing or legacy,
 * matching vendor coverage (API typo `assesment`, empty subsection on valid uploads).
 */
function mapLifeCycleApproachDocRows(
  docs: UrnDocumentRecord[],
  kind: "assessment" | "implementation",
  ctx?: DocumentStreamContext | null,
): ReadOnlyUrnDocumentRow[] {
  const targetSubs = kind === "assessment" ? LCA_ASSESSMENT_SUBSECTIONS : LCA_IMPLEMENTATION_SUBSECTIONS;
  const otherSubs = kind === "assessment" ? LCA_IMPLEMENTATION_SUBSECTIONS : LCA_ASSESSMENT_SUBSECTIONS;

  const rows = docs
    .filter((d) => {
      if (!isLifeCycleApproachDocumentForm(d.documentForm || "")) return false;
      const sub = (d.documentFormSubsection || "").trim().toLowerCase();
      if (targetSubs.has(sub)) return true;
      if (otherSubs.has(sub)) return false;
      return !sub;
    })
    .map((d) => {
      const link = (d.documentLink || "").trim();
      const href = link ? resolveUploadFileUrl(link) : "";
      const subsection = (d.documentFormSubsection || (kind === "assessment" ? "life_cycle_assesment_reports" : "life_cycle_implementation_documents")).toLowerCase();
      return {
        _id: (d._id || "").trim(),
        productDocumentId: d.productDocumentId ?? null,
        subsectionKey: subsection,
        previewUrl: href,
        originalName: d.documentOriginalName?.trim() || "\u2014",
        storedName: (d.documentName || d.urnNo || "\u2014").trim(),
        streamQuery: streamQueryForUrnDoc(d, ctx, "process_life_cycle_approach", {
          subsectionOverride: subsection,
          lifeCycleKind: kind,
        }),
      };
    });

  const deduped = Array.from(
    new Map(
      rows.map((row) => {
        const key = [
          row._id,
          String(row.productDocumentId ?? ""),
          row.subsectionKey,
          row.previewUrl,
          row.originalName,
          row.storedName,
        ].join("|");
        return [key, row] as const;
      })
    ).values()
  );

  return deduped.map(({ previewUrl, originalName, storedName, subsectionKey, streamQuery }) => ({
    previewUrl,
    originalName,
    storedName,
    subsectionKey,
    streamQuery,
  }));
}

function parseVisibleRawMaterialSteps(csv: string | undefined): number[] {
  if (!csv) return [...RAW_MATERIAL_STEP_IDS];
  const values = csv
    .split(",")
    .map((x) => Number(x.trim()))
    .filter((x) => Number.isInteger(x) && x >= 1 && x <= 15);
  const unique = Array.from(new Set(values));
  return unique.length > 0 ? unique : [...RAW_MATERIAL_STEP_IDS];
}

function pickDetailsText(rows: Array<Record<string, unknown>>): string {
  if (rows.length === 0) return "";
  const preferredKeys = [
    "details",
    "measuresImplemented",
    "awarenessAndEducation",
    "productsName",
    "productsTestReport",
    "location",
    "psc",
    "coc",
  ];
  for (const row of rows) {
    for (const key of preferredKeys) {
      const value = row[key];
      if (typeof value === "string" && value.trim()) return value.trim();
    }
  }
  for (const row of rows) {
    for (const [key, value] of Object.entries(row)) {
      if (
        typeof value === "string" &&
        value.trim() &&
        !["_id", "urnNo", "vendorId", "createdDate", "updatedDate", "__v", "unitName"].includes(key)
      ) {
        return value.trim();
      }
    }
  }
  return "";
}

function parseOptionalNumber(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "") {
    const n = Number(v);
    if (Number.isFinite(n)) return n;
  }
  return null;
}

function parseDateMs(v: unknown): number {
  if (typeof v !== "string" || !v.trim()) return 0;
  const ts = Date.parse(v);
  return Number.isFinite(ts) ? ts : 0;
}

/** Backend may send `feeType`, `paymentType`, or `feeTypeLabel`; amounts may be `totalAmount` or `quoteTotal`. */
function paymentRowCategoryText(p: ProductPaymentRow): string {
  const row = p as Record<string, unknown>;
  const parts = [row.feeType, row.paymentType, row.feeTypeLabel]
    .map((v) => (typeof v === "string" ? v : ""))
    .join(" ");
  return parts.toLowerCase();
}

function paymentRowTotal(p: ProductPaymentRow): number {
  const row = p as Record<string, unknown>;
  const direct =
    parseOptionalNumber(row.totalAmount) ?? parseOptionalNumber(row.quoteTotal);
  if (direct !== null) return direct;
  const q = parseOptionalNumber(row.quoteAmount) ?? parseOptionalNumber(row.quotedAmount);
  const gst = parseOptionalNumber(row.quoteGstAmount) ?? parseOptionalNumber(row.gstAmount) ?? 0;
  const tds = parseOptionalNumber(row.quoteTdsAmount) ?? parseOptionalNumber(row.tdsAmount) ?? 0;
  if (q !== null) return Math.max(0, q + gst - tds);
  return 0;
}

function normalizePaymentStatusCode(raw: unknown): number | null {
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  const s = String(raw ?? "").trim().toLowerCase();
  if (!s) return null;
  const asNum = Number(s);
  if (Number.isFinite(asNum) && s === String(asNum)) return asNum;
  if (s === "0" || s === "generated" || s === "created" || s === "draft") return 0;
  if (s === "1" || s === "pending" || s === "verification_pending" || s === "awaiting_verification") {
    return 1;
  }
  if (s === "2" || s === "approved" || s === "completed" || s === "paid" || s === "success") return 2;
  if (s === "3" || s === "rejected" || s === "cancelled" || s === "canceled" || s === "failed") {
    return 3;
  }
  return null;
}

function getPaymentRowStatus(p: ProductPaymentRow): number {
  const row = p as Record<string, unknown>;
  return (
    normalizePaymentStatusCode(row.paymentStatus) ??
    normalizePaymentStatusCode(row.payment_status) ??
    normalizePaymentStatusCode(row.payment_state) ??
    0
  );
}

function paymentRowHasSubmittedProof(row: Record<string, unknown>): boolean {
  const tds = row.tdsFile ?? row.tds_file;
  const hasTds =
    (typeof tds === "string" && tds.trim() !== "") ||
    (tds && typeof tds === "object" && Object.keys(tds as object).length > 0);
  return Boolean(
    String(row.paymentMode ?? row.payment_mode ?? "").trim() ||
      String(row.paymentReferenceNo ?? row.referenceNo ?? row.referenceNumber ?? row.payment_reference_no ?? "").trim() ||
      hasTds
  );
}

/** Admin Approve/Reject on Payment tab — not only when numeric status is exactly 1. */
function canShowPaymentApproveReject(
  p: ProductPaymentRow,
  kind: "registration" | "certification",
  urnStatus: number | null,
  allowPaymentActions: boolean
): boolean {
  if (!allowPaymentActions) return false;

  const row = p as Record<string, unknown>;
  const payStatus = getPaymentRowStatus(p);
  if (payStatus === 3) return false;

  if (kind === "registration" && urnStatus === URN_STATUS_APPROVE_REGISTRATION_FEES) {
    if (payStatus !== 2) return true;
  }
  if (kind === "certification" && urnStatus === URN_CERTIFICATION_FEE_PENDING_STATUS && payStatus !== 2) {
    return true;
  }

  if (payStatus === 2) return false;

  if (kind === "registration") {
    const vendorProposal = resolveVendorProposalApprovalStatus(p);
    if (vendorProposal === "rejected") return false;
    if (vendorProposal === "pending" && payStatus === 0 && !paymentRowHasSubmittedProof(row)) return false;
  }

  if (payStatus === 1) return true;
  if (payStatus === 0 && paymentRowHasSubmittedProof(row)) return true;

  return false;
}

/**
 * API sometimes repeats the same payment list in each product row.
 * Keep only unique payment records for UI rendering.
 */
function dedupePaymentRows(rows: ProductPaymentRow[]): ProductPaymentRow[] {
  const seen = new Set<string>();
  const unique: ProductPaymentRow[] = [];
  for (const item of rows) {
    const row = item as Record<string, unknown>;
    const keyParts = [
      String(row._id ?? ""),
      String(row.paymentId ?? ""),
      String(row.paymentType ?? row.feeType ?? row.feeTypeLabel ?? ""),
      String(row.paymentReferenceNo ?? row.referenceNo ?? row.referenceNumber ?? ""),
      String(row.quoteAmount ?? row.quotedAmount ?? ""),
      String(row.quoteTotal ?? row.totalAmount ?? ""),
      String(row.paymentStatus ?? row.status ?? ""),
      String(row.proposalFile ?? row.proposalFileDetails ?? row.proposalFileName ?? ""),
    ];
    const key = keyParts.join("|");
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(item);
  }
  return unique;
}

function paymentStatusPresentation(code: number): { label: string; className: string } {
  switch (code) {
    case 0:
      return {
        label: "Payment generated",
        className: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200",
      };
    case 1:
      return {
        label: "Verification pending",
        className: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200",
      };
    case 2:
      return {
        label: "Payment approved",
        className: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300",
      };
    case 3:
      return {
        label: "Payment rejected",
        className: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
      };
    default:
      return {
        label: `Status ${code}`,
        className: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
      };
  }
}

function formatMoneyDisplay(v: unknown): string {
  const n = parseOptionalNumber(v);
  if (n === null) return "—";
  return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function fileBasename(path: string): string {
  const s = path.trim();
  if (!s) return "";
  const parts = s.split(/[/\\]/);
  return parts[parts.length - 1] || s;
}

/** Prefer top-level `urnStatus` (timeline) when present; else first row `product_details.urnStatus` / `urnStatus`. */
function extractUrnStatus(items: ProductDetailsItem[], raw: unknown): number | null {
  const root = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : null;
  const fromRoot = root ? parseOptionalNumber(root.urnStatus) : null;
  if (fromRoot !== null) return fromRoot;
  const inner = root?.data;
  if (inner && typeof inner === "object" && !Array.isArray(inner)) {
    const n = parseOptionalNumber((inner as Record<string, unknown>).urnStatus);
    if (n !== null) return n;
  }
  for (const item of items) {
    const n = parseOptionalNumber(item.product_details?.urnStatus ?? item.urnStatus);
    if (n !== null) return n;
  }
  return null;
}

function toastPatchUrnError(e: unknown, fallback: string) {
  if (!axios.isAxiosError(e)) {
    toast.error(fallback);
    return;
  }
  const status = e.response?.status;
  const payload = e.response?.data as { message?: unknown } | undefined;
  const normalizedMessage =
    typeof payload?.message === "string"
      ? payload.message
      : Array.isArray(payload?.message)
        ? payload?.message.map((m) => String(m)).join(", ")
        : payload?.message != null
          ? String(payload.message)
          : "";
  const base = (normalizedMessage || e.message || fallback).trim();
  if (status === 403) {
    toast.error(
      `${base} Use an admin account (JWT roles admin or super_admin), or adjust API guards.`
    );
    return;
  }
  toast.error(base);
}

function reviewIndicatorToVisual(code: TabReviewStatusCode | null): UrnTabReviewVisual {
  if (code === 1) return "approved";
  if (code === 2) return "rejected";
  if (code === 0) return "pending";
  return "neutral";
}

function formatUrnFeeInr(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return "—";
  return `₹${amount.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function sumApprovedPaymentTotal(rows: ProductPaymentRow[]): number {
  return rows
    .filter((p) => getPaymentRowStatus(p) === 2)
    .reduce((sum, p) => sum + paymentRowTotal(p), 0);
}

export default function UrnProcessDetail({
  readOnly = false,
  listHref: listHrefProp,
  listLabel: listLabelProp,
}: UrnProcessDetailProps = {}) {
  const router = useRouter();
  const params = useParams();
  const listHref = listHrefProp ?? LIST_HREF;
  const listLabel = listLabelProp ?? "Un-certified Products List";
  const rawUrn = params?.urn;
  const urnId =
    typeof rawUrn === "string" ? decodeURIComponent(rawUrn) : Array.isArray(rawUrn) ? rawUrn[0] : undefined;

  const [activeTab, setActiveTab] = useState("quick-view");
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});
  const [urnStatus, setUrnStatus] = useState<number | null>(null);
  const [detailsItems, setDetailsItems] = useState<ProductDetailsItem[]>([]);
  const [detailsVisibleRawMaterialSteps, setDetailsVisibleRawMaterialSteps] = useState<number[]>([]);
  const [urnPatchLoading, setUrnPatchLoading] = useState(false);
  const [urnConfirm, setUrnConfirm] = useState<UrnConfirmRequest | null>(null);
  const urnConfirmResolveRef = useRef<((confirmed: boolean) => void) | null>(null);
  const [paymentRejectRemarksOpen, setPaymentRejectRemarksOpen] = useState(false);
  const [paymentRejectRemarksDraft, setPaymentRejectRemarksDraft] = useState("");
  const [paymentRejectRemarksError, setPaymentRejectRemarksError] = useState<string | null>(null);
  const paymentRejectResolveRef = useRef<((remarks: string | null) => void) | null>(null);
  const [processComments, setProcessComments] = useState<Record<string, unknown> | null>(null);
  const [processCommentsLoading, setProcessCommentsLoading] = useState(false);
  const [processCommentsSubmittingTab, setProcessCommentsSubmittingTab] = useState<string | null>(null);
  const [rawStepComments, setRawStepComments] = useState<
    Record<number, { commentHtml: string; technicalHtml: string; credits: string; maxCredits: string }>
  >({});
  const [rawStepSubmitting, setRawStepSubmitting] = useState<number | null>(null);
  const [activeRawStep, setActiveRawStep] = useState<number>(1);
  const [expandedUnitCards, setExpandedUnitCards] = useState<Record<string, boolean>>({});
  const [activityLogs, setActivityLogs] = useState<ActivityLogItem[]>([]);
  const [activityLogsLoading, setActivityLogsLoading] = useState(false);
  const [tabReviewData, setTabReviewData] = useState<UrnTabReviewResponse | null>(null);
  const [tabReviewLoading, setTabReviewLoading] = useState(false);
  const [tabReviewSubmitting, setTabReviewSubmitting] = useState<{
    lookupKey: string;
    decision: "approved" | "rejected";
  } | null>(null);
  const [tabReviewCommentErrors, setTabReviewCommentErrors] = useState<Record<string, string>>({});
  const [certSelectedProductIds, setCertSelectedProductIds] = useState<number[]>([]);
  const [certQuoteAmount, setCertQuoteAmount] = useState("");
  const [certPaymentSubmitting, setCertPaymentSubmitting] = useState(false);
  const [regQuoteAmount, setRegQuoteAmount] = useState("");
  const regQuoteAutoFilledRef = useRef(false);
  const [regProposalFile, setRegProposalFile] = useState<File | null>(null);
  const [regFormErrors, setRegFormErrors] = useState<{
    proposalFile?: string;
    quoteAmount?: string;
  }>({});
  const handleRegProposalFileInputChange = useCallback((e: ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0] ?? null;
    if (!picked) {
      setRegProposalFile(null);
      return;
    }
    const proposalError = getPaymentProposalFileError(picked);
    if (proposalError) {
      e.target.value = "";
      setRegProposalFile(null);
      setRegFormErrors((prev) => ({ ...prev, proposalFile: proposalError }));
      toast.error(proposalError);
      return;
    }
    setRegProposalFile(picked);
    setRegFormErrors((prev) => ({ ...prev, proposalFile: undefined }));
  }, []);
  const [regPaymentSubmitting, setRegPaymentSubmitting] = useState(false);
  const [registrationAssignSubmitted, setRegistrationAssignSubmitted] = useState(false);
  const [certificationAssignSubmitted, setCertificationAssignSubmitted] = useState(false);
  const [regReuploadLocked, setRegReuploadLocked] = useState(false);
  const [downloadAllZipLoading, setDownloadAllZipLoading] = useState(false);
  const [assessmentReportUploading, setAssessmentReportUploading] = useState(false);
  const [assessmentReportModalOpen, setAssessmentReportModalOpen] = useState(false);
  const invalidStatusRedirectedRef = useRef(false);
  const tabsScrollRef = useRef<HTMLDivElement | null>(null);
  const [canScrollTabsLeft, setCanScrollTabsLeft] = useState(false);
  const [canScrollTabsRight, setCanScrollTabsRight] = useState(false);
  const [addProductDrawerOpen, setAddProductDrawerOpen] = useState(false);
  const [addProductContext, setAddProductContext] = useState<AddProductToUrnContext | null>(null);
  const [addProductOpening, setAddProductOpening] = useState(false);
  const [addProductSubmitting, setAddProductSubmitting] = useState(false);
  const { can: canProductsAction } = useModuleActions("products");

  /** Sections collapsed by default; open only after the user expands them. */
  const isExpanded = (key: string) => expandedSections[key] === true;
  const toggleSection = (key: string) =>
    setExpandedSections((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  const toggleUnitCard = (key: string) => setExpandedUnitCards((prev) => ({ ...prev, [key]: !(prev[key] !== false) }));
  const isUnitCardExpanded = (key: string) => expandedUnitCards[key] !== false;

  const urnNumber = urnId || "URN-20260326162423";
  /** Breadcrumb / title: keep full URN exactly as in URL. */
  const displayUrn = urnNumber;
  const currentTabIndex = allTabs.findIndex((t) => t.value === activeTab);

  const urnForApi = typeof urnId === "string" && urnId.trim() ? urnId.trim() : null;
  const documentStreamContext = useMemo<DocumentStreamContext>(
    () => ({
      urnNo: urnForApi ?? "",
      processType: "initial",
    }),
    [urnForApi],
  );
  const PROCESS_COMMENTS_POLL_MS = 45_000;
  const ACTIVITY_LOG_POLL_MS = 60_000;

  const enrichDetailsWithPayments = useCallback(
    async (items: ProductDetailsItem[], urnNo: string): Promise<ProductDetailsItem[]> => {
      try {
        const fetchUrnPayments = async (withSearch: boolean) => {
          const { data } = await api.get<unknown>(POST_PAYMENTS_PATH, {
            params: withSearch ? { search: urnNo, limit: "100" } : { limit: "500" },
          });
          return filterPaymentsByUrn(parsePaymentsPayload(data), urnNo);
        };
        let urnPayments = await fetchUrnPayments(true);
        if (urnPayments.length === 0) {
          urnPayments = await fetchUrnPayments(false);
        }
        if (urnPayments.length === 0) return items;
        return mergePaymentsIntoDetailItems(items, urnPayments) as ProductDetailsItem[];
      } catch {
        return items;
      }
    },
    []
  );

  const loadProductDetails = useCallback(async () => {
    if (!urnForApi) {
      setUrnStatus(null);
      setDetailsItems([]);
      setDetailsVisibleRawMaterialSteps([]);
      return;
    }
    const paths = [...new Set([adminProductDetailsByUrnPath(urnForApi), productDetailsByUrnPath(urnForApi)])];

    for (const path of paths) {
      try {
        const { data } = await api.get<unknown>(path);
        const items = normalizeProductDetailsPayload(data) as ProductDetailsItem[];
        const status = extractUrnStatus(items, data);
        if (items.length > 0 || status !== null) {
          const withPayments = await enrichDetailsWithPayments(items, urnForApi);
          setDetailsItems(withPayments);
          setDetailsVisibleRawMaterialSteps(extractVisibleRawMaterialStepsFromDetailsPayload(data));
          setUrnStatus(status);
          return;
        }
      } catch {
        /* try next */
      }
    }

    const withPaymentsOnly = await enrichDetailsWithPayments([], urnForApi);
    if (withPaymentsOnly.some((item) => Array.isArray(item.payments) && item.payments.length > 0)) {
      setDetailsItems(withPaymentsOnly);
      setUrnStatus(extractUrnStatus(withPaymentsOnly, null));
      return;
    }

    setDetailsItems([]);
    setDetailsVisibleRawMaterialSteps([]);
    setUrnStatus(null);
    router.replace("/not-found");
  }, [urnForApi, enrichDetailsWithPayments, router]);

  const isUncertifiedFlow = listHref === LIST_HREF || listHref.includes("/un-certified");

  const handleOpenAddProductDrawer = useCallback(async () => {
    if (!urnForApi || addProductOpening) return;
    setAddProductOpening(true);
    try {
      const ctx = await getAddProductToUrnContext(urnForApi);
      if (!ctx.canAddProduct) {
        toast.error(ctx.blockReason?.trim() || "Cannot add a product to this URN.");
        return;
      }
      setAddProductContext(ctx);
      setAddProductDrawerOpen(true);
    } catch (e) {
      if (axios.isAxiosError(e)) {
        if (e.response?.status === 404) {
          toast.error(formatApiError(e) || "URN not found.");
          return;
        }
        toast.error(formatApiError(e));
        return;
      }
      toast.error("Could not load add-product context.");
    } finally {
      setAddProductOpening(false);
    }
  }, [urnForApi, addProductOpening]);

  const handleAddProductSubmit = useCallback(
    async (body: {
      productName: string;
      productDetails: string;
      plants: ProductRegistrationPlantPayload[];
    }) => {
      if (!urnForApi) throw new Error("URN is not available.");
      setAddProductSubmitting(true);
      try {
        const result = await addProductToUrn(urnForApi, body);
        setAddProductDrawerOpen(false);
        setAddProductContext(null);
        void loadProductDetails();
        return result;
      } catch (e) {
        if (isAddProductToUrnConflictError(e) && axios.isAxiosError(e)) {
          toast.error(formatApiError(e));
          void loadProductDetails();
          throw e;
        }
        if (axios.isAxiosError(e)) {
          toast.error(formatApiError(e));
          throw e;
        }
        toast.error("Could not add product to URN.");
        throw e;
      } finally {
        setAddProductSubmitting(false);
      }
    },
    [urnForApi, loadProductDetails]
  );

  const existingUrnProductNames = useMemo(
    () =>
      detailsItems
        .map((item) => String(item.product_details?.productName ?? "").trim())
        .filter((name) => name && name !== "-"),
    [detailsItems]
  );

  const loadProcessComments = useCallback(async (opts?: { signal?: AbortSignal; silent?: boolean }) => {
    if (!urnForApi) {
      setProcessComments(null);
      return;
    }
    if (!opts?.silent) setProcessCommentsLoading(true);
    try {
      const { data } = await api.get<unknown>(processCommentsGetByUrnPath(urnForApi), {
        signal: opts?.signal,
      });
      setProcessComments(extractProcessCommentsPayload(data));
    } catch {
      setProcessComments(null);
    } finally {
      if (!opts?.silent) setProcessCommentsLoading(false);
    }
  }, [urnForApi]);

  const loadActivityLogs = useCallback(async (opts?: { signal?: AbortSignal; silent?: boolean }) => {
    if (!urnForApi) {
      setActivityLogs([]);
      return;
    }
    if (!opts?.silent) setActivityLogsLoading(true);
    try {
      const { data } = await api.get<unknown>(activityLogGetByUrnPath(urnForApi), {
        signal: opts?.signal,
      });
      setActivityLogs(extractActivityLogsPayload(data));
    } catch {
      setActivityLogs([]);
    } finally {
      if (!opts?.silent) setActivityLogsLoading(false);
    }
  }, [urnForApi]);

  const loadTabReviews = useCallback(async () => {
    if (!urnForApi) {
      setTabReviewData(null);
      return;
    }
    setTabReviewLoading(true);
    try {
      const data = await fetchUrnTabReviews(urnForApi);
      setTabReviewData(data);
    } catch {
      setTabReviewData(null);
    } finally {
      setTabReviewLoading(false);
    }
  }, [urnForApi]);

  /** Load URN-scoped data once when the URN changes (avoid unstable callback → effect loops). */
  useEffect(() => {
    const controller = new AbortController();
    void loadProductDetails();
    void loadProcessComments({ signal: controller.signal });
    void loadActivityLogs({ signal: controller.signal });
    void loadTabReviews();
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional: only re-fetch when URN changes
  }, [urnForApi]);

  /** Lightweight background refresh only for comments/activity; pause when tab is hidden. */
  useEffect(() => {
    if (!urnForApi) return;
    let stopped = false;

    const pollComments = () => {
      if (stopped || document.visibilityState !== "visible") return;
      void loadProcessComments({ silent: true });
    };
    const pollActivity = () => {
      if (stopped || document.visibilityState !== "visible") return;
      void loadActivityLogs({ silent: true });
    };
    const commentsId = window.setInterval(pollComments, PROCESS_COMMENTS_POLL_MS);
    const activityId = window.setInterval(pollActivity, ACTIVITY_LOG_POLL_MS);
    const onVisibility = () => {
      if (document.visibilityState !== "visible") return;
      pollComments();
      pollActivity();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stopped = true;
      window.clearInterval(commentsId);
      window.clearInterval(activityId);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [urnForApi, loadActivityLogs, loadProcessComments]);

  /** If rows exist but `urnStatus` is omitted, assume `0` so the timeline and Approve work. */
  const effectiveUrnStatus = useMemo(() => {
    if (urnStatus !== null && Number.isFinite(urnStatus)) return urnStatus;
    if (detailsItems.length > 0) return 0;
    return null;
  }, [urnStatus, detailsItems.length]);

  const hasCertifiedProductOnUrn = useMemo(
    () =>
      detailsItems.some((item) => parseOptionalNumber(item.product_details?.productStatus) === 2),
    [detailsItems]
  );

  const isAdminFinalReviewStage = useMemo(
    () => effectiveUrnStatus != null && effectiveUrnStatus >= URN_SUBMIT_FINAL_REVIEW_STATUS,
    [effectiveUrnStatus]
  );

  /** Show final-review labels and credits for certified URNs or post–final-review workflow. */
  const showAdminReviewCreditsFields = isAdminFinalReviewStage || hasCertifiedProductOnUrn;
  const showAdminReviewTechnicalAdvisory = isAdminFinalReviewStage || hasCertifiedProductOnUrn;

  const workflowSteps = useMemo(() => getWorkflowStepsByUrnStatus(effectiveUrnStatus), [effectiveUrnStatus]);
  const currentWorkflowIndex = useMemo(
    () => milestoneIndexForUrnStatus(effectiveUrnStatus),
    [effectiveUrnStatus]
  );
  const workflowProgressWidth = useMemo(() => {
    const totalSegments = Math.max(workflowSteps.length - 1, 1);
    return `${(currentWorkflowIndex / totalSegments) * 100}%`;
  }, [currentWorkflowIndex, workflowSteps.length]);
  const areFormTabsEnabled = useMemo(() => {
    if (effectiveUrnStatus === null) return false;
    return effectiveUrnStatus === 4 || effectiveUrnStatus >= 6;
  }, [effectiveUrnStatus]);
  const isTabDisabled = useCallback(
    (tabValue: string) => RESTRICTED_FORM_TAB_VALUES.has(tabValue) && !areFormTabsEnabled,
    [areFormTabsEnabled]
  );

  const tabReviewStatusMap = useMemo(
    () => buildReviewStatusMap(tabReviewData?.reviews ?? []),
    [tabReviewData?.reviews]
  );

  const visibleRawMaterialStepsForReview = useMemo(() => {
    if (detailsVisibleRawMaterialSteps.length > 0) return detailsVisibleRawMaterialSteps;
    if (tabReviewData?.visibleRawMaterialSteps?.length) {
      return tabReviewData.visibleRawMaterialSteps;
    }
    return parseVisibleRawMaterialSteps(detailsItems[0]?.category?.category_raw_material_forms);
  }, [detailsVisibleRawMaterialSteps, tabReviewData?.visibleRawMaterialSteps, detailsItems]);

  const tabReviewQuickActions = useMemo(
    () => deriveQuickViewActions(tabReviewData?.summary),
    [tabReviewData?.summary]
  );


  const canReviewTabs = canShowUncertifiedAdminTabReviewActions(
    effectiveUrnStatus,
    tabReviewData?.canReview,
    readOnly
  );

  const tabReviewLockedHint = useMemo(() => {
    if (readOnly) return "View only";
    if (effectiveUrnStatus != null && effectiveUrnStatus >= URN_SUBMIT_FINAL_REVIEW_STATUS) {
      return "Section review closed — final review in progress";
    }
    if (effectiveUrnStatus !== URN_STATUS_ADMIN_REVIEW_PENDING) {
      return "Approve/reject unlocks at Admin Review Pending (status 4)";
    }
    return "Admin review (status 4)";
  }, [readOnly, effectiveUrnStatus]);

  const getMainTabReviewIndicator = useCallback(
    (tabValue: string): TabReviewStatusCode | null => {
      const processKey = ADMIN_PROCESS_TAB_KEYS.find((k) => k === tabValue);
      if (processKey) return getTabReviewStatus(tabReviewStatusMap, processKey, null);
      if (tabValue === "raw-materials") {
        return aggregateRawMaterialsTabStatus(tabReviewStatusMap, visibleRawMaterialStepsForReview);
      }
      return null;
    },
    [tabReviewStatusMap, visibleRawMaterialStepsForReview]
  );

  const showQuickActionPanel = detailsItems.length > 0;

  const canShowCertifiedUrnMergeAction = useMemo(() => {
    if (!readOnly) return false;
    if (effectiveUrnStatus === null) return false;
    // Renewal workflow statuses are separate from the initial flow.
    if (effectiveUrnStatus >= 12 && effectiveUrnStatus <= 17) return false;
    const hasCertified = detailsItems.some(
      (item) => parseOptionalNumber(item.product_details?.productStatus) === 2
    );
    if (!hasCertified) return false;
    return canProductsAction("update");
  }, [readOnly, effectiveUrnStatus, detailsItems, canProductsAction]);
  const updateTabsScrollButtons = useCallback(() => {
    const el = tabsScrollRef.current;
    if (!el) {
      setCanScrollTabsLeft(false);
      setCanScrollTabsRight(false);
      return;
    }
    const maxScrollLeft = Math.max(0, el.scrollWidth - el.clientWidth);
    setCanScrollTabsLeft(el.scrollLeft > 2);
    setCanScrollTabsRight(el.scrollLeft < maxScrollLeft - 2);
  }, []);

  const scrollTabsBy = (direction: "left" | "right") => {
    const el = tabsScrollRef.current;
    if (!el) return;
    el.scrollBy({ left: direction === "left" ? -220 : 220, behavior: "smooth" });
    window.setTimeout(updateTabsScrollButtons, 220);
  };

  useEffect(() => {
    updateTabsScrollButtons();
    const onResize = () => updateTabsScrollButtons();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [updateTabsScrollButtons, activeTab]);

  const shouldRedirectOutOfUncertifiedFlow = useMemo(() => {
    if (detailsItems.length === 0) return false;
    // Mixed URNs are valid in this view (e.g., some products submitted=1, some rejected=3).
    // Redirect only when no product remains in the un-certified flow.
    return detailsItems.every((item) => {
      const status = parseOptionalNumber(item.product_details?.productStatus);
      return status !== null && status !== 0 && status !== 1;
    });
  }, [detailsItems]);

  useEffect(() => {
    if (readOnly) {
      invalidStatusRedirectedRef.current = false;
      return;
    }
    if (!shouldRedirectOutOfUncertifiedFlow) {
      invalidStatusRedirectedRef.current = false;
      return;
    }
    if (invalidStatusRedirectedRef.current) return;
    invalidStatusRedirectedRef.current = true;
    toast.info("This product is no longer in the un-certified flow.");
    router.replace(LIST_HREF);
  }, [shouldRedirectOutOfUncertifiedFlow, router, readOnly]);
  useEffect(() => {
    if (isTabDisabled(activeTab)) {
      setActiveTab("quick-view");
    }
  }, [activeTab, isTabDisabled]);

  const partitionedPayments = useMemo(() => {
    const allRaw = detailsItems.flatMap((item) => (Array.isArray(item.payments) ? item.payments : []));
    const all = dedupePaymentRows(allRaw);
    const registration = all.filter((p) => paymentRowCategoryText(p).includes("registration"));
    const certification = all.filter((p) => paymentRowCategoryText(p).includes("certification"));
    return { all, registration, certification };
  }, [detailsItems]);

  useEffect(() => {
    setRegistrationAssignSubmitted(false);
    setCertificationAssignSubmitted(false);
    setRegReuploadLocked(false);
  }, [urnForApi]);

  useEffect(() => {
    if (partitionedPayments.registration.length > 0) {
      setRegistrationAssignSubmitted(true);
    }
  }, [partitionedPayments.registration.length]);

  useEffect(() => {
    if (partitionedPayments.certification.length > 0) {
      setCertificationAssignSubmitted(true);
    }
  }, [partitionedPayments.certification.length]);

  const firstCertificationPaymentForComments = partitionedPayments.certification[0];
  const adminProcessCommentsReadOnly = useMemo(() => {
    const certRow = firstCertificationPaymentForComments as Record<string, unknown> | undefined;
    return !canEditUncertifiedAdminProcessComments({
      readOnly,
      urnStatus: effectiveUrnStatus,
      certificationPaymentStatus: certRow ? getPaymentRowStatus(firstCertificationPaymentForComments) : null,
      certificationPaymentHasProof: certRow ? paymentRowHasSubmittedProof(certRow) : false,
    });
  }, [readOnly, effectiveUrnStatus, firstCertificationPaymentForComments]);

  const quickViewData = useMemo(() => {
    const first = detailsItems[0];
    const vendor = first?.vendor;
    const companyName =
      vendor?.companyName ||
      first?.manufacturer?.manufacturerName ||
      "-";
    const vendorDisplayName =
      companyName !== "-" ? companyName : vendor?.vendorName || "-";
    const categoryName =
      first?.category?.categoryName ||
      first?.category?.category_name ||
      first?.product_details?.categoryName ||
      first?.product_details?.category_name ||
      "-";

    const products = detailsItems.map((item) => {
      const statusCode = item.product_details?.productStatus;
      const urnStatusForProduct = item.product_details?.urnStatus ?? effectiveUrnStatus;
      const productStatusLabel = formatProductStatusLabel(statusCode, urnStatusForProduct);
      return {
        eoi: item.product_details?.eoiNo || "-",
        product: item.product_details?.productName || "-",
        units:
          typeof item.product_details?.plantCount === "number"
            ? item.product_details.plantCount
            : Array.isArray(item.plants)
              ? item.plants.length
              : 0,
        status: productStatusLabel,
      };
    });

    const registrationFees = partitionedPayments.registration.reduce((sum, p) => sum + paymentRowTotal(p), 0);
    const certificationFees = partitionedPayments.certification.reduce((sum, p) => sum + paymentRowTotal(p), 0);
    const plants = dedupeUrnManufacturingPlants(
      detailsItems.flatMap((item) => {
        const eoiNo = String(item.product_details?.eoiNo ?? "").trim() || "-";
        const productName = String(item.product_details?.productName ?? "").trim() || "-";
        return (Array.isArray(item.plants) ? item.plants : []).map((plant) => {
          const row = plant as Record<string, unknown>;
          const plantName =
            typeof plant.plantName === "string" && plant.plantName.trim()
              ? plant.plantName.trim()
              : typeof row.unitName === "string"
                ? row.unitName.trim()
                : typeof row.name === "string"
                  ? row.name.trim()
                  : "";
          const plantLocation =
            typeof plant.plantLocation === "string" && plant.plantLocation.trim()
              ? plant.plantLocation.trim()
              : typeof row.location === "string"
                ? row.location.trim()
                : typeof row.city === "string"
                  ? row.city.trim()
                  : "";
          return {
            eoiNo: String(plant.eoiNo ?? row.eoi_no ?? "").trim() || eoiNo,
            productName,
            plantName: plantName || undefined,
            plantLocation: plantLocation || undefined,
          };
        });
      }),
    );

    const manufacturingUnitRows = plants;

    return {
      companyName,
      vendorName: vendorDisplayName,
      categoryName,
      productCount: products.length,
      registrationFees,
      certificationFees,
      products,
      plants,
      manufacturingUnitRows,
      contact: vendor?.contactPersonName || "-",
      email: vendor?.email || "-",
      phone: vendor?.phone || "-",
    };
  }, [detailsItems, partitionedPayments]);

  const urnProductLookup = useMemo(
    () =>
      buildUrnProductLookup(
        detailsItems as Array<{ product_details?: Record<string, unknown> | null }>
      ),
    [detailsItems]
  );

  const certProductOptions = useMemo(
    () =>
      buildCertifiableProductOptions(
        detailsItems as Array<{ product_details?: Record<string, unknown> | null }>
      ),
    [detailsItems]
  );

  const certSelectAllChecked =
    certProductOptions.length > 0 && certSelectedProductIds.length === certProductOptions.length;

  const regAutoGstTds = useMemo(
    () => computeAutoGstTdsFromQuote(regQuoteAmount),
    [regQuoteAmount]
  );
  const certAutoGstTds = useMemo(
    () => computeAutoGstTdsFromQuote(certQuoteAmount),
    [certQuoteAmount]
  );

  const certificationFormTotal = useMemo(
    () =>
      computeRegistrationFormTotal(
        certQuoteAmount,
        certAutoGstTds.gst,
        certAutoGstTds.tds
      ),
    [certQuoteAmount, certAutoGstTds]
  );
  const registrationFormTotal = useMemo(
    () =>
      computeRegistrationFormTotal(
        regQuoteAmount,
        regAutoGstTds.gst,
        regAutoGstTds.tds
      ),
    [regQuoteAmount, regAutoGstTds]
  );
  const isRegistrationFormValid =
    !!regProposalFile &&
    isValidMoneyInput(regQuoteAmount) &&
    parseMoneyInput(regQuoteAmount) > 0 &&
    isValidMoneyInput(regAutoGstTds.gst) &&
    parseMoneyInput(regAutoGstTds.gst) >= 0 &&
    isValidMoneyInput(regAutoGstTds.tds) &&
    parseMoneyInput(regAutoGstTds.tds) >= 0 &&
    registrationFormTotal > 0;
  const isCertificationFormValid =
    certSelectedProductIds.length > 0 &&
    isValidMoneyInput(certQuoteAmount) &&
    parseMoneyInput(certQuoteAmount) > 0 &&
    isValidMoneyInput(certAutoGstTds.gst) &&
    parseMoneyInput(certAutoGstTds.gst) >= 0 &&
    isValidMoneyInput(certAutoGstTds.tds) &&
    parseMoneyInput(certAutoGstTds.tds) >= 0 &&
    certificationFormTotal > 0;

  const certificationPaymentExists = partitionedPayments.certification.length > 0;
  const canAddProductToUrn =
    !readOnly &&
    isUncertifiedFlow &&
    !certificationPaymentExists &&
    (canProductsAction("add") || canProductsAction("update"));
  const firstCertificationPayment = partitionedPayments.certification[0];
  const certificationPaymentApproved =
    !!firstCertificationPayment && getPaymentRowStatus(firstCertificationPayment) === 2;
  const assessmentReportUploadAllowed = canUploadUrnAssessmentReport(effectiveUrnStatus);
  const assessmentReportDocument = useMemo(
    () => findUrnAssessmentReportDocument(detailsItems as unknown[]),
    [detailsItems]
  );
  const registrationPaymentExists = partitionedPayments.registration.length > 0;
  const showRegistrationAssignForm =
    !registrationPaymentExists &&
    !registrationAssignSubmitted &&
    effectiveUrnStatus !== null &&
    effectiveUrnStatus === URN_STATUS_REGISTRATION_PENDING;
  const showCertificationAssignForm =
    !certificationPaymentExists &&
    !certificationAssignSubmitted &&
    effectiveUrnStatus !== null &&
    effectiveUrnStatus >= URN_ASSIGN_CERTIFICATION_STATUS;

  const certificationVendorId = useMemo(
    () =>
      resolveUrnPaymentVendorId(
        detailsItems,
        partitionedPayments.registration
      ),
    [detailsItems, partitionedPayments.registration]
  );

  useEffect(() => {
    setCertSelectedProductIds((prev) =>
      prev.filter((id) => certProductOptions.some((p) => p.productId === id))
    );
  }, [certProductOptions]);

  const productDesignBundle = useMemo(() => {
    const primaryRows: NonNullable<ProductDetailsItem["product_design"]>[] = [];
    const documents: NonNullable<ProductDetailsItem["product_design_documents"]> = [];
    const measures: NonNullable<ProductDetailsItem["product_design_measures"]> = [];
    let comments: Record<string, unknown> | null | undefined = null;

    for (const item of detailsItems) {
      if (item.product_design) primaryRows.push(item.product_design);
      if (Array.isArray(item.product_design_documents)) documents.push(...item.product_design_documents);
      if (Array.isArray(item.product_design_measures)) measures.push(...item.product_design_measures);
      if (item.process_comments != null && comments == null) {
        comments = item.process_comments as Record<string, unknown>;
      }
    }

    const primaryUnique = Array.from(
      new Map(
        primaryRows.map((row) => {
          const key = [
            String(row._id ?? ""),
            String(row.productDesignId ?? ""),
            String(row.urnNo ?? ""),
            String(row.statergies ?? row.strategies ?? ""),
          ].join("|");
          return [key, row] as const;
        })
      ).values()
    );

    const primary =
      [...primaryUnique].sort((a, b) => {
        const byUpdated = parseDateMs(b.updatedDate) - parseDateMs(a.updatedDate);
        if (byUpdated !== 0) return byUpdated;
        const byCreated = parseDateMs(b.createdDate) - parseDateMs(a.createdDate);
        if (byCreated !== 0) return byCreated;
        return (b.productDesignId ?? 0) - (a.productDesignId ?? 0);
      })[0] ?? null;

    const dedupedDocuments = Array.from(
      new Map(
        documents.map((doc) => {
          const key = [
            String(doc._id ?? ""),
            String(doc.productDocumentId ?? ""),
            String(doc.documentForm ?? ""),
            String(doc.documentFormSubsection ?? ""),
            String(doc.formPrimaryId ?? ""),
            String(doc.documentLink ?? ""),
            String(doc.documentName ?? ""),
          ].join("|");
          return [key, doc] as const;
        })
      ).values()
    );

    const dedupedMeasures = Array.from(
      new Map(
        measures.map((measure) => {
          const key = [
            String(measure._id ?? ""),
            String(measure.productDesignMeasureId ?? ""),
            String(measure.productDesignId ?? ""),
            String(measure.measures ?? ""),
            String(measure.benefits ?? ""),
          ].join("|");
          return [key, measure] as const;
        })
      ).values()
    );

    return { primary, documents: dedupedDocuments, measures: dedupedMeasures, comments };
  }, [detailsItems]);

  const processBundles = useMemo(() => {
    let productPerformance: ProductDetailsItem["product_performance"] | null = null;
    const processManufacturingCandidates: NonNullable<ProductDetailsItem["process_manufacturing"]>[] = [];
    let processWasteManagement: ProductDetailsItem["process_waste_management"] | null = null;
    let processLifeCycleApproach: ProductDetailsItem["process_life_cycle_approach"] | null = null;
    let processProductStewardship: ProductDetailsItem["process_product_stewardship"] | null = null;
    let processInnovation: ProductDetailsItem["process_innovation"] | null = null;
    const productPerformanceDocs: UrnDocumentRecord[] = [];
    const rawHazardousRows: NonNullable<ProductDetailsItem["raw_materials_hazardous_products"]> = [];
    const rawHazardousDocs: UrnDocumentRecord[] = [];
    const processManufacturingDocs: UrnDocumentRecord[] = [];
    const processManufacturingUnits: NonNullable<ProductDetailsItem["process_mp_manufacturing_units"]> = [];
    const processWasteManagementDocs: UrnDocumentRecord[] = [];
    const processWasteManagementUnits: NonNullable<ProductDetailsItem["process_wm_manufacturing_units"]> = [];
    const processLifeCycleDocs: UrnDocumentRecord[] = [];
    const processProductStewardshipDocs: UrnDocumentRecord[] = [];
    const processInnovationDocs: UrnDocumentRecord[] = [];
    const rawMaterialsData: Record<string, Array<Record<string, unknown>>> = {};
    const rawMaterialsDocs: UrnDocumentRecord[] = [];
    let comments: Record<string, unknown> | null | undefined = null;

    const readArray = (value: unknown): Array<Record<string, unknown>> => {
      if (Array.isArray(value)) return value as Array<Record<string, unknown>>;
      if (value && typeof value === "object") return [value as Record<string, unknown>];
      return [];
    };

    for (const item of detailsItems) {
      if (item.product_performance && !productPerformance) productPerformance = item.product_performance;
      if (item.process_manufacturing) processManufacturingCandidates.push(item.process_manufacturing);
      if (item.process_waste_management && !processWasteManagement) processWasteManagement = item.process_waste_management;
      if (item.process_life_cycle_approach && !processLifeCycleApproach) processLifeCycleApproach = item.process_life_cycle_approach;
      if (item.process_product_stewardship && !processProductStewardship) processProductStewardship = item.process_product_stewardship;
      if (item.process_innovation && !processInnovation) processInnovation = item.process_innovation;
      if (Array.isArray(item.product_performance_documents)) productPerformanceDocs.push(...item.product_performance_documents);
      if (Array.isArray(item.raw_materials_hazardous_products)) rawHazardousRows.push(...item.raw_materials_hazardous_products);
      if (Array.isArray(item.raw_materials_hazardous_products_documents)) rawHazardousDocs.push(...item.raw_materials_hazardous_products_documents);
      if (Array.isArray(item.process_manufacturing_documents)) processManufacturingDocs.push(...item.process_manufacturing_documents);
      if (Array.isArray(item.process_waste_management_documents)) processWasteManagementDocs.push(...item.process_waste_management_documents);
      const rec = item as Record<string, unknown>;
      processManufacturingUnits.push(
        ...(readArray(item.process_mp_manufacturing_units) as NonNullable<ProductDetailsItem["process_mp_manufacturing_units"]>),
        ...(readArray(rec.process_renew_mp_manufacturing_units) as NonNullable<ProductDetailsItem["process_mp_manufacturing_units"]>),
        ...(readArray(rec.processMpManufacturingUnits) as NonNullable<ProductDetailsItem["process_mp_manufacturing_units"]>),
        ...(readArray(rec.processRenewMpManufacturingUnits) as NonNullable<ProductDetailsItem["process_mp_manufacturing_units"]>)
      );
      processWasteManagementUnits.push(
        ...(readArray(item.process_wm_manufacturing_units) as NonNullable<ProductDetailsItem["process_wm_manufacturing_units"]>),
        ...(readArray(rec.process_renew_wm_manufacturing_units) as NonNullable<ProductDetailsItem["process_wm_manufacturing_units"]>),
        ...(readArray(rec.processWmManufacturingUnits) as NonNullable<ProductDetailsItem["process_wm_manufacturing_units"]>),
        ...(readArray(rec.processRenewWmManufacturingUnits) as NonNullable<ProductDetailsItem["process_wm_manufacturing_units"]>)
      );
      if (Array.isArray(item.process_life_cycle_approach_documents)) {
        processLifeCycleDocs.push(...item.process_life_cycle_approach_documents);
      }
      if (Array.isArray(item.all_urn_product_documents)) {
        for (const doc of item.all_urn_product_documents) {
          if (isLifeCycleApproachDocumentForm(doc.documentForm || "")) {
            processLifeCycleDocs.push(doc);
          }
        }
      }
      if (Array.isArray(item.process_product_stewardship_documents)) processProductStewardshipDocs.push(...item.process_product_stewardship_documents);
      if (Array.isArray(item.process_innovation_documents)) processInnovationDocs.push(...item.process_innovation_documents);
      for (const [key, value] of Object.entries(item as Record<string, unknown>)) {
        if (key.startsWith("raw_materials_") && key.endsWith("_documents")) {
          if (Array.isArray(value)) rawMaterialsDocs.push(...(value as UrnDocumentRecord[]));
          continue;
        }
        appendRawMaterialsPayloadValue(rawMaterialsData, key, value);
      }
      if (item.process_comments != null && comments == null) comments = item.process_comments;
    }

    return {
      productPerformance,
      productPerformanceDocs,
      rawHazardousRows,
      rawHazardousDocs,
      processManufacturing: pickLatestProcessManufacturing(
        processManufacturingCandidates as Parameters<typeof pickLatestProcessManufacturing>[0]
      ) as ProductDetailsItem["process_manufacturing"] | null,
      processManufacturingDocs: dedupeManufacturingDocuments(processManufacturingDocs),
      processManufacturingUnits: dedupeManufacturingUnits(processManufacturingUnits),
      processWasteManagement,
      processWasteManagementDocs: dedupeUrnDocumentRecords(processWasteManagementDocs),
      processWasteManagementUnits: dedupeManufacturingUnits(processWasteManagementUnits),
      processLifeCycleApproach,
      processLifeCycleDocs: dedupeUrnDocumentRecords(processLifeCycleDocs),
      processProductStewardship,
      processProductStewardshipDocs,
      processInnovation,
      processInnovationDocs,
      rawMaterialsData,
      rawMaterialsDocs,
      comments,
    };
  }, [detailsItems]);

  const allCertificationDocuments = useMemo(() => {
    const paymentFiles = buildPaymentFileInputs(
      partitionedPayments.all.map((p) => p as Record<string, unknown>)
    );
    const collected = collectUrnCertificationDocuments(
      detailsItems as Array<Record<string, unknown>>,
      paymentFiles,
      {
        productDesign: productDesignBundle.documents,
        productPerformance: processBundles.productPerformanceDocs,
        rawHazardous: processBundles.rawHazardousDocs,
        rawMaterials: processBundles.rawMaterialsDocs,
        processManufacturing: processBundles.processManufacturingDocs,
        processWasteManagement: processBundles.processWasteManagementDocs,
        processLifeCycle: processBundles.processLifeCycleDocs,
        processProductStewardship: processBundles.processProductStewardshipDocs,
        processInnovation: processBundles.processInnovationDocs,
      },
      documentStreamContext,
    );
    return sortCertificationDocumentsForQuickView(
      filterCertificationDocumentsForAdminQuickView(collected, effectiveUrnStatus),
    );
  }, [
    detailsItems,
    partitionedPayments.all,
    productDesignBundle.documents,
    processBundles,
    documentStreamContext,
    effectiveUrnStatus,
  ]);

  const quickViewAllDocumentRows = useMemo<ReadOnlyUrnAllDocumentsRow[]>(
    () =>
      allCertificationDocuments.map((doc) => ({
        sectionLabel: doc.sectionLabel,
        subsectionLabel: doc.subsectionLabel,
        eoiNo: doc.eoiNo,
        previewUrl: doc.previewUrl,
        originalName: doc.originalName,
        storedName: doc.storedName,
        streamQuery: doc.streamQuery ?? null,
      })),
    [allCertificationDocuments]
  );

  const urnDetailsStats = useMemo((): UrnDetailsStatItem[] => {
    const summary = tabReviewData?.summary;
    const totalRequired = summary?.totalRequired ?? 0;
    const decided = (summary?.approved ?? 0) + (summary?.rejected ?? 0);
    const progressPct =
      totalRequired > 0
        ? Math.round((decided / totalRequired) * 100)
        : Math.round((currentWorkflowIndex / Math.max(workflowSteps.length - 1, 1)) * 100);
    const totalFees = quickViewData.registrationFees + quickViewData.certificationFees;
    const receivedTotal = sumApprovedPaymentTotal(partitionedPayments.all);
    const docCount = allCertificationDocuments.length;

    return [
      {
        label: "Progress",
        value: `${progressPct}%`,
        sub:
          totalRequired > 0
            ? `${decided}/${totalRequired} sections`
            : `Step ${currentWorkflowIndex + 1} of ${workflowSteps.length}`,
        icon: CheckCircle2,
        iconClassName: "text-[#15803d]",
        iconBgClassName: "bg-emerald-50 dark:bg-emerald-950/50",
      },
      {
        label: "Approved",
        value: String(summary?.approved ?? 0),
        sub: "Sections signed off",
        icon: Award,
        iconClassName: "text-[#15803d]",
        iconBgClassName: "bg-emerald-50 dark:bg-emerald-950/50",
      },
      {
        label: "Downloads",
        value: String(docCount),
        sub: docCount === 1 ? "Document available" : "Documents available",
        icon: Download,
        iconClassName: "text-blue-600 dark:text-blue-400",
        iconBgClassName: "bg-blue-50 dark:bg-blue-950/40",
      },
      {
        label: "Total Payment",
        value: formatInrCompact(totalFees),
        sub:
          receivedTotal > 0
            ? `${formatInrCompact(receivedTotal)} received`
            : `Reg ${formatUrnFeeInr(quickViewData.registrationFees)} · Cert ${formatUrnFeeInr(quickViewData.certificationFees)}`,
        icon: CreditCard,
        iconClassName: "text-amber-600 dark:text-amber-400",
        iconBgClassName: "bg-amber-50 dark:bg-amber-950/40",
      },
    ];
  }, [
    tabReviewData?.summary,
    currentWorkflowIndex,
    workflowSteps.length,
    quickViewData.registrationFees,
    quickViewData.certificationFees,
    allCertificationDocuments.length,
    partitionedPayments.all,
  ]);

  const sidebarTabs = useMemo((): UrnSidebarTabMeta[] => {
    return allTabs.map((tab, i) => {
      const reviewIndicator = getMainTabReviewIndicator(tab.value);
      return {
        ...tab,
        reviewVisual:
          tab.value === "quick-view" && reviewIndicator === null
            ? "neutral"
            : reviewIndicatorToVisual(reviewIndicator),
        workflowComplete: i > 0 && i < currentTabIndex && reviewIndicator === 1,
        disabled: isTabDisabled(tab.value),
      };
    });
  }, [getMainTabReviewIndicator, currentTabIndex, isTabDisabled]);

  const activeTabMeta = useMemo(
    () => allTabs.find((t) => t.value === activeTab) ?? allTabs[0],
    [activeTab]
  );

  const activeTabReviewVisual = useMemo((): UrnTabReviewVisual => {
    if (activeTab === "quick-view") return "neutral";
    return reviewIndicatorToVisual(getMainTabReviewIndicator(activeTab));
  }, [activeTab, getMainTabReviewIndicator]);

  const handleDownloadAllDocumentsZip = useCallback(async () => {
    if (downloadAllZipLoading) return;
    if (allCertificationDocuments.length === 0) {
      toast.info("No documents available to download.");
      return;
    }
    setDownloadAllZipLoading(true);
    try {
      const zipName = (urnForApi || displayUrn || "urn-documents").replace(/[^\w.-]+/g, "_");
      const { added, failed } = await downloadUrnDocumentsAsZip(allCertificationDocuments, zipName);
      if (failed > 0) {
        toast.success(`Downloaded ${added} file(s). ${failed} could not be included in the ZIP.`);
      } else {
        toast.success(`Downloaded ${added} file(s) as ZIP.`);
      }
    } catch (err) {
      if (axios.isAxiosError(err)) toast.error(formatApiError(err));
      else toast.error(err instanceof Error ? err.message : "Could not download documents.");
    } finally {
      setDownloadAllZipLoading(false);
    }
  }, [allCertificationDocuments, downloadAllZipLoading, urnForApi, displayUrn]);

  const productDesignMeasureRows = useMemo(() => {
    const fromMeasures = productDesignBundle.measures
      .map((x) => ({
        measures: String(x.measures ?? "").trim(),
        benefits: String(x.benefits ?? "").trim(),
      }))
      .filter((row) => row.measures || row.benefits);
    if (fromMeasures.length > 0) return fromMeasures;

    const fromDesign = productDesignBundle.primary?.measuresAndBenefits ?? [];
    return fromDesign
      .map((x) => ({
        measures: String(x.measuresImplemented ?? "").trim(),
        benefits: String(x.benefitsAchieved ?? "").trim(),
      }))
      .filter((row) => row.measures || row.benefits);
  }, [productDesignBundle]);

  const productPerformanceTestReportRows = useMemo(
    () => extractProductPerformanceTestReportsFromDetailsItems(detailsItems),
    [detailsItems],
  );

  const hazardousDetailsText = useMemo(
    () => extractHazardousDetailsFromDetailsItems(detailsItems),
    [detailsItems],
  );

  useEffect(() => {
    const source = processComments ?? processBundles.comments ?? productDesignBundle.comments ?? {};
    const next: Record<number, { commentHtml: string; technicalHtml: string; credits: string; maxCredits: string }> =
      {};
    for (const stepId of RAW_MATERIAL_STEP_IDS) {
      const field = rawMaterialCommentField(stepId);
      const existing = parseSectionComment(source[field]);
      next[stepId] = {
        commentHtml: existing.commentHtml,
        technicalHtml: existing.technicalHtml,
        credits: existing.credits,
        maxCredits: existing.maxCredits,
      };
    }
    setRawStepComments(next);
  }, [processComments, processBundles.comments, productDesignBundle.comments, urnForApi]);

  useEffect(() => {
    const visible = visibleRawMaterialStepsForReview;
    if (visible.length > 0 && !visible.includes(activeRawStep)) {
      setActiveRawStep(visible[0]);
    }
  }, [visibleRawMaterialStepsForReview, activeRawStep]);

  const renderAdminReview = (tabKey: string, suffix: string) => {
    const fieldKey = COMMENT_FIELD_BY_TAB[tabKey];
    const source = processComments ?? processBundles.comments ?? productDesignBundle.comments ?? {};
    const rawExisting =
      fieldKey && source[fieldKey] != null
        ? source[fieldKey]
        : tabKey === "manufacturing-process"
          ? source.manufacturingProcess ?? source.manfacturingProcess
          : "";
    const existing = parseSectionComment(rawExisting);
    if (
      readOnly &&
      !hasMeaningfulAdminSectionReviewContent(existing, {
        includeCredits: showAdminReviewCreditsFields,
      })
    ) {
      return null;
    }
    const submitting = processCommentsLoading || processCommentsSubmittingTab === tabKey;
    const scrollLongCommentPanels = tabKey === "manufacturing-process" || tabKey === "waste-management";
    const commentsKey = `admin-comments-${tabKey}`;
    return (
      <div className={urnDetailsTheme.processSectionCard}>
        <SectionHeader
          title="Admin comments"
          expanded={isExpanded(commentsKey)}
          onToggle={() => toggleSection(commentsKey)}
        />
        {isExpanded(commentsKey) ? (
          <div className="space-y-4 border-t border-border-subtle p-4">
            <AdminRichReviewSection
              embedded
              dataKey={`${urnForApi ?? ""}-${suffix}`}
              initialCommentHtml={existing.commentHtml}
              initialTechnicalHtml={existing.technicalHtml}
              initialCredits={existing.credits}
              initialMaxCredits={existing.maxCredits}
              submitting={submitting}
              readOnly={adminProcessCommentsReadOnly}
              showTechnicalAdvisory={showAdminReviewTechnicalAdvisory}
              showCreditsFields={showAdminReviewCreditsFields}
              primaryLabel={showAdminReviewCreditsFields ? "Final Review" : "Comment"}
              secondaryLabel={showAdminReviewCreditsFields ? "Technical Review" : "Technical Advise"}
              submitLabel={showAdminReviewCreditsFields ? "Submit Final Review" : "Submit"}
              scrollLongCommentPanels={scrollLongCommentPanels}
              commentError={tabReviewCommentErrors[reviewLookupKey(tabKey, null)] ?? null}
              onCommentChange={() =>
                setTabReviewCommentErrors((prev) => {
                  const key = reviewLookupKey(tabKey, null);
                  if (!prev[key]) return prev;
                  const next = { ...prev };
                  delete next[key];
                  return next;
                })
              }
              onSubmit={async ({ commentHtml, technicalHtml, credits, maxCredits }) => {
          if (adminProcessCommentsReadOnly) return;
          if (!urnForApi || !fieldKey) {
            toast.error("Missing URN or section mapping.");
            return;
          }
          const packed = buildSectionCommentPayload(
            commentHtml,
            technicalHtml,
            showAdminReviewCreditsFields ? { credits, maxCredits } : undefined
          );
          setProcessCommentsSubmittingTab(tabKey);
          try {
            await api.post(PROCESS_COMMENTS_POST_PATH, { urnNo: urnForApi, [fieldKey]: packed });
            toast.success("Comment submitted.");
            await loadProcessComments();
          } catch (e) {
            if (axios.isAxiosError(e)) toast.error(formatApiError(e));
            else toast.error("Failed to submit comment.");
          } finally {
            setProcessCommentsSubmittingTab(null);
          }
        }}
            />
          </div>
        ) : null}
      </div>
    );
  };

  const processCommentsSource = useMemo(
    () => processComments ?? processBundles.comments ?? productDesignBundle.comments ?? {},
    [processComments, processBundles.comments, productDesignBundle.comments]
  );

  const getAdminCommentPlainText = useCallback(
    (tabKey: string, stepId?: number): string => {
      if (tabKey === "raw-materials" && stepId != null) {
        const field = rawMaterialCommentField(stepId);
        const saved = parseSectionComment(processCommentsSource[field]);
        const fromSaved = stripHtmlToPlainText(saved.commentHtml);
        if (fromSaved) return fromSaved;
        return stripHtmlToPlainText(rawStepComments[stepId]?.commentHtml ?? "").trim();
      }
      const fieldKey = COMMENT_FIELD_BY_TAB[tabKey];
      const rawExisting =
        fieldKey && processCommentsSource[fieldKey] != null
          ? processCommentsSource[fieldKey]
          : tabKey === "manufacturing-process"
            ? processCommentsSource.manufacturingProcess ?? processCommentsSource.manfacturingProcess
            : "";
      return stripHtmlToPlainText(parseSectionComment(rawExisting).commentHtml);
    },
    [processCommentsSource, rawStepComments]
  );

  const ensureRawMaterialCommentSaved = async (stepId: number): Promise<boolean> => {
    if (adminProcessCommentsReadOnly || !urnForApi) return false;
    const field = rawMaterialCommentField(stepId);
    if (hasMeaningfulAdminComment(processCommentsSource[field])) return true;
    const draft = rawStepComments[stepId] ?? {
      commentHtml: "",
      technicalHtml: "",
      credits: "",
      maxCredits: "",
    };
    if (!stripHtmlToPlainText(draft.commentHtml).trim()) return false;
    try {
      await api.post(PROCESS_COMMENTS_POST_PATH, {
        urnNo: urnForApi,
        [field]: buildSectionCommentPayload(
          draft.commentHtml,
          draft.technicalHtml,
          showAdminReviewCreditsFields
            ? { credits: draft.credits, maxCredits: draft.maxCredits }
            : undefined
        ),
      });
      await loadProcessComments();
      return true;
    } catch (e) {
      if (axios.isAxiosError(e)) toast.error(formatApiError(e));
      else toast.error("Failed to save admin comment.");
      return false;
    }
  };

  const handleTabReviewDecision = async (
    tabKey: string,
    stepId: number | undefined,
    decision: "approved" | "rejected"
  ) => {
    if (!urnForApi) {
      toast.error("Missing URN in the URL.");
      return;
    }
    const commentErrorKey = reviewLookupKey(tabKey, stepId ?? null);
    if (decision === "approved") {
      setTabReviewCommentErrors((prev) => {
        if (!prev[commentErrorKey]) return prev;
        const next = { ...prev };
        delete next[commentErrorKey];
        return next;
      });
    }
    let rejectionRemarks: string | null = null;
    if (decision === "rejected") {
      if (tabKey === "raw-materials" && stepId != null) {
        const saved = await ensureRawMaterialCommentSaved(stepId);
        if (!saved) {
          setActiveRawStep(stepId);
          setExpandedSections((prev) => ({
            ...prev,
            [`rm-step-comment-${stepId}`]: true,
          }));
          setTabReviewCommentErrors((prev) => ({
            ...prev,
            [commentErrorKey]: "Comment is required when rejecting this section.",
          }));
          return;
        }
      }
      const commentText = getAdminCommentPlainText(tabKey, stepId);
      if (!commentText) {
        if (tabKey === "raw-materials" && stepId != null) {
          setActiveRawStep(stepId);
          setExpandedSections((prev) => ({
            ...prev,
            [`rm-step-comment-${stepId}`]: true,
          }));
        } else {
          setExpandedSections((prev) => ({
            ...prev,
            [`admin-comments-${tabKey}`]: true,
          }));
        }
        setTabReviewCommentErrors((prev) => ({
          ...prev,
          [commentErrorKey]: "Comment is required when rejecting this section.",
        }));
        return;
      }
      setTabReviewCommentErrors((prev) => {
        if (!prev[commentErrorKey]) return prev;
        const next = { ...prev };
        delete next[commentErrorKey];
        return next;
      });
      const confirmed = await confirmStatusUpdate(
        "Reject this section only?",
        "Reject",
        "negative"
      );
      if (!confirmed) return;
      rejectionRemarks = commentText;
    }
    const submittingKey = reviewLookupKey(tabKey, stepId ?? null);
    setTabReviewSubmitting({ lookupKey: submittingKey, decision });
    try {
      const updated = await submitUrnTabReview({
        urnNo: urnForApi,
        tabKey,
        stepId,
        decision,
        rejectionRemarks: rejectionRemarks ?? null,
      });
      if (updated) {
        setTabReviewData(updated);
      } else {
        await loadTabReviews();
      }
      await loadActivityLogs();
      if (decision === "approved") {
        toast.success(
          formatUrnTabReviewToastMessage(tabKey, "approved", {
            stepId: stepId ?? null,
            requiredTabs: tabReviewData?.requiredTabs,
          })
        );
      } else {
        toast.error(
          formatUrnTabReviewToastMessage(tabKey, "rejected", {
            stepId: stepId ?? null,
            requiredTabs: tabReviewData?.requiredTabs,
          })
        );
      }
    } catch (e) {
      if (axios.isAxiosError(e)) toast.error(formatApiError(e));
      else toast.error("Failed to update section review.");
    } finally {
      setTabReviewSubmitting(null);
    }
  };

  const renderTabReviewActions = (tabKey: string, stepId?: number) => {
    const { submittingApprove, submittingReject } = resolveTabReviewButtonLoading(
      tabReviewSubmitting,
      tabKey,
      stepId ?? null
    );
    return (
    <div className={urnDetailsTheme.reviewBarShell}>
      <AdminTabReviewActions
        reviewStatus={getTabReviewStatus(tabReviewStatusMap, tabKey, stepId ?? null)}
        canReview={canReviewTabs}
        lockedHint={tabReviewLockedHint}
        submittingApprove={submittingApprove}
        submittingReject={submittingReject}
        onApprove={() => void handleTabReviewDecision(tabKey, stepId, "approved")}
        onReject={() => void handleTabReviewDecision(tabKey, stepId, "rejected")}
      />
    </div>
    );
  };

  const patchAdminUrnStatus = async (body: {
    urnNo: string;
    updateStatusType: "urn_status" | "product_status";
    updateStatusTo: number;
  }) => {
    const path = patchAdminUrnStatusPath(body.urnNo, PATCH_URN_STATUS_PATH);
    await api.patch(path, body);
  };

  const requestUrnConfirm = (req: UrnConfirmRequest): Promise<boolean> =>
    new Promise((resolve) => {
      urnConfirmResolveRef.current = resolve;
      setUrnConfirm(req);
    });

  const closeUrnConfirm = (confirmed: boolean) => {
    urnConfirmResolveRef.current?.(confirmed);
    urnConfirmResolveRef.current = null;
    setUrnConfirm(null);
  };

  const confirmStatusUpdate = async (
    message: string,
    confirmText = "Submit",
    tone: "positive" | "negative" = "positive"
  ) => {
    const confirmVariant: ConfirmActionModalConfirmVariant =
      tone === "negative" ? "danger" : "primary";
    const titleByLabel: Record<string, string> = {
      Reject: "Reject submission",
      Resend: "Resend to vendor",
      Approve: "Approve",
      Submit: "Confirm submission",
    };
    const title =
      titleByLabel[confirmText] ?? (tone === "negative" ? "Confirm action" : "Confirm approval");
    return requestUrnConfirm({
      title,
      description: (
        <>
          {message} You won&apos;t be able to revert this.
        </>
      ),
      confirmLabel: confirmText,
      confirmVariant,
    });
  };

  const promptPaymentRejectionRemarks = (): Promise<string | null> =>
    new Promise((resolve) => {
      paymentRejectResolveRef.current = resolve;
      setPaymentRejectRemarksDraft("");
      setPaymentRejectRemarksError(null);
      setPaymentRejectRemarksOpen(true);
    });

  const closePaymentRejectRemarks = (remarks: string | null) => {
    paymentRejectResolveRef.current?.(remarks);
    paymentRejectResolveRef.current = null;
    setPaymentRejectRemarksOpen(false);
    setPaymentRejectRemarksDraft("");
    setPaymentRejectRemarksError(null);
  };

  const showStatusUpdatedSuccess = (title: string) => {
    toast.success(title);
  };

  const handleApprove = async (section: string) => {
    if (!urnForApi) {
      toast.error("Missing URN in the URL.");
      return;
    }
    if (effectiveUrnStatus === null) {
      toast.error("Current URN status is not loaded yet. Try again in a moment.");
      return;
    }
    const nextStatus =
      effectiveUrnStatus === URN_STATUS_PROPOSAL_PENDING
        ? URN_STATUS_REGISTRATION_PENDING
        : nextUrnMilestoneAfter(effectiveUrnStatus);
    if (nextStatus === null) {
      toast.info("This URN is already at the latest workflow stage.");
      return;
    }
    const confirmed = await confirmStatusUpdate(`Proceed to approve ${section.toLowerCase()}?`);
    if (!confirmed) return;
    setUrnPatchLoading(true);
    try {
      await patchAdminUrnStatus({
        urnNo: urnForApi,
        updateStatusType: URN_UPDATE_TYPE_URN_STATUS,
        updateStatusTo: nextStatus,
      });
      showStatusUpdatedSuccess(`${section} approved successfully`);
      await loadProductDetails();
      if (effectiveUrnStatus === URN_STATUS_PROPOSAL_PENDING) {
        setActiveTab("payment");
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch (e) {
      toastPatchUrnError(e, "Failed to update URN status");
    } finally {
      setUrnPatchLoading(false);
    }
  };

  const handleReject = async () => {
    if (!urnForApi) {
      toast.error("Missing URN in the URL.");
      return;
    }
    const confirmed = await confirmStatusUpdate("Proceed to reject this submission?", "Reject", "negative");
    if (!confirmed) return;

    setUrnPatchLoading(true);
    try {
      await patchAdminUrnStatus({
        urnNo: urnForApi,
        updateStatusType: "product_status",
        updateStatusTo: PRODUCT_REJECTED_STATUS,
      });
      showStatusUpdatedSuccess("Product rejected successfully.");
      router.replace(listHref);
    } catch (e) {
      toastPatchUrnError(e, "Failed to reject submission");
    } finally {
      setUrnPatchLoading(false);
    }
  };

  const handleResendToVendor = async () => {
    if (!urnForApi) {
      toast.error("Missing URN in the URL.");
      return;
    }
    const confirmed = await confirmStatusUpdate(
      "Are you sure you want to resend to vendor?",
      "Resend",
      "negative"
    );
    if (!confirmed) return;
    setUrnPatchLoading(true);
    try {
      await patchAdminUrnStatus({
        urnNo: urnForApi,
        updateStatusType: URN_UPDATE_TYPE_URN_STATUS,
        updateStatusTo: URN_RESEND_TO_VENDOR_STATUS,
      });
      showStatusUpdatedSuccess("Submission resent to vendor.");
      await loadProductDetails();
      await loadTabReviews();
    } catch (e) {
      toastPatchUrnError(e, "Failed to resend submission to vendor");
    } finally {
      setUrnPatchLoading(false);
    }
  };

  const handleSubmitForFinalReview = async () => {
    if (!urnForApi) {
      toast.error("Missing URN in the URL.");
      return;
    }
    const confirmed = await confirmStatusUpdate("Proceed to submit for final review?");
    if (!confirmed) return;
    setUrnPatchLoading(true);
    try {
      await patchAdminUrnStatus({
        urnNo: urnForApi,
        updateStatusType: URN_UPDATE_TYPE_URN_STATUS,
        updateStatusTo: URN_SUBMIT_FINAL_REVIEW_STATUS,
      });
      showStatusUpdatedSuccess("Submitted for final review.");
      await loadProductDetails();
      await loadTabReviews();
    } catch (e) {
      toastPatchUrnError(e, "Failed to submit for final review");
    } finally {
      setUrnPatchLoading(false);
    }
  };

  const handleAssignCertificationFees = async () => {
    if (!urnForApi) {
      toast.error("Missing URN in the URL.");
      return;
    }
    const confirmed = await confirmStatusUpdate(
      "Are you sure you want to proceed to assign certification fees?"
    );
    if (!confirmed) return;
    setUrnPatchLoading(true);
    try {
      await patchAdminUrnStatus({
        urnNo: urnForApi,
        updateStatusType: URN_UPDATE_TYPE_URN_STATUS,
        updateStatusTo: URN_ASSIGN_CERTIFICATION_STATUS,
      });
      showStatusUpdatedSuccess("Certification fees assignment stage enabled.");
      await loadProductDetails();
      setActiveTab("payment");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      toastPatchUrnError(e, "Failed to assign certification fees stage");
    } finally {
      setUrnPatchLoading(false);
    }
  };

  const patchPaymentStatusByUrn = async (status: 2 | 3) => {
    if (!urnForApi) {
      toast.error("Missing URN in the URL.");
      return;
    }

    let paymentRejectionRemarks: string | undefined;
    if (status === 3) {
      const remarks = await promptPaymentRejectionRemarks();
      if (!remarks) return;
      paymentRejectionRemarks = remarks;
    } else {
      const confirmed = await confirmStatusUpdate("Proceed to approve this payment?", "Approve", "positive");
      if (!confirmed) return;
    }

    setUrnPatchLoading(true);
    try {
      await api.patch(paymentsPatchByUrnPath(urnForApi), {
        paymentStatus: status,
        ...(paymentRejectionRemarks ? { paymentRejectionRemarks } : {}),
      });
      if (status === 2) {
        await patchAdminUrnStatus({
          urnNo: urnForApi,
          updateStatusType: "urn_status",
          updateStatusTo: URN_STATUS_REGISTRATION_PAYMENT_DONE,
        });
      }
      if (status === 2) {
        toast.success("Payment approved.");
      } else {
        toast.error("Payment rejected.");
      }
      await loadProductDetails();
    } catch (e) {
      if (axios.isAxiosError(e)) toast.error(formatApiError(e));
      else toast.error("Failed to update payment.");
    } finally {
      setUrnPatchLoading(false);
    }
  };

  const handleApproveCertificationFee = async () => {
    if (!urnForApi) {
      toast.error("Missing URN in the URL.");
      return;
    }
    const certPayment = partitionedPayments.certification[0] as Record<string, unknown> | undefined;
    const productsRaw = String(
      certPayment?.productsToBeCertified ?? certPayment?.productsToCertify ?? ""
    ).trim();
    if (!hasValidCertifiedProductIds(productsRaw)) {
      toast.error(
        "Invalid products to be certified on this payment. Re-create the certification fee and select products from the list (numeric product IDs required)."
      );
      return;
    }
    const confirmed = await confirmStatusUpdate(
      "Proceed to approve certification fee and complete certification status updates?",
      "Approve"
    );
    if (!confirmed) return;
    setUrnPatchLoading(true);
    try {
      await api.patch(paymentsPatchByUrnPath(urnForApi), { paymentStatus: 2 });
      await patchAdminUrnStatus({
        urnNo: urnForApi,
        updateStatusType: "product_status",
        updateStatusTo: PRODUCT_APPROVED_STATUS,
      });
      await patchAdminUrnStatus({
        urnNo: urnForApi,
        updateStatusType: "urn_status",
        updateStatusTo: URN_CERTIFIED_STATUS,
      });
      toast.success("Certification fee approved. URN and product status updated.");
      await loadProductDetails();
    } catch (e) {
      if (axios.isAxiosError(e)) toast.error(formatApiError(e));
      else toast.error("Failed to approve certification fee.");
    } finally {
      setUrnPatchLoading(false);
    }
  };

  const handleCreateCertificationPayment = async () => {
    if (certPaymentSubmitting || certificationAssignSubmitted) return;
    if (!urnForApi) {
      toast.error("Missing URN in the URL.");
      return;
    }
    if (!certificationVendorId) {
      toast.error("Missing vendor/manufacturer id for certification payment.");
      return;
    }
    if (certSelectedProductIds.length === 0) {
      toast.error("Select at least one product to certify.");
      return;
    }
    if (!isValidMoneyInput(certQuoteAmount) || parseMoneyInput(certQuoteAmount) <= 0) {
      toast.error("Certification quoted amount must be a valid number greater than 0.");
      return;
    }
    if (!isValidMoneyInput(certAutoGstTds.gst)) {
      toast.error("Certification GST amount must be a valid number.");
      return;
    }
    if (parseMoneyInput(certAutoGstTds.gst) < 0) {
      toast.error("Certification GST amount cannot be negative.");
      return;
    }
    if (!isValidMoneyInput(certAutoGstTds.tds)) {
      toast.error("Certification TDS amount must be a valid number.");
      return;
    }
    if (parseMoneyInput(certAutoGstTds.tds) < 0) {
      toast.error("Certification TDS amount cannot be negative.");
      return;
    }
    if (certificationFormTotal <= 0) {
      toast.error("Certification total amount must be greater than 0.");
      return;
    }
    setCertPaymentSubmitting(true);
    try {
      const payload = {
        urnNo: urnForApi,
        vendorId: certificationVendorId,
        paymentType: "certification",
        productsToBeCertified: stringifyCertifiedProductIds(certSelectedProductIds),
        quoteAmount: parseMoneyInput(certQuoteAmount),
        quoteGstAmount: parseMoneyInput(certAutoGstTds.gst),
        quoteTdsAmount: parseMoneyInput(certAutoGstTds.tds),
        quoteTotal: certificationFormTotal,
      };
      const { data: certPayData } = await api.post<unknown>(POST_PAYMENTS_PATH, payload);
      const createdFromApi = extractCreatedPaymentFromResponse(certPayData);
      setCertificationAssignSubmitted(true);
      if (createdFromApi) {
        setDetailsItems((prev) =>
          mergePaymentsIntoDetailItems(prev, [createdFromApi]) as ProductDetailsItem[]
        );
      }
      toast.success("Certification Fee Generated Successfully");
      setCertSelectedProductIds([]);
      setCertQuoteAmount("");
      try {
        await loadProductDetails();
      } catch (refreshError) {
        // Payment is already created successfully; avoid showing a misleading failure toast.
        console.warn("Certification payment created but post-save refresh failed:", refreshError);
      }
      setActiveTab("payment");
    } catch (e) {
      if (axios.isAxiosError(e)) toast.error(formatApiError(e));
      else toast.error("Failed to create certification payment.");
    } finally {
      setCertPaymentSubmitting(false);
    }
  };

  const handleCreateRegistrationPayment = async () => {
    if (regPaymentSubmitting || registrationAssignSubmitted) return;
    const inlineErrors: { proposalFile?: string; quoteAmount?: string } = {};
    if (!urnForApi) {
      toast.error("Missing URN in the URL.");
      return;
    }
    if (!certificationVendorId) {
      toast.error("Missing vendor/manufacturer id for registration payment.");
      return;
    }
    if (!regProposalFile) {
      inlineErrors.proposalFile = "Proposal File is required";
    } else {
      const proposalError = getPaymentProposalFileError(regProposalFile);
      if (proposalError) inlineErrors.proposalFile = proposalError;
    }
    if (!regQuoteAmount.trim()) inlineErrors.quoteAmount = "Quoted Amount is required";
    else if (!isValidMoneyInput(regQuoteAmount)) inlineErrors.quoteAmount = "Only numeric values are allowed";
    else if (parseMoneyInput(regQuoteAmount) <= 0) inlineErrors.quoteAmount = "Quoted Amount should be greater than 0";
    if (inlineErrors.proposalFile || inlineErrors.quoteAmount) {
      setRegFormErrors(inlineErrors);
      return;
    }
    setRegFormErrors({});
    if (!isValidMoneyInput(regAutoGstTds.gst)) {
      toast.error("Registration GST amount must be a valid number.");
      return;
    }
    if (parseMoneyInput(regAutoGstTds.gst) < 0) {
      toast.error("Registration GST amount cannot be negative.");
      return;
    }
    if (!isValidMoneyInput(regAutoGstTds.tds)) {
      toast.error("Registration TDS amount must be a valid number.");
      return;
    }
    if (parseMoneyInput(regAutoGstTds.tds) < 0) {
      toast.error("Registration TDS amount cannot be negative.");
      return;
    }
    if (registrationFormTotal <= 0) {
      toast.error("Registration total amount must be greater than 0.");
      return;
    }
    setRegPaymentSubmitting(true);
    try {
      if (regProposalFile) {
        const payload = new FormData();
        payload.append("urnNo", urnForApi);
        payload.append("vendorId", certificationVendorId);
        payload.append("paymentType", "registration");
        payload.append("quoteAmount", String(parseMoneyInput(regQuoteAmount)));
        payload.append("quoteGstAmount", String(parseMoneyInput(regAutoGstTds.gst)));
        payload.append("quoteTdsAmount", String(parseMoneyInput(regAutoGstTds.tds)));
        payload.append("quoteTotal", String(registrationFormTotal));
        payload.append("proposal_file", regProposalFile);
        const { data: regPayData } = await postMultipart<unknown>(POST_PAYMENTS_PATH, payload);
        const createdFromApi = extractCreatedPaymentFromResponse(regPayData);
        setRegistrationAssignSubmitted(true);
        if (createdFromApi) {
          setDetailsItems((prev) =>
            mergePaymentsIntoDetailItems(prev, [createdFromApi]) as ProductDetailsItem[]
          );
        }
      } else {
        const payload = {
          urnNo: urnForApi,
          vendorId: certificationVendorId,
          paymentType: "registration",
          quoteAmount: parseMoneyInput(regQuoteAmount),
          quoteGstAmount: parseMoneyInput(regAutoGstTds.gst),
          quoteTdsAmount: parseMoneyInput(regAutoGstTds.tds),
          quoteTotal: registrationFormTotal,
        };
        const { data: regPayData } = await api.post<unknown>(POST_PAYMENTS_PATH, payload);
        const createdFromApi = extractCreatedPaymentFromResponse(regPayData);
        setRegistrationAssignSubmitted(true);
        if (createdFromApi) {
          setDetailsItems((prev) =>
            mergePaymentsIntoDetailItems(prev, [createdFromApi]) as ProductDetailsItem[]
          );
        }
      }
      toast.success("Registration fee created.");
      setRegQuoteAmount("");
      setRegProposalFile(null);
      await loadProductDetails();
      setActiveTab("payment");
    } catch (e) {
      if (axios.isAxiosError(e)) toast.error(formatApiError(e));
      else toast.error("Failed to create registration payment.");
    } finally {
      setRegPaymentSubmitting(false);
    }
  };

  const handleReuploadRegistrationProposal = async () => {
    if (regPaymentSubmitting || regReuploadLocked) return;
    const inlineErrors: { proposalFile?: string; quoteAmount?: string } = {};
    if (!urnForApi) {
      toast.error("Missing URN in the URL.");
      return;
    }
    if (!certificationVendorId) {
      toast.error("Missing vendor/manufacturer id for registration payment.");
      return;
    }
    if (!regProposalFile) {
      inlineErrors.proposalFile = "Proposal File is required";
    } else {
      const proposalError = getPaymentProposalFileError(regProposalFile);
      if (proposalError) inlineErrors.proposalFile = proposalError;
    }
    if (!regQuoteAmount.trim()) inlineErrors.quoteAmount = "Quoted Amount is required";
    else if (!isValidMoneyInput(regQuoteAmount)) inlineErrors.quoteAmount = "Only numeric values are allowed";
    else if (parseMoneyInput(regQuoteAmount) <= 0) inlineErrors.quoteAmount = "Quoted Amount should be greater than 0";
    if (inlineErrors.proposalFile || inlineErrors.quoteAmount) {
      setRegFormErrors(inlineErrors);
      return;
    }
    setRegFormErrors({});
    if (!isValidMoneyInput(regAutoGstTds.gst) || parseMoneyInput(regAutoGstTds.gst) < 0) {
      toast.error("Registration GST amount must be a valid non-negative number.");
      return;
    }
    if (!isValidMoneyInput(regAutoGstTds.tds) || parseMoneyInput(regAutoGstTds.tds) < 0) {
      toast.error("Registration TDS amount must be a valid non-negative number.");
      return;
    }
    if (registrationFormTotal <= 0) {
      toast.error("Registration total amount must be greater than 0.");
      return;
    }
    setRegPaymentSubmitting(true);
    try {
      if (!regProposalFile) return;
      const payload = new FormData();
      payload.append("urnNo", urnForApi);
      payload.append("vendorId", certificationVendorId);
      payload.append("paymentType", "registration");
      payload.append("quoteAmount", String(parseMoneyInput(regQuoteAmount)));
      payload.append("quoteGstAmount", String(parseMoneyInput(regAutoGstTds.gst)));
      payload.append("quoteTdsAmount", String(parseMoneyInput(regAutoGstTds.tds)));
      payload.append("quoteTotal", String(registrationFormTotal));
      payload.append("proposal_file", regProposalFile);
      payload.append("paymentStatus", "0");
      const { data: patchData } = await patchMultipart<unknown>(
        paymentsPatchByUrnPath(urnForApi),
        payload
      );
      const updatedFromApi = extractCreatedPaymentFromResponse(patchData);
      setRegReuploadLocked(true);
      if (updatedFromApi) {
        setDetailsItems((prev) =>
          mergePaymentsIntoDetailItems(prev, [updatedFromApi]) as ProductDetailsItem[]
        );
      }
      toast.success("Revised proposal uploaded. Vendor can review and approve the new proposal.");
      setRegProposalFile(null);
      await loadProductDetails();
      setActiveTab("payment");
    } catch (e) {
      if (axios.isAxiosError(e)) toast.error(formatApiError(e));
      else toast.error("Failed to upload revised proposal.");
    } finally {
      setRegPaymentSubmitting(false);
    }
  };

  const openPaymentTab = () => {
    setActiveTab("payment");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const firstRegistrationPayment = partitionedPayments.registration[0];
  const firstRegistrationPaymentStatus = firstRegistrationPayment
    ? getPaymentRowStatus(firstRegistrationPayment)
    : null;
  const registrationProposalRejectedByVendor = useMemo(() => {
    if (!firstRegistrationPayment) return false;
    return resolveVendorProposalApprovalStatus(firstRegistrationPayment) === "rejected";
  }, [firstRegistrationPayment]);
  const latestActivityLog = useMemo(
    () => resolveQuickViewTimelineLog(activityLogs, effectiveUrnStatus),
    [activityLogs, effectiveUrnStatus]
  );

  useEffect(() => {
    if (!registrationProposalRejectedByVendor) {
      regQuoteAutoFilledRef.current = false;
      return;
    }
    setRegProposalFile(null);
    setRegFormErrors({});
  }, [registrationProposalRejectedByVendor, firstRegistrationPayment]);

  useEffect(() => {
    if (!registrationProposalRejectedByVendor || !firstRegistrationPayment) return;
    const row = firstRegistrationPayment as Record<string, unknown>;
    const quoted = String(row.quoteAmount ?? row.quotedAmount ?? "").trim();
    if (!quoted || regQuoteAmount.trim() || regQuoteAutoFilledRef.current) return;
    setRegQuoteAmount(quoted);
    regQuoteAutoFilledRef.current = true;
  }, [registrationProposalRejectedByVendor, firstRegistrationPayment, regQuoteAmount]);

  useEffect(() => {
    if (!registrationProposalRejectedByVendor) {
      regQuoteAutoFilledRef.current = false;
      setRegReuploadLocked(false);
    }
  }, [registrationProposalRejectedByVendor, firstRegistrationPayment]);
  const mappedWorkflowStatusLabel =
    effectiveUrnStatus !== null ? WORKFLOW_STATUS_LABEL_BY_URN_STATUS[effectiveUrnStatus] : undefined;

  const renderActivityStatusTable = () => (
    <div className={urnDetailsTheme.processSectionCard}>
      <table className="w-full text-left text-sm">
        <thead className="bg-gray-50 text-gray-700 dark:bg-gray-800/70 dark:text-gray-200">
          <tr>
            <th className="px-4 py-3 font-semibold">Timeline</th>
            <th className="px-4 py-3 font-semibold">Activity Name</th>
            <th className="px-4 py-3 font-semibold">Status</th>
            <th className="px-4 py-3 font-semibold">Responsibility</th>
          </tr>
        </thead>
        <tbody className="text-gray-700 dark:text-gray-200">
          <tr className="border-t border-gray-100 dark:border-gray-800">
            <td className="px-4 py-3 font-semibold text-gray-900 dark:text-gray-100">Current Activity</td>
            <td className="px-4 py-3">
              {activityLogsLoading
                ? "Loading..."
                : formatQuickViewActivityName(latestActivityLog?.activity, {
                    vendorRejectedProposal: registrationProposalRejectedByVendor,
                  })}
            </td>
            <td className="px-4 py-3">
              {activityLogsLoading ? (
                "Loading..."
              ) : (
                <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                  Done
                </span>
              )}
            </td>
            <td className="px-4 py-3">
              {activityLogsLoading ? (
                "Loading..."
              ) : (
                <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  {latestActivityLog?.responsibility || "-"}
                </span>
              )}
            </td>
          </tr>
          <tr className="border-t border-gray-100 bg-gray-50/50 dark:border-gray-800 dark:bg-gray-800/20">
            <td className="px-4 py-3 font-semibold text-gray-900 dark:text-gray-100">Next Activity</td>
            <td className="px-4 py-3">
              {activityLogsLoading
                ? "Loading..."
                : formatQuickViewNextActivity(latestActivityLog?.next_activity, {
                    vendorRejectedProposal: registrationProposalRejectedByVendor,
                    currentActivity: latestActivityLog?.activity,
                    urnStatus: effectiveUrnStatus,
                  })}
            </td>
            <td className="px-4 py-3">
              <span className="inline-flex rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
                Pending
              </span>
            </td>
            <td className="px-4 py-3">
              {activityLogsLoading ? (
                "Loading..."
              ) : (
                <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  {latestActivityLog?.next_responsibility || "-"}
                </span>
              )}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
  const handleAssessmentReportModalSubmit = async (file: File) => {
    if (!urnForApi) {
      toast.error("Missing URN in the URL.");
      return;
    }
    if (!assessmentReportUploadAllowed) {
      toast.error(
        "Assessment report upload is available after certification is complete (certified URN status)."
      );
      return;
    }
    setAssessmentReportUploading(true);
    try {
      await uploadAdminUrnAssessmentReport(urnForApi, file);
      toast.success("Assessment report uploaded. The vendor can download it from Quick View.");
      setAssessmentReportModalOpen(false);
      await loadProductDetails();
    } catch (e) {
      if (axios.isAxiosError(e)) toast.error(formatUrnAssessmentReportUploadError(e));
      else toast.error(e instanceof Error ? e.message : "Failed to upload assessment report.");
    } finally {
      setAssessmentReportUploading(false);
    }
  };

  const renderAssessmentReportQuickViewActions = () => {
    if (!certificationPaymentApproved) return null;
    if (!assessmentReportUploadAllowed) {
      return (
        <p className="mt-5 text-sm text-amber-800 dark:text-amber-200">
          Assessment report upload will be available after certification is complete.
        </p>
      );
    }
    return (
      <div className="mt-5 space-y-3">
        {assessmentReportDocument ? (
          <div className="rounded-lg border border-emerald-200 bg-white/80 p-4 dark:border-emerald-900 dark:bg-gray-950/40">
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
              Assessment report
            </p>
            <p className="mt-1 text-sm text-gray-800 dark:text-gray-200">
              {assessmentReportDocument.documentOriginalName}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="inline-flex h-9 items-center gap-2 border-emerald-200 text-[#2d5a45] hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-300 dark:hover:bg-emerald-950/40"
                onClick={() => {
                  void triggerDownloadFromUrl(
                    assessmentReportDocument.previewUrl,
                    assessmentReportDocument.documentOriginalName
                  ).catch(() => {
                    toast.error("Could not download the assessment report. Please try again.");
                  });
                }}
              >
                <Download className="h-4 w-4" />
                Download
              </Button>
              <Button
                type="button"
                size="sm"
                className="gap-2 bg-[#28a745] hover:bg-[#218838]"
                disabled={assessmentReportUploading}
                onClick={() => setAssessmentReportModalOpen(true)}
              >
                {assessmentReportUploading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                Replace report
              </Button>
            </div>
          </div>
        ) : (
          <Button
            type="button"
            className="gap-2 bg-[#28a745] hover:bg-[#218838]"
            disabled={assessmentReportUploading}
            onClick={() => setAssessmentReportModalOpen(true)}
          >
            {assessmentReportUploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
            Upload Assessment Report
          </Button>
        )}
      </div>
    );
  };

  const renderQuickActionTwoPane = (left: ReactNode) => <>{left}</>;

  const statusLabelToPillTone = (
    label: string
  ): "pending" | "success" | "destructive" | "neutral" | "info" => {
    const variant = statusLabelToBadgeVariant(label);
    if (variant === "success") return "success";
    if (variant === "danger") return "destructive";
    if (variant === "warning") return "pending";
    if (variant === "info") return "info";
    return "neutral";
  };

  const renderQuickView = () => (
    <AdminQuickViewSection
      urn={displayUrn}
      categoryName={quickViewData.categoryName}
      productsCount={quickViewData.productCount}
      registrationFee={formatUrnFeeInr(quickViewData.registrationFees)}
      certificationFee={formatUrnFeeInr(quickViewData.certificationFees)}
      documentsCount={quickViewAllDocumentRows.length}
      workflowSteps={workflowSteps}
      currentWorkflowIndex={currentWorkflowIndex}
      productRows={quickViewData.products.map((item) => ({
        eoi: item.eoi,
        product: item.product !== "-" ? item.product : undefined,
        units: item.units,
        statusLabel: item.status,
        statusTone: statusLabelToPillTone(item.status),
      }))}
      manufacturingRows={quickViewData.manufacturingUnitRows.map((unit) => ({
        eoiNo: unit.eoiNo,
        plantName: unit.plantName || "—",
        plantLocation: unit.plantLocation || "—",
        productName: unit.productName,
      }))}
      documentRows={quickViewAllDocumentRows}
      activityLogs={activityLogs}
      activityLogsLoading={activityLogsLoading}
      vendorRejectedProposal={registrationProposalRejectedByVendor}
      urnStatus={effectiveUrnStatus}
      isCertified={readOnly}
      onViewDocument={(url) => window.open(url, "_blank", "noopener,noreferrer")}
      onDownloadDocument={(url, name) => {
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = name;
        anchor.rel = "noopener";
        anchor.click();
      }}
      documentsToolbar={
        <div className="flex justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-2"
            disabled={downloadAllZipLoading || quickViewAllDocumentRows.length === 0}
            onClick={() => void handleDownloadAllDocumentsZip()}
          >
            {downloadAllZipLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            Download all (ZIP)
          </Button>
        </div>
      }
      vendorDetailsSlot={
        <div className={cn(urnDetailsTheme.panel, "p-4")}>
          <h3 className={urnDetailsTheme.sectionTitle}>Vendor &amp; manufacturing details</h3>
          <div className="mt-4 space-y-1">
            {[
              ["Company", quickViewData.companyName],
              ["Contact", quickViewData.contact],
              ["Email", quickViewData.email],
              ["Phone", quickViewData.phone],
              ["Category", quickViewData.categoryName],
            ].map(([label, value]) => (
              <div key={label} className={urnDetailsTheme.kvRow}>
                <span className={urnDetailsTheme.kvLabel}>{label}</span>
                <span className={urnDetailsTheme.kvValue}>{value}</span>
              </div>
            ))}
          </div>
        </div>
      }
      actionPanelSlot={
      showQuickActionPanel ? (
        <div className="rounded-lg border border-warning/30 bg-warning-soft/30 p-4">
          {readOnly ? (
            <>
              {renderQuickActionTwoPane(
                <>
                  <div className="mb-4 inline-block rounded-full bg-emerald-100 px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-100">
                    Certified — view only
                  </div>
                  <p className="max-w-3xl text-sm leading-relaxed text-gray-800 dark:text-gray-200">
                    This URN is opened from the certified products list. You can review all tabs; workflow actions and edits
                    are disabled.
                  </p>
                  {renderAssessmentReportQuickViewActions()}
                </>
              )}
            </>
          ) : effectiveUrnStatus === URN_REJECT_TARGET_STATUS ? (
            <>
              {renderQuickActionTwoPane(
                <>
                  <div className="mb-4 inline-block rounded-full bg-amber-100 px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-amber-900 dark:bg-amber-900/50 dark:text-amber-100">
                    Resubmission stage
                  </div>
                  <p className="mb-3 max-w-3xl text-sm leading-relaxed text-gray-800 dark:text-gray-200">
                    Approve or reject each process section and raw material step, then use the actions below.
                  </p>
                  {tabReviewData?.summary ? (
                    <p className="mb-5 text-sm text-gray-700 dark:text-gray-300">
                      Review progress:{" "}
                      <strong>
                        {tabReviewData.summary.approved + tabReviewData.summary.rejected} /{" "}
                        {tabReviewData.summary.totalRequired}
                      </strong>{" "}
                      decided ({tabReviewData.summary.pending} pending
                      {tabReviewData.summary.rejected > 0
                        ? `, ${tabReviewData.summary.rejected} rejected`
                        : ""}
                      ).
                    </p>
                  ) : tabReviewLoading ? (
                    <p className="mb-5 text-sm text-gray-500 dark:text-gray-400">Loading section reviews…</p>
                  ) : (
                    <p className="mb-5 text-sm text-amber-800 dark:text-amber-200">
                      Section review status is not available yet. Complete reviews on each process tab before
                      continuing.
                    </p>
                  )}
                  <div className="flex flex-wrap gap-3">
                    <Button
                      type="button"
                      size="sm"
                      className="min-w-[160px] border-red-300 bg-red-600 text-white hover:bg-red-700 dark:border-red-800 dark:bg-red-600 dark:hover:bg-red-700"
                      disabled={
                        urnPatchLoading ||
                        !urnForApi ||
                        tabReviewLoading ||
                        tabReviewQuickActions.disableBoth ||
                        !tabReviewQuickActions.enableResend
                      }
                      onClick={() => void handleResendToVendor()}
                    >
                      Resend to Vendor
                    </Button>
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      className="min-w-[200px]"
                      disabled={
                        urnPatchLoading ||
                        !urnForApi ||
                        effectiveUrnStatus === null ||
                        tabReviewLoading ||
                        tabReviewQuickActions.disableBoth ||
                        !tabReviewQuickActions.enableSubmitFinal
                      }
                      onClick={() => void handleSubmitForFinalReview()}
                    >
                      Submit for Final Review
                    </Button>
                  </div>
                </>
              )}
            </>
          ) : effectiveUrnStatus === URN_SUBMIT_FINAL_REVIEW_STATUS ? (
            <>
              {renderQuickActionTwoPane(
                <>
                  <div className="mb-4 inline-block rounded-full bg-amber-100 px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-amber-900 dark:bg-amber-900/50 dark:text-amber-100">
                    Final verification pending
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      className="min-w-[200px]"
                      disabled={urnPatchLoading || !urnForApi}
                      onClick={() => void handleAssignCertificationFees()}
                    >
                      Assign Certification fees
                    </Button>
                  </div>
                </>
              )}
            </>
          ) : effectiveUrnStatus === URN_CERTIFICATION_FEE_PENDING_STATUS ? (
            <>
              {renderQuickActionTwoPane(
                <>
                  <div className="mb-4 inline-block rounded-full bg-amber-100 px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-amber-900 dark:bg-amber-900/50 dark:text-amber-100">
                    Certification fee pending
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      className="min-w-[220px]"
                      onClick={openPaymentTab}
                    >
                      Approve Certification Fee
                    </Button>
                  </div>
                </>
              )}
            </>
          ) : effectiveUrnStatus === URN_STATUS_PROPOSAL_PENDING ? (
            <>
              {renderQuickActionTwoPane(
                <>
                  <div className="mb-4 inline-block rounded-full bg-amber-100 px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-amber-900 dark:bg-amber-900/50 dark:text-amber-100">
                    Proposal pending
                  </div>
                  <p className="mb-5 max-w-3xl text-sm leading-relaxed text-gray-800 dark:text-gray-200">
                    Click <strong className="font-semibold">&quot;Approve&quot;</strong> button &amp; upload proposal
                    form &amp; registration fee Or click <strong className="font-semibold">&quot;Reject&quot;</strong> to
                    reject the products.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      className="min-w-[120px]"
                      disabled={urnPatchLoading || !urnForApi || effectiveUrnStatus === null}
                      onClick={() => void handleApprove("Proposal")}
                    >
                      {urnPatchLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Approve"}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      className="min-w-[120px] border-red-300 bg-red-600 text-white hover:bg-red-700 dark:border-red-800 dark:bg-red-600 dark:hover:bg-red-700"
                      disabled={urnPatchLoading || !urnForApi}
                      onClick={() => void handleReject()}
                    >
                      Reject
                    </Button>
                  </div>
                </>
              )}
            </>
          ) : effectiveUrnStatus === URN_STATUS_REGISTRATION_PENDING ? (
            <>
              {renderQuickActionTwoPane(
                <div>
                  {!registrationPaymentExists ? (
                    <>
                      <div className="mb-4 inline-block rounded-full bg-amber-100 px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-amber-900 dark:bg-amber-900/50 dark:text-amber-100">
                        Generate registration fee
                      </div>
                      <p className="mb-5 max-w-3xl text-sm leading-relaxed text-gray-800 dark:text-gray-200">
                        No registration payment is on file yet. Open the <strong>Payment</strong> tab, upload the
                        proposal document, and submit the registration fee details.
                      </p>
                      <div className="flex flex-wrap gap-3">
                        <Button type="button" variant="primary" size="sm" className="min-w-[200px]" onClick={openPaymentTab}>
                          Open payment form
                        </Button>
                      </div>
                    </>
                  ) : registrationProposalRejectedByVendor ? (
                    <>
                      <motion.div className="mb-4 inline-block rounded-full bg-amber-100 px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-amber-900 dark:bg-amber-900/50 dark:text-amber-100">
                        Proposal document rejected
                      </motion.div>
                      <p className="mb-5 max-w-3xl text-sm leading-relaxed text-gray-800 dark:text-gray-200">
                        The vendor rejected the proposal document. Open the <strong>Payment</strong> tab to upload a
                        revised proposal document for vendor review.
                      </p>
                      <motion.div className="flex flex-wrap gap-3">
                        <Button type="button" variant="primary" size="sm" className="min-w-[220px]" onClick={openPaymentTab}>
                          Upload revised proposal document
                        </Button>
                      </motion.div>
                    </>
                  ) : firstRegistrationPaymentStatus === 1 ? (
                    <>
                      <motion.div className="mb-4 inline-block rounded-full bg-amber-100 px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-amber-900 dark:bg-amber-900/50 dark:text-amber-100">
                        Payment pending
                      </motion.div>
                      <p className="mb-5 max-w-3xl text-sm leading-relaxed text-gray-800 dark:text-gray-200">
                        Registration fee is generated and the vendor submitted payment proof. Review and approve or
                        reject the payment proof on the <strong>Payment</strong> tab.
                      </p>
                      <motion.div className="flex flex-wrap gap-3">
                        <Button type="button" variant="primary" size="sm" className="min-w-[200px]" onClick={openPaymentTab}>
                          Review payment proof
                        </Button>
                      </motion.div>
                    </>
                  ) : (
                    <>
                      <div className="mb-4 inline-block rounded-full bg-amber-100 px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-amber-900 dark:bg-amber-900/50 dark:text-amber-100">
                        Registration fee
                      </div>
                      <p className="mb-5 max-w-3xl text-sm leading-relaxed text-gray-800 dark:text-gray-200">
                        Registration fee status:{" "}
                        <strong>
                          {firstRegistrationPaymentStatus !== null
                            ? paymentStatusPresentation(firstRegistrationPaymentStatus).label
                            : "—"}
                        </strong>
                        . See the <strong>Payment</strong> tab for full details.
                      </p>
                      <div className="flex flex-wrap gap-3">
                        <Button type="button" variant="outline" size="sm" className="min-w-[160px]" onClick={openPaymentTab}>
                          Open Payment tab
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </>
          ) : effectiveUrnStatus === URN_STATUS_APPROVE_REGISTRATION_FEES ? (
            <>
              {renderQuickActionTwoPane(
                registrationProposalRejectedByVendor ? (
                  <div>
                    <div className="mb-4 inline-block rounded-full bg-amber-100 px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-amber-900 dark:bg-amber-900/50 dark:text-amber-100">
                      Proposal document rejected
                    </div>
                    <p className="mb-5 max-w-3xl text-sm leading-relaxed text-gray-800 dark:text-gray-200">
                      The vendor rejected the proposal document. Open the <strong>Payment</strong> tab to upload a
                      revised proposal document.
                    </p>
                    <div className="flex flex-wrap gap-3">
                      <Button type="button" variant="primary" size="sm" className="min-w-[220px]" onClick={openPaymentTab}>
                        Upload revised proposal document
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="mb-4 inline-block rounded-full bg-amber-100 px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-amber-900 dark:bg-amber-900/50 dark:text-amber-100">
                      Approve registration fees
                    </div>
                    <p className="mb-5 max-w-3xl text-sm leading-relaxed text-gray-800 dark:text-gray-200">
                      This URN is ready for registration fee approval. Open the <strong>Payment</strong> tab to approve or
                      reject the vendor&apos;s payment proof.
                    </p>
                    <div className="flex flex-wrap gap-3">
                      <Button type="button" variant="primary" size="sm" className="min-w-[220px]" onClick={openPaymentTab}>
                        Review payment proof
                      </Button>
                    </div>
                  </div>
                )
              )}
            </>
          ) : (
            <>
              {renderQuickActionTwoPane(
                <>
                  <div className="mb-4 inline-block rounded-full bg-amber-100 px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-amber-900 dark:bg-amber-900/50 dark:text-amber-100">
                    {mappedWorkflowStatusLabel ?? "Current workflow status"}
                  </div>
                  <p className="max-w-3xl text-sm leading-relaxed text-gray-800 dark:text-gray-200">
                    URN is currently at status <strong>{effectiveUrnStatus ?? "-"}</strong>
                    {mappedWorkflowStatusLabel ? (
                      <>
                        {" "}
                        - <strong>{mappedWorkflowStatusLabel}</strong>.
                      </>
                    ) : (
                      "."
                    )}
                  </p>
                  {renderAssessmentReportQuickViewActions()}
                </>
              )}
            </>
          )}
        </div>
      ) : null}
    />
  );

  const renderPayment = () => {
    type PayRow = NonNullable<ProductDetailsItem["payments"]>[number];
    const allowPaymentActions = !readOnly;

    const renderRow = (label: string, value: ReactNode) => (
      <div
        key={label}
        className="grid grid-cols-1 items-start gap-x-2 gap-y-0.5 sm:grid-cols-[minmax(0,11rem)_1fr]"
      >
        <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">{label}</span>
        <div className="min-w-0 break-words text-sm text-gray-600 dark:text-gray-300">
          <span className="hidden sm:inline">: </span>
          {value}
        </div>
      </div>
    );

    const renderFileValue = (
      raw: unknown,
      paymentRow: PayRow,
      slotKey?: PaymentDocumentSlotKey,
    ) => {
      const payRec = paymentRow as Record<string, unknown>;
      const s =
        typeof raw === "string"
          ? raw.trim()
          : raw && typeof raw === "object"
            ? pickPaymentFileRef(raw as Record<string, unknown>, [
                "url",
                "href",
                "path",
                "location",
                "fileUrl",
                "file_url",
              ])
            : "";
      if (!s) return <span>No file uploaded</span>;
      const href = resolveUploadFileUrl(s);
      const streamQuery =
        slotKey && urnForApi
          ? streamQueryFromPaymentFile(
              {
                paymentType: String(payRec.paymentType ?? payRec.payment_type ?? ""),
                urnNo: urnForApi,
              },
              slotKey,
              documentStreamContext,
            )
          : null;
      if (!href) {
        return (
          <div className="flex flex-wrap items-center gap-2">
            <span className="break-all">{s}</span>
            {streamQuery ? (
              <DocumentVersionHistory
                streamQuery={streamQuery}
                resolveFileUrl={resolveUploadFileUrl}
                observeVisibility
              />
            ) : null}
          </div>
        );
      }
      return (
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="break-all font-medium text-blue-600 hover:underline dark:text-blue-400"
          >
            {fileBasename(s)}
          </a>
          {streamQuery ? (
            <DocumentVersionHistory
              streamQuery={streamQuery}
              resolveFileUrl={resolveUploadFileUrl}
              observeVisibility
            />
          ) : null}
        </div>
      );
    };

    const renderFeeCard = (title: string, p: PayRow, kind: "registration" | "certification") => {
      const row = p as Record<string, unknown>;
      const payStatus = getPaymentRowStatus(p);
      const badge = paymentStatusPresentation(payStatus);
      const proposalRaw = pickPaymentFileRef(row, PAYMENT_FILE_FIELD_KEYS.proposal) || undefined;
      const tdsRaw = pickPaymentFileRef(row, PAYMENT_FILE_FIELD_KEYS.tds) || undefined;
      const chequeRaw = pickPaymentFileRef(row, PAYMENT_FILE_FIELD_KEYS.cheque) || undefined;
      const productsRaw = String(row.productsToBeCertified || row.productsToCertify || "").trim();
      const certifiedProductsDisplay = formatCertifiedProductsDisplay(productsRaw, urnProductLookup);
      const vendorProposalStatus =
        kind === "registration" ? resolveVendorProposalApprovalStatus(p) : null;
      const vendorRejectionRemarks = String(
        row.proposalRejectionRemarks ?? row.proposal_rejection_remarks ?? ""
      ).trim();
      const adminPaymentRejectionRemarks = String(
        row.paymentRejectionRemarks ??
          row.payment_rejection_remarks ??
          row.adminPaymentRejectionRemarks ??
          row.admin_payment_rejection_remarks ??
          ""
      ).trim();
      const showRegReuploadInCard =
        kind === "registration" &&
        vendorProposalStatus === "rejected" &&
        allowPaymentActions &&
        !regReuploadLocked;
      const showApproveReject = canShowPaymentApproveReject(p, kind, effectiveUrnStatus, allowPaymentActions);
      const paymentModeValue = String(row.paymentMode ?? row.payment_mode ?? "").trim();
      const referenceValue = String(
        row.paymentReferenceNo ?? row.referenceNo ?? row.referenceNumber ?? row.payment_reference_no ?? ""
      ).trim();
      const hasTdsFile = !!tdsRaw;

      if (showRegReuploadInCard) {
        return (
          <div className="min-w-0 space-y-4 overflow-hidden rounded-xl border border-amber-200 bg-amber-50/60 p-6 shadow-sm dark:border-amber-800 dark:bg-amber-950/20">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                Registration Fee — Revised proposal
              </h3>
              <p className="mt-1 text-sm text-amber-900 dark:text-amber-100">
                The vendor rejected the previous proposal. Upload a new document for vendor review.
              </p>
            </div>
            {vendorRejectionRemarks ? (
              <div className="rounded-lg border border-amber-200 bg-white/80 px-4 py-3 text-sm text-amber-950 dark:border-amber-800 dark:bg-gray-950/40 dark:text-amber-100">
                <span className="font-semibold">Vendor rejection remarks:</span>
                <p className="mt-1 whitespace-pre-wrap">{vendorRejectionRemarks}</p>
              </div>
            ) : null}
            <div className={cn(urnDetailsTheme.contentCard, "space-y-3")}>
              <div className="space-y-1.5">
                <UrnLabel className="normal-case text-gray-600">
                  Proposal File <span className="text-red-500">*</span>
                </UrnLabel>
                <input
                  type="file"
                  accept={PAYMENT_PROPOSAL_FILE_ACCEPT}
                  className={cn(
                    "block w-full rounded-lg border bg-white px-3 py-2 text-sm dark:bg-gray-950",
                    regFormErrors.proposalFile ? "border-red-500" : "border-gray-200 dark:border-gray-700"
                  )}
                  onChange={handleRegProposalFileInputChange}
                />
                <RegProposalFileSelectedLabel file={regProposalFile} />
                <p className="text-xs text-gray-500 dark:text-gray-400">{paymentProposalFileSizeHint()}</p>
                {regFormErrors.proposalFile ? (
                  <p className="text-xs text-red-500">{regFormErrors.proposalFile}</p>
                ) : null}
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <UrnLabel className="normal-case text-gray-600">
                    Quoted amount <span className="text-red-500">*</span>
                  </UrnLabel>
                  <UrnInput
                    value={regQuoteAmount}
                    inputMode="decimal"
                    onChange={(e) => {
                      regQuoteAutoFilledRef.current = true;
                      const raw = e.target.value;
                      const next = normalizeQuotedAmountInput(raw);
                      setRegQuoteAmount(next);
                      if (!raw.trim()) {
                        setRegFormErrors((prev) => ({ ...prev, quoteAmount: "Quoted Amount is required" }));
                        return;
                      }
                      if (next !== raw.trim()) {
                        setRegFormErrors((prev) => ({ ...prev, quoteAmount: "Only numeric values are allowed" }));
                        return;
                      }
                      if (!isValidMoneyInput(next)) {
                        setRegFormErrors((prev) => ({ ...prev, quoteAmount: "Only numeric values are allowed" }));
                        return;
                      }
                      if (parseMoneyInput(next) <= 0) {
                        setRegFormErrors((prev) => ({
                          ...prev,
                          quoteAmount: "Quoted Amount should be greater than 0",
                        }));
                        return;
                      }
                      if (regFormErrors.quoteAmount) {
                        setRegFormErrors((prev) => ({ ...prev, quoteAmount: undefined }));
                      }
                    }}
                    placeholder="Enter quoted amount"
                    className={cn(regFormErrors.quoteAmount ? "border-red-500" : undefined)}
                  />
                  {regFormErrors.quoteAmount ? (
                    <p className="text-xs text-red-500">{regFormErrors.quoteAmount}</p>
                  ) : null}
                </div>
                <UrnReadOnlyAmountField
                  label="GST amount"
                  value={regAutoGstTds.gst}
                  labelClassName="text-gray-600"
                />
                <UrnReadOnlyAmountField
                  label="TDS amount"
                  value={regAutoGstTds.tds}
                  labelClassName="text-gray-600"
                />
                <UrnReadOnlyAmountField
                  label="Total amount"
                  value={String(registrationFormTotal)}
                  labelClassName="text-gray-600"
                />
              </div>
              <div className="pt-1">
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  className="min-w-[160px] bg-[#28a745] hover:bg-[#218838]"
                  disabled={regPaymentSubmitting}
                  onClick={() => void handleReuploadRegistrationProposal()}
                >
                  {regPaymentSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    "Upload revised proposal"
                  )}
                </Button>
              </div>
            </div>
          </div>
        );
      }

      return (
        <div className={cn(urnDetailsTheme.processSectionCard, "min-w-0 space-y-4 p-6")}>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{title}</h3>
          <div className="min-w-0 space-y-3">
            {kind === "registration" && vendorProposalStatus
              ? renderRow("Vendor proposal review", vendorProposalApprovalLabel(vendorProposalStatus))
              : null}
            {kind === "registration" && vendorProposalStatus === "rejected" && vendorRejectionRemarks
              ? renderRow(
                  "Vendor rejection remarks",
                  <span className="whitespace-pre-wrap">{vendorRejectionRemarks}</span>
                )
              : null}
            {kind === "registration" && proposalRaw
              ? renderRow("Proposal file details", renderFileValue(proposalRaw, p, "proposalFile"))
              : null}
            {kind === "certification" && productsRaw
              ? renderRow(
                  "Products to be certified",
                  <div className="space-y-1">
                    {certifiedProductsDisplay.invalid && certifiedProductsDisplay.warning ? (
                      <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
                        {certifiedProductsDisplay.warning}
                      </p>
                    ) : null}
                    {certifiedProductsDisplay.lines.length > 0 ? (
                      <ul className="list-inside list-disc whitespace-pre-wrap">
                        {certifiedProductsDisplay.lines.map((line) => (
                          <li key={line}>{line}</li>
                        ))}
                      </ul>
                    ) : (
                      <span>{productsRaw}</span>
                    )}
                  </div>
                )
              : null}
            {!showRegReuploadInCard ? (
              <>
                {renderRow("Quoted amount", formatMoneyDisplay(row.quoteAmount ?? row.quotedAmount))}
                {renderRow("GST amount", formatMoneyDisplay(row.quoteGstAmount ?? row.gstAmount))}
                {renderRow("TDS amount", formatMoneyDisplay(row.quoteTdsAmount ?? row.tdsAmount))}
                {renderRow(
                  "Total amount",
                  formatMoneyDisplay(row.quoteTotal ?? row.totalAmount ?? paymentRowTotal(p))
                )}
              </>
            ) : null}
            {regReuploadLocked && kind === "registration" && vendorProposalStatus === "rejected" ? (
              <p className="mt-2 text-sm font-medium text-emerald-700 dark:text-emerald-300">
                Revised proposal submitted. Awaiting vendor review.
              </p>
            ) : null}
            <div className="grid grid-cols-1 items-start gap-x-2 gap-y-1 sm:grid-cols-[minmax(0,11rem)_1fr]">
              <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">Status</span>
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <span className="hidden text-sm text-gray-600 dark:text-gray-300 sm:inline">:</span>
                <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold uppercase", badge.className)}>
                  {badge.label}
                </span>
                {showApproveReject ? (
                  <div className="inline-flex shrink-0 items-center gap-2">
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      className="whitespace-nowrap bg-[#28a745] hover:bg-[#218838]"
                      disabled={urnPatchLoading || !urnForApi}
                      onClick={() =>
                        void (kind === "certification" ? handleApproveCertificationFee() : patchPaymentStatusByUrn(2))
                      }
                    >
                      Approve
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      className="whitespace-nowrap border-red-300 bg-red-600 text-white hover:bg-red-700 dark:border-red-800"
                      disabled={urnPatchLoading || !urnForApi}
                      onClick={() => void patchPaymentStatusByUrn(3)}
                    >
                      Reject
                    </Button>
                  </div>
                ) : null}
              </div>
            </div>
            {payStatus === 3 && adminPaymentRejectionRemarks
              ? renderRow(
                  "Payment rejection remarks",
                  <span className="whitespace-pre-wrap">{adminPaymentRejectionRemarks}</span>
                )
              : null}
            {paymentModeValue ? renderRow("Payment mode", paymentModeValue) : null}
            {referenceValue ? renderRow("Reference no.", referenceValue) : null}
            {hasTdsFile ? renderRow("TDS file", renderFileValue(tdsRaw, p, "tdsFile")) : null}
            {chequeRaw ? renderRow("Cheque / DD file", renderFileValue(chequeRaw, p, "chequeOrDdFile")) : null}
          </div>
        </div>
      );
    };

    const hasReg = partitionedPayments.registration.length > 0;
    const hasCert = partitionedPayments.certification.length > 0;
    const canShowRegForm = showRegistrationAssignForm && allowPaymentActions;
    const canShowCertForm = showCertificationAssignForm && allowPaymentActions;

    if (!hasReg && !hasCert && !canShowRegForm && !canShowCertForm) {
      return (
        <motion.div
          {...fadeIn(0.05)}
          className={cn(urnDetailsTheme.processSectionCard, "p-8 text-center text-sm text-muted-foreground")}
        >
          No payment records for this URN yet.
        </motion.div>
      );
    }

    return (
      <motion.div {...fadeIn(0.05)} className="space-y-6">
        <div
          className={cn(
            "grid min-w-0 gap-6",
            hasReg || hasCert || canShowRegForm || canShowCertForm ? "md:grid-cols-2" : "md:max-w-2xl"
          )}
        >
          {partitionedPayments.registration.map((p, i) => (
            <div key={`reg-${i}`} className="min-w-0">
              {renderFeeCard("Registration Fee", p, "registration")}
            </div>
          ))}
          {registrationAssignSubmitted && !hasReg ? (
            <div className="min-w-0 rounded-xl border border-emerald-200 bg-emerald-50/80 p-6 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-100">
              Registration fee submitted. Payment details will appear here shortly.
            </div>
          ) : null}
          {partitionedPayments.certification.map((p, i) => (
            <div key={`cert-${i}`} className="min-w-0">
              {renderFeeCard("Certification Fee", p, "certification")}
            </div>
          ))}
          {certificationAssignSubmitted && !hasCert ? (
            <div className="min-w-0 rounded-xl border border-emerald-200 bg-emerald-50/80 p-6 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-100">
              Certification fee submitted. Payment details will appear here shortly.
            </div>
          ) : null}
          {canShowRegForm ? (
            <div className={cn(urnDetailsTheme.processSectionCard, "min-w-0 space-y-4 p-6")}>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Registration Fee</h3>
              <fieldset disabled={regPaymentSubmitting || registrationAssignSubmitted} className="min-w-0 space-y-3 border-0 p-0 m-0">
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <UrnLabel className="normal-case text-gray-500">
                    Proposal File <span className="text-red-500">*</span>
                  </UrnLabel>
                  <input
                    type="file"
                    accept={PAYMENT_PROPOSAL_FILE_ACCEPT}
                    className={cn(
                      "block w-full rounded-lg border px-3 py-2 text-sm dark:bg-gray-950",
                      regFormErrors.proposalFile
                        ? "border-red-500"
                        : "border-gray-200 dark:border-gray-700"
                    )}
                    onChange={handleRegProposalFileInputChange}
                  />
                  <RegProposalFileSelectedLabel file={regProposalFile} />
                  <p className="text-xs text-gray-500 dark:text-gray-400">{paymentProposalFileSizeHint()}</p>
                  {regFormErrors.proposalFile ? (
                    <p className="text-xs text-red-500">{regFormErrors.proposalFile}</p>
                  ) : null}
                </div>
                <div className="grid grid-cols-1 gap-3">
                  <div className="space-y-1.5">
                    <UrnLabel className="normal-case text-gray-500">
                      Quoted amount <span className="text-red-500">*</span>
                    </UrnLabel>
                    <UrnInput
                      value={regQuoteAmount}
                      inputMode="decimal"
                      onChange={(e) => {
                        regQuoteAutoFilledRef.current = true;
                        const raw = e.target.value;
                        const next = normalizeQuotedAmountInput(raw);
                        setRegQuoteAmount(next);
                        if (!raw.trim()) {
                          setRegFormErrors((prev) => ({ ...prev, quoteAmount: "Quoted Amount is required" }));
                          return;
                        }
                        if (next !== raw.trim()) {
                          setRegFormErrors((prev) => ({ ...prev, quoteAmount: "Only numeric values are allowed" }));
                          return;
                        }
                        if (!isValidMoneyInput(next)) {
                          setRegFormErrors((prev) => ({ ...prev, quoteAmount: "Only numeric values are allowed" }));
                          return;
                        }
                        if (parseMoneyInput(next) <= 0) {
                          setRegFormErrors((prev) => ({
                            ...prev,
                            quoteAmount: "Quoted Amount should be greater than 0",
                          }));
                          return;
                        }
                        if (regFormErrors.quoteAmount) {
                          setRegFormErrors((prev) => ({ ...prev, quoteAmount: undefined }));
                        }
                      }}
                      placeholder="Enter quoted amount"
                      className={cn(regFormErrors.quoteAmount ? "border-red-500" : undefined)}
                    />
                    {regFormErrors.quoteAmount ? (
                      <p className="text-xs text-red-500">{regFormErrors.quoteAmount}</p>
                    ) : null}
                  </div>
                  <UrnReadOnlyAmountField label="GST amount" value={regAutoGstTds.gst} />
                  <UrnReadOnlyAmountField label="TDS amount" value={regAutoGstTds.tds} />
                  <UrnReadOnlyAmountField
                    label="Total amount"
                    value={String(registrationFormTotal)}
                  />
                </div>
                <div className="pt-2">
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    className="min-w-[120px]"
                    disabled={regPaymentSubmitting || registrationAssignSubmitted}
                    onClick={() => void handleCreateRegistrationPayment()}
                  >
                    {regPaymentSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Submit"}
                  </Button>
                </div>
              </div>
              </fieldset>
            </div>
          ) : null}
          {canShowCertForm ? (
            <div className={cn(urnDetailsTheme.processSectionCard, "space-y-4 p-6")}>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Certification Fee</h3>
              <fieldset disabled={certPaymentSubmitting || certificationAssignSubmitted} className="min-w-0 space-y-3 border-0 p-0 m-0">
              <div className="space-y-3">
                <UrnLabel className="normal-case text-gray-600">
                  Products to be certified <span className="text-red-500">*</span>
                </UrnLabel>
                {certProductOptions.length === 0 ? (
                  <p className="text-sm text-amber-700 dark:text-amber-300">
                    No eligible products on this URN. Each product needs a numeric product ID and status
                    Pending or Submitted (not already certified or rejected).
                  </p>
                ) : (
                  <>
                    <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-200">
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-gray-300"
                        checked={certSelectAllChecked}
                        onChange={(e) =>
                          setCertSelectedProductIds(
                            e.target.checked ? certProductOptions.map((p) => p.productId) : []
                          )
                        }
                      />
                      Select all eligible products
                    </label>
                    <div className={cn(urnDetailsTheme.contentCard, "space-y-2 p-3")}>
                      {certProductOptions.map((p) => {
                        const checked = certSelectedProductIds.includes(p.productId);
                        return (
                          <label
                            key={p.productId}
                            className="flex items-start gap-2 text-sm text-gray-700 dark:text-gray-200"
                          >
                            <input
                              type="checkbox"
                              className="mt-0.5 h-4 w-4 shrink-0 rounded border-gray-300"
                              checked={checked}
                              onChange={(e) => {
                                setCertSelectedProductIds((prev) =>
                                  e.target.checked
                                    ? [...new Set([...prev, p.productId])]
                                    : prev.filter((id) => id !== p.productId)
                                );
                              }}
                            />
                            <span>{formatCertifiedProductLabel(p)}</span>
                          </label>
                        );
                      })}
                    </div>
                  </>
                )}

                <div className="grid grid-cols-1 gap-3">
                  <div className="space-y-1.5">
                    <UrnLabel className="normal-case text-gray-500">
                      Quoted amount <span className="text-red-500">*</span>
                    </UrnLabel>
                    <UrnInput value={certQuoteAmount} onChange={(e) => setCertQuoteAmount(e.target.value)} placeholder="Enter quote amount in numbers" />
                  </div>
                  <UrnReadOnlyAmountField label="GST amount" value={certAutoGstTds.gst} />
                  <UrnReadOnlyAmountField label="TDS amount" value={certAutoGstTds.tds} />
                  <UrnReadOnlyAmountField
                    label="Total amount"
                    value={String(certificationFormTotal)}
                  />
                </div>
                <div className="pt-2">
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    className="min-w-[120px]"
                    disabled={certPaymentSubmitting || certificationAssignSubmitted || !isCertificationFormValid}
                    onClick={() => void handleCreateCertificationPayment()}
                  >
                    {certPaymentSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Submit"}
                  </Button>
                </div>
              </div>
              </fieldset>
            </div>
          ) : null}
        </div>
      </motion.div>
    );
  };

  const renderProductDesign = () => {
    const { primary, documents } = productDesignBundle;
    const ecoRows = mapDocsToRows(documents, "product_design", "eco_vision_upload", documentStreamContext);
    const supportRows = mapDocsToRows(documents, "product_design", "supporting_documents", documentStreamContext);
    const strategiesText = primary?.statergies ?? primary?.strategies ?? "";

    return (
      <motion.div {...fadeIn(0.05)} className="space-y-6">
        {renderTabReviewActions("product-design")}
        {renderAdminReview("product-design", `product-design-${primary?._id ?? "none"}`)}
        <div className="space-y-4">
          <SectionHeader title="Product Design - Introduction" expanded={isExpanded("pd-intro")} onToggle={() => toggleSection("pd-intro")} />
          <div className={urnDetailsTheme.processSectionCard}>
            {isExpanded("pd-intro") ? <ProductDesignIntroductionContent /> : null}
            <div
              className={cn(
                "space-y-4 p-4",
                isExpanded("pd-intro") && "border-t border-border-subtle",
              )}
            >
              <div className="space-y-3">
                <h4 className="text-lg font-medium text-gray-900 dark:text-gray-100">Eco-Vision Statement</h4>
                <div>
                  <h4 className="text-sm font-bold text-gray-900 dark:text-gray-100">Upload: Eco-Vision Statement</h4>
                  <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                    The vision can be a part of Quality / Environment / Energy / Sustainability policy of an organization.
                    {STANDARD_DOCUMENT_UPLOAD_HINT}
                  </p>
                </div>
                <ReadOnlyUrnDocumentsTable rows={ecoRows} emptyLabel="No eco-vision document uploaded yet." />
              </div>
            </div>
          </div>
        </div>
        <div className="space-y-4">
          <SectionHeader title="Examples" expanded={isExpanded("pd-examples")} onToggle={() => toggleSection("pd-examples")} />
          <div className={urnDetailsTheme.processSectionCard}>
            {isExpanded("pd-examples") ? <ProductDesignExamplesIntroductionContent /> : null}
            <div
              className={cn(
                "space-y-4 p-4",
                isExpanded("pd-examples") && "border-t border-border-subtle",
              )}
            >
                <div className="space-y-3">
                  <h4 className={urnDetailsTheme.sectionTitle}>Strategies</h4>
                  <p className={urnDetailsTheme.sectionLead}>
                    Highlight the strategies adopted at organization level to achieve Eco-Vision goals. These can be green
                    measures, resource allocation, employees and stakeholder engagement program, etc.
                  </p>
                  <UrnTextarea
                    readOnly
                    value={strategiesText}
                    placeholder="No strategies text submitted."
                    className="min-h-[120px] bg-gray-50/80 dark:bg-gray-950/50"
                  />
                </div>
                <div className="space-y-4">
                  <div>
                    <h4 className={urnDetailsTheme.sectionTitle}>
                      Measures Implemented And Their Benefits
                    </h4>
                    <p className={`mt-1 ${urnDetailsTheme.sectionLead}`}>
                      Provide the details of measures implemented as part of Eco-vision statement for reducing environmental
                      impacts of the product during design and manufacturing stage.
                    </p>
                  </div>
                  {productDesignMeasureRows.length === 0 ? (
                    <p className="text-sm text-gray-500 dark:text-gray-400">No measures and benefits submitted.</p>
                  ) : (
                    productDesignMeasureRows.map((row, idx) => (
                      <div
                        key={`mb-${idx}`}
                        className={cn(urnDetailsTheme.contentCard, "space-y-4 bg-surface-muted/70")}
                      >
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-[#2d5a45] dark:bg-emerald-950/60 dark:text-emerald-300">
                            Measure #{idx + 1}
                          </span>
                        </div>
                        <div className="grid gap-4 md:grid-cols-2">
                          <div className="space-y-1.5">
                            <UrnLabel className="normal-case text-xs text-gray-600 dark:text-gray-400">Measures implemented</UrnLabel>
                            <UrnTextarea readOnly value={row.measures} className="min-h-[80px] bg-gray-50/80 dark:bg-gray-950/50" />
                          </div>
                          <div className="space-y-1.5">
                            <UrnLabel className="normal-case text-xs text-gray-600 dark:text-gray-400">Benefits achieved</UrnLabel>
                            <UrnTextarea readOnly value={row.benefits} className="min-h-[80px] bg-gray-50/80 dark:bg-gray-950/50" />
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
                <div className="space-y-3">
                  <h4 className={urnDetailsTheme.subheading}>Upload: Supporting Documents</h4>
                  <p className={urnDetailsTheme.body}>
                    {STANDARD_DOCUMENT_UPLOAD_HINT}
                  </p>
                  <ReadOnlyUrnDocumentsTable rows={supportRows} emptyLabel="No supporting documents uploaded yet." />
                </div>
            </div>
          </div>
        </div>
      </motion.div>
    );
  };

  const renderProductPerformance = () => {
    const perf = processBundles.productPerformance;
    const docs = mapProductPerformanceTestReportDocRows(
      processBundles.productPerformanceDocs,
      documentStreamContext,
    );
    const performanceParameterRows: Array<{ sNo: number; category: string; parameter: string }> = [
      { sNo: 1, category: "Construction Blocks", parameter: "Overall Heat Transfer Coefficient - U Value (W/ m 2 K)" },
      { sNo: 2, category: "Paints & Coatings", parameter: "Volatile Organic Compounds (VOCs)" },
      { sNo: 3, category: "Glass", parameter: "Solar Heat Gain Coefficient (SHGC), Visible Light Transmittance (VLT) and U Value (W/ m 2 K)" },
      { sNo: 4, category: "False Ceiling", parameter: "Volatile Organic Compounds (VOCs) and Formaldehyde Emissions" },
      { sNo: 5, category: "Cleaning Chemicals", parameter: "Volatile Organic Compounds, Flammability, Elimination of Environmental pollutants" },
      { sNo: 6, category: "Insulation", parameter: "Thermal Conductivity - K Value (W/ m K)" },
      { sNo: 7, category: "Roofing Sheets", parameter: "U Value and Solar Reflectance Index (SRI)" },
      { sNo: 8, category: "Cement", parameter: "	CO₂ Emission per ton of cement" },
      { sNo: 9, category: "Lighting System", parameter: "Efficacy (Lumens / Watt)" },
      { sNo: 10, category: "Plumbing Fixtures", parameter: "Water flow rate (litre per minute)" },
      { sNo: 11, category: "Solar Photovoltaic Modules", parameter: "Module Efficiency, Performance Deterioration and Potential-induced Degradation (PID)" },
    ];

    return (
      <motion.div {...fadeIn(0.05)} className="space-y-6">
        {renderTabReviewActions("product-performance")}
        {renderAdminReview("product-performance", `product-performance-${perf?._id ?? "none"}`)}
        <div className="space-y-4">
          <SectionHeader title="Product Performance - Introduction" expanded={isExpanded("pp-intro")} onToggle={() => toggleSection("pp-intro")} />
          <div className={urnDetailsTheme.processSectionCard}>
            {isExpanded("pp-intro") ? (
              <div className="space-y-6 p-6 text-sm text-gray-700 dark:text-gray-300">
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <h4 className={urnDetailsTheme.blockTitle}>Intent:</h4>
                    <p>To enhance the performance of the product during its use thereby leading to environmental benefits.</p>
                  </div>
                  <div className="space-y-1.5">
                    <h4 className={urnDetailsTheme.blockTitle}>Compliance Options</h4>
                    <p>
                      Carry out the testing of the product for the specified performance parameters as per the product specific
                      GreenPro standard and produce the test certificates.
                    </p>
                    <ul className="list-disc space-y-1 pl-5 text-gray-600 dark:text-gray-400">
                      <li>
                        Tests can be carried out in laboratories accredited by NABL as per standards for testing or equivalent internationally accepted standards.
                      </li>
                      <li>
                        If the product testing has been carried out in a NABL accredited laboratory owned by the product manufacturer within the last one year,
                        submit the details of test procedures and methodology for verification.
                      </li>
                      <li>
                        If the relevant testing facility is not available in India, testing can be done in a foreign laboratory recognized by an international
                        accreditation agency or their local government.
                      </li>
                      <li>
                        If the product has already adopted any other internationally recognized Type I Ecolabel and tested relevant performance parameters, the testing need not be repeated again. The manufacturer has to produce the details of validity of the Ecolabel and the test certificates of performance parameters.
                      </li>
                    </ul>
                  </div>
                  <div className="space-y-1.5">
                    <h4 className={urnDetailsTheme.blockTitle}>Award of Points</h4>
                    <p>Credit points allotted for product performance will vary depending upon the product category.</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <p className="text-sm text-gray-700 dark:text-gray-300">Performance parameters of some product categories are as below,</p>
                  <div className={urnDetailsTheme.tableWrap}>
                    <table className="w-full">
                      <thead>
                        <tr className="bg-gray-50 dark:bg-gray-950/50">
                          <th className="w-16 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">S. NO</th>
                          <th className="w-1/4 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Product Category</th>
                          <th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Product Performance Parameters</th>
                        </tr>
                      </thead>
                      <tbody>
                        {performanceParameterRows.map((row) => (
                          <tr key={`pp-param-${row.sNo}`} className="border-t border-gray-100 dark:border-gray-800">
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300">{row.sNo}</td>
                            <td className="p-3 text-sm font-medium text-gray-800 dark:text-gray-200">{row.category}</td>
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300">{row.parameter}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Refer the respective product category specific GreenPro standard for further details and allocation of credit points.
                  </p>
                </div>
              </div>
            ) : null}
            <div
              className={cn(
                "space-y-4 p-4",
                isExpanded("pp-intro") && "border-t border-border-subtle",
              )}
            >
              <div className="space-y-4">
                {productPerformanceTestReportRows.length === 0 ? (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="space-y-1.5">
                      <UrnLabel className="normal-case text-gray-500">Product Name</UrnLabel>
                      <UrnInput readOnly value="" className="h-10 bg-gray-50/80 dark:bg-gray-950/50" />
                    </div>
                    <div className="space-y-1.5">
                      <UrnLabel className="normal-case text-gray-500">File Name of the Test Report</UrnLabel>
                      <UrnInput readOnly value="" className="h-10 bg-gray-50/80 dark:bg-gray-950/50" />
                    </div>
                  </div>
                ) : (
                  productPerformanceTestReportRows.map((row, idx) => (
                    <div
                      key={`pp-test-report-${idx}`}
                      className={cn(urnDetailsTheme.contentCard, "space-y-3 bg-surface-muted/70")}
                    >
                      {productPerformanceTestReportRows.length > 1 ? (
                        <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-[#2d5a45] dark:bg-emerald-950/60 dark:text-emerald-300">
                          Test report #{idx + 1}
                        </span>
                      ) : null}
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div className="space-y-1.5">
                          <UrnLabel className="normal-case text-gray-500">Product Name</UrnLabel>
                          <UrnInput readOnly value={row.productName} className="h-10 bg-gray-50/80 dark:bg-gray-950/50" />
                        </div>
                        <div className="space-y-1.5">
                          <UrnLabel className="normal-case text-gray-500">File Name of the Test Report</UrnLabel>
                          <UrnInput readOnly value={row.testReportFileName} className="h-10 bg-gray-50/80 dark:bg-gray-950/50" />
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
              <h4 className="text-sm font-bold text-gray-900 dark:text-gray-100">Upload: Product Performance Test Reports</h4>
              <ReadOnlyUrnDocumentsTable rows={docs} emptyLabel="No product performance test report uploaded yet." />
            </div>
          </div>
        </div>
      </motion.div>
    );
  };

  const renderRawMaterials = () => {
    const visibleSteps = visibleRawMaterialStepsForReview;
    const rawMaterialsReviewProgress = (() => {
      if (visibleSteps.length === 0) {
        return { decided: 0, total: 0, pct: 0, activeIndex: 0 };
      }
      let decided = 0;
      for (const stepId of visibleSteps) {
        const status = getTabReviewStatus(tabReviewStatusMap, "raw-materials", stepId);
        if (status === 1 || status === 2) decided += 1;
      }
      const activeIndex = Math.max(0, visibleSteps.indexOf(activeRawStep));
      const pct =
        visibleSteps.length <= 1
          ? decided > 0
            ? 100
            : 0
          : Math.round((activeIndex / (visibleSteps.length - 1)) * 100);
      return { decided, total: visibleSteps.length, pct, activeIndex };
    })();
    const stepConfigs: Record<number, { title: string; dataKey: string; docForm: string; docSubsections: string[] }> = {
      1: { title: "Elimination of Hazardous Substances", dataKey: "raw_materials_hazardous_products", docForm: "raw_materials_hazardous_products", docSubsections: ["products_test_report", "supporting_documents", "raw_materials_3_1"] },
      2: { title: "Recycled Content", dataKey: "raw_materials_recycled_content", docForm: "raw_materials_recycled_content", docSubsections: ["supporting_documents"] },
      3: { title: "Regional Materials", dataKey: "raw_materials_regional_materials", docForm: "raw_materials_regional_materials", docSubsections: ["supporting_documents"] },
      4: { title: "Rapidly Renewable Materials", dataKey: "raw_materials_rapidly_renewable_materials", docForm: "raw_materials_rapidly_renewable_materials", docSubsections: ["supporting_documents"] },
      5: { title: "Green Supply Chain Management", dataKey: "raw_materials_green_supply", docForm: "raw_materials_green_supply", docSubsections: ["supporting_documents"] },
      6: { title: "Elimination of Formaldehyde", dataKey: "raw_materials_elimination_of_formaldehyde", docForm: "raw_materials_elimination_of_formaldehyde", docSubsections: ["supporting_documents"] },
      7: { title: "Recovery", dataKey: "raw_materials_recovery", docForm: "raw_materials_recovery", docSubsections: ["supporting_documents"] },
      8: { title: "Elimination of Ozone Depleting / Global Warming Substances", dataKey: "raw_materials_elimination_of_ozone_depleting_global_warming_substances", docForm: "raw_materials_elimination_of_ozone_depleting_global_warming_substances", docSubsections: ["supporting_documents"] },
      9: { title: "Elimination of Prohibited Flame Retardants", dataKey: "raw_materials_elimination_of_prohibited_flame", docForm: "raw_materials_elimination_of_prohibited_flame", docSubsections: ["supporting_documents"] },
      10: { title: "Elimination of Prohibited Flame Solvents", dataKey: "raw_materials_elimination_of_prohibited_flame_solvents", docForm: "raw_materials_elimination_of_prohibited_flame_solvents", docSubsections: ["supporting_documents"] },
      11: { title: "Reduce Environmental Impacts", dataKey: "raw_materials_reduce_environmental", docForm: "raw_materials_reduce_environmental", docSubsections: ["supporting_documents"] },
      12: { title: "Utilization of Alternative Raw Materials", dataKey: "raw_materials_utilization", docForm: "raw_materials_utilization", docSubsections: ["supporting_documents"] },
      13: { title: "Optimization of Raw Mix", dataKey: "raw_materials_optimization_of_raw_mix", docForm: "raw_materials_raw_mix_optimization", docSubsections: ["supporting_documents"] },
      14: { title: "Additives", dataKey: "raw_materials_additives", docForm: "raw_materials_additives", docSubsections: ["supporting_documents"] },
      15: { title: "Utilization RMC Alternative Raw Materials", dataKey: "raw_materials_utilization_rmc", docForm: "raw_materials_rmc_alternative_raw_materials", docSubsections: ["supporting_documents"] },
    };
    const activeCfg = stepConfigs[activeRawStep] ?? stepConfigs[visibleSteps[0] ?? 1];
    const activeRows = processBundles.rawMaterialsData[activeCfg?.dataKey ?? ""] ?? [];
    const activeDocs = activeCfg
      ? mapDocsToRowsBySubsections(
          processBundles.rawMaterialsDocs,
          activeCfg.docForm,
          activeCfg.docSubsections,
          documentStreamContext,
        )
      : [];
    const regionalDocs = mapDocsToRowsBySubsections(
      processBundles.rawMaterialsDocs,
      "raw_materials_regional_materials",
      ["supporting_documents"],
      documentStreamContext,
    );
    const rapidlyDocs = mapDocsToRowsBySubsections(
      processBundles.rawMaterialsDocs,
      "raw_materials_rapidly_renewable_materials",
      ["supporting_documents"],
      documentStreamContext,
    );
    const recoveryDocs = mapDocsToRowsBySubsections(
      processBundles.rawMaterialsDocs,
      "raw_materials_recovery",
      ["supporting_documents"],
      documentStreamContext,
    );
    const isRapidlyStyleStep = activeCfg?.dataKey === "raw_materials_rapidly_renewable_materials";
    const isRegionalStyleStep = activeCfg?.dataKey === "raw_materials_regional_materials";
    const isGreenSupplyStep = activeCfg?.dataKey === "raw_materials_green_supply";
    const isAdditivesStep = activeCfg?.dataKey === "raw_materials_additives";
    const isFormaldehydeStep = activeCfg?.dataKey === "raw_materials_elimination_of_formaldehyde";
    const isRecoveryStep = activeCfg?.dataKey === "raw_materials_recovery";
    const isOzoneStep = activeCfg?.dataKey === "raw_materials_elimination_of_ozone_depleting_global_warming_substances";
    const isProhibitedFlameStep = activeCfg?.dataKey === "raw_materials_elimination_of_prohibited_flame";
    const isProhibitedFlameSolventsStep = activeCfg?.dataKey === "raw_materials_elimination_of_prohibited_flame_solvents";
    const isReduceEnvironmentalStep = activeCfg?.dataKey === "raw_materials_reduce_environmental";
    const isUtilizationStep = activeCfg?.dataKey === "raw_materials_utilization";
    const isRawMixOptimizationStep = activeCfg?.dataKey === "raw_materials_optimization_of_raw_mix";
    const isUtilizationRmcStep = activeCfg?.dataKey === "raw_materials_utilization_rmc";
    const greenSupplyDocs = mapDocsToRowsBySubsections(
      processBundles.rawMaterialsDocs,
      "raw_materials_green_supply",
      ["supporting_documents"],
      documentStreamContext,
    );
    const greenSupplyRows = processBundles.rawMaterialsData.raw_materials_green_supply ?? [];
    const greenSupplyPrimary = greenSupplyRows[0] ?? {};
    const prohibitedFlameRows = processBundles.rawMaterialsData.raw_materials_elimination_of_prohibited_flame ?? [];
    const prohibitedFlamePrimary = prohibitedFlameRows[0] ?? {};
    const prohibitedFlameSolventRows = processBundles.rawMaterialsData.raw_materials_elimination_of_prohibited_flame_solvents ?? [];
    const prohibitedFlameSolventPrimary = prohibitedFlameSolventRows[0] ?? {};
    const prohibitedFlameSolventProductsRaw =
      processBundles.rawMaterialsData.raw_materials_elimination_of_prohibited_flame_solvents_products ?? [];
    const prohibitedFlameSolventProducts = Array.from(
      new Map(
        prohibitedFlameSolventProductsRaw.map((p, idx) => {
          const idKey =
            (typeof p._id === "string" && p._id) ||
            String(
              p.rawMaterialsEliminationProhibitedFlameSolventsProductsId ??
              `${p.productsName ?? "prod"}-${p.productsTestReport ?? "report"}-${idx}`
            );
          return [idKey, p] as const;
        })
      ).values()
    );
    const additivesUnitRowsRaw = additivesRowsFromRawMaterialsData(processBundles.rawMaterialsData);
    const additivesUnits = normalizeAdditivesRowsForAdmin(additivesUnitRowsRaw, { ensureMinimumOne: true });
    const reduceEnvironmentalRowsRaw = processBundles.rawMaterialsData.raw_materials_reduce_environmental ?? [];
    const reduceEnvironmentalRows = Array.from(
      new Map(
        reduceEnvironmentalRowsRaw.map((row, idx) => {
          const idKey =
            (typeof row._id === "string" && row._id) ||
            String(row.rawMaterialsReduceEnvironmentalId ?? `${row.location ?? "mine"}-${idx}`);
          return [idKey, row] as const;
        })
      ).values()
    );
    const utilizationRowsRaw = utilizationDetailRecordsFromRawMaterialsData(processBundles.rawMaterialsData);
    const utilizationDetailsText = pickDetailsText(utilizationRowsRaw);
    const utilizationUnitRowsRaw = processBundles.rawMaterialsData.raw_materials_utilization_manufacturing_units ?? [];
    const utilizationUnitRows = Array.from(
      new Map(
        utilizationUnitRowsRaw.map((row, idx) => {
          const idKey =
            (typeof row._id === "string" && row._id) ||
            String(row.rawMaterialsUtilizationManufacturingUnitsId ?? `${row.unitName ?? "unit"}-${row.year ?? "year"}-${idx}`);
          return [idKey, row] as const;
        })
      ).values()
    )
      .map((row, idx) => {
        const row1 = parseOptionalNumber(row.totalQuantityRawMaterialsUsed ?? row.row1 ?? row.yeardata1);
        const row2 = parseOptionalNumber(row.totalQuantityAlternativeRawMaterialsUsed ?? row.row2 ?? row.yeardata2);
        const computedPercent = row1 !== null && row1 > 0 && row2 !== null ? (row2 / row1) * 100 : null;
        const unitPercent = computedPercent ?? parseOptionalNumber(row.row3 ?? row.yeardata3);
        const productionLatestYear = parseOptionalNumber(
          row.production_latest_year ?? row.latest_year_production ?? row.latestYearProduction ?? row.productionLatestYear ?? row.latestYear
        );
        const unitName =
          (typeof row.unitName === "string" && row.unitName.trim()) ||
          (typeof row.manufacturingUnitName === "string" && row.manufacturingUnitName.trim()) ||
          `Unit ${idx + 1}`;
        const year = parseOptionalNumber(row.year);
        const measurementUnit1 = String(row.unitOfMeasurement1 ?? row.uom1 ?? row.unit1 ?? row.unitName ?? "—");
        const measurementUnit2 = String(row.unitOfMeasurement2 ?? row.uom2 ?? row.unit2 ?? row.unitName ?? "—");
        const effectiveProductionLatestYear = productionLatestYear ?? row1;
        return { unitName, year, row1, row2, unitPercent, productionLatestYear: effectiveProductionLatestYear, measurementUnit1, measurementUnit2 };
      })
      .sort((a, b) => (a.year ?? 0) - (b.year ?? 0));
    const weightedAverageUtilization = (() => {
      let weightedSum = 0;
      let productionSum = 0;
      for (const row of utilizationUnitRows) {
        if (row.unitPercent === null || row.productionLatestYear === null || row.productionLatestYear <= 0) continue;
        weightedSum += row.unitPercent * row.productionLatestYear;
        productionSum += row.productionLatestYear;
      }
      if (productionSum <= 0) return null;
      return Number((weightedSum / productionSum).toFixed(2));
    })();
    const rawMixRowsRaw = processBundles.rawMaterialsData.raw_materials_optimization_of_raw_mix ?? [];
    const rawMixRows = Array.from(
      new Map(
        rawMixRowsRaw.map((row, idx) => {
          const idKey =
            (typeof row._id === "string" && row._id) ||
            String(row.rawMaterialsOptimizationOfRawMixId ?? `${row.unitName ?? "unit"}-${row.year ?? "year"}-${idx}`);
          return [idKey, row] as const;
        })
      ).values()
    )
      .map((row, idx) => {
        const row1 = parseOptionalNumber(row.totalQuantityLimestoneUsed ?? row.row1 ?? row.yeardata1);
        const row2 = parseOptionalNumber(row.totalQuantityLowQualityLimestoneUsed ?? row.row2 ?? row.yeardata2);
        const computedPercent = row1 !== null && row1 > 0 && row2 !== null ? (row2 / row1) * 100 : null;
        const unitPercent = computedPercent ?? parseOptionalNumber(row.row3 ?? row.yeardata3);
        const productionLatestYear = parseOptionalNumber(
          row.production_latest_year ?? row.latest_year_production ?? row.latestYearProduction ?? row.productionLatestYear ?? row.latestYear
        );
        const unitName =
          (typeof row.unitName === "string" && row.unitName.trim()) ||
          (typeof row.manufacturingUnitName === "string" && row.manufacturingUnitName.trim()) ||
          `Unit ${idx + 1}`;
        const year = parseOptionalNumber(row.year);
        const measurementUnit1 = String(row.unitOfMeasurement1 ?? row.uom1 ?? row.unit1 ?? row.unitName ?? "—");
        const measurementUnit2 = String(row.unitOfMeasurement2 ?? row.uom2 ?? row.unit2 ?? row.unitName ?? "—");
        const effectiveProductionLatestYear = productionLatestYear ?? row1;
        return { unitName, year, row1, row2, unitPercent, productionLatestYear: effectiveProductionLatestYear, measurementUnit1, measurementUnit2 };
      })
      .sort((a, b) => (a.year ?? 0) - (b.year ?? 0));
    const weightedAverageRawMix = (() => {
      let weightedSum = 0;
      let productionSum = 0;
      for (const row of rawMixRows) {
        if (row.unitPercent === null || row.productionLatestYear === null || row.productionLatestYear <= 0) continue;
        weightedSum += row.unitPercent * row.productionLatestYear;
        productionSum += row.productionLatestYear;
      }
      if (productionSum <= 0) return null;
      return Number((weightedSum / productionSum).toFixed(2));
    })();
    const utilizationRmcRowsRaw = processBundles.rawMaterialsData.raw_materials_utilization_rmc ?? [];
    const utilizationRmcRows = Array.from(
      new Map(
        utilizationRmcRowsRaw.map((row, idx) => {
          const idKey =
            (typeof row._id === "string" && row._id) ||
            String(row.rawMaterialsUtilizationRmcId ?? `rmc-${idx}`);
          return [idKey, row] as const;
        })
      ).values()
    );
    const utilizationRmcPrimary = utilizationRmcRows
      .slice()
      .sort((a, b) => parseDateMs(b.updatedDate) - parseDateMs(a.updatedDate))[0] ?? null;
    const additivesUnitsForAggregate = normalizeAdditivesRowsForAdmin(additivesUnitRowsRaw);
    const additivesRatioCards = aggregateAdditivesPercentages(additivesUnitsForAggregate);
    const hazardousRowsRaw = processBundles.rawMaterialsData.raw_materials_hazardous_products ?? [];
    const hazardousRowsDeduped = Array.from(
      new Map(
        hazardousRowsRaw.map((row, idx) => {
          const idKey =
            (typeof row._id === "string" && row._id) ||
            String(row.rawMaterialsHazardousProductsId ?? `${row.productsName ?? "prod"}-${row.productsTestReport ?? "report"}-${idx}`);
          return [idKey, row] as const;
        })
      ).values()
    );
    const formaldehydeRows = processBundles.rawMaterialsData.raw_materials_elimination_of_formaldehyde ?? [];
    const formaldehydePrimary = formaldehydeRows[0] ?? {};
    const displayedDocs = isRegionalStyleStep
      ? regionalDocs
      : isRapidlyStyleStep
        ? rapidlyDocs
        : isRecoveryStep
          ? recoveryDocs
          : isGreenSupplyStep
            ? greenSupplyDocs
            : activeDocs;
    const stepComment = rawStepComments[activeRawStep] ?? {
      commentHtml: "",
      technicalHtml: "",
      credits: "",
      maxCredits: "",
    };
    const isFinalReviewStage = showAdminReviewCreditsFields;
    const saveStepComment = async (
      stepId: number,
      draftOverride?: { commentHtml: string; technicalHtml: string; credits: string; maxCredits: string }
    ) => {
      if (adminProcessCommentsReadOnly || !urnForApi) return;
      setRawStepSubmitting(stepId);
      try {
        const draft = draftOverride ?? rawStepComments[stepId] ?? {
          commentHtml: "",
          technicalHtml: "",
          credits: "",
          maxCredits: "",
        };
        await api.post(PROCESS_COMMENTS_POST_PATH, {
          urnNo: urnForApi,
          [rawMaterialCommentField(stepId)]: buildSectionCommentPayload(
            draft.commentHtml,
            draft.technicalHtml,
            isFinalReviewStage
              ? { credits: draft.credits, maxCredits: draft.maxCredits }
              : undefined
          ),
        });
        toast.success(`Step ${stepId} comment saved.`);
        await loadProcessComments();
      } catch (e) {
        if (axios.isAxiosError(e)) toast.error(formatApiError(e));
        else toast.error("Failed to save step comment.");
      } finally {
        setRawStepSubmitting(null);
      }
    };

    const recycledRows = processBundles.rawMaterialsData.raw_materials_recycled_content ?? [];
    const recycledRowsDeduped = Array.from(
      new Map(
        recycledRows.map((row, idx) => {
          const idKey =
            (typeof row._id === "string" && row._id) ||
            String(row.rawMaterialsRecycledContentId ?? `${row.unitName ?? "unit"}-${row.year ?? "year"}-${idx}`);
          return [idKey, row] as const;
        })
      ).values()
    );

    const recycledRowsNormalized = recycledRowsDeduped.map((row, idx) => {
      const row1 = parseOptionalNumber(
        row.totalQuantityRawMaterialsUsed ?? row.totalRawMaterialsUsed ?? row.row1 ?? row.yeardata1
      );
      const row2 = parseOptionalNumber(
        row.totalQuantityRecycledContentUsed ?? row.totalRecycledContentUsed ?? row.row2 ?? row.yeardata2
      );
      const computedPercent = row1 !== null && row1 > 0 && row2 !== null ? (row2 / row1) * 100 : null;
      const unitPercent =
        computedPercent ??
        parseOptionalNumber(row.percentageRecycledContent ?? row.finalPercent ?? row.row3 ?? row.yeardata3);
      const productionLatestYear = parseOptionalNumber(
        row.production_latest_year ?? row.latest_year_production ?? row.latestYearProduction ?? row.productionLatestYear ?? row.latestYear
      );
      const year = parseOptionalNumber(row.year);
      const unitName =
        (typeof row.unitName === "string" && row.unitName.trim()) ||
        (typeof row.manufacturingUnitName === "string" && row.manufacturingUnitName.trim()) ||
        (typeof row.unit === "string" && row.unit.trim()) ||
        `Unit ${idx + 1}`;
      const measurementUnit1 = formatRecycledContentMeasurementUnit(
        row.unitOfMeasurement1 ?? row.uom1 ?? row.unit1
      );
      const measurementUnit2 = formatRecycledContentMeasurementUnit(
        row.unitOfMeasurement2 ?? row.uom2 ?? row.unit2
      );
      const effectiveProductionLatestYear = productionLatestYear ?? row1;
      return { unitName, year, row1, row2, unitPercent, productionLatestYear: effectiveProductionLatestYear, measurementUnit1, measurementUnit2 };
    });

    const recycledUnitCards = recycledRowsNormalized.slice().sort((a, b) => (a.year ?? 0) - (b.year ?? 0));

    const weightedAverageRecycledContent = (() => {
      let weightedSum = 0;
      let productionSum = 0;
      for (const row of recycledUnitCards) {
        if (
          row.unitPercent === null ||
          row.productionLatestYear === null ||
          row.productionLatestYear <= 0
        ) continue;
        weightedSum += row.unitPercent * row.productionLatestYear;
        productionSum += row.productionLatestYear;
      }
      if (productionSum <= 0) return null;
      return Number((weightedSum / productionSum).toFixed(2));
    })();

    const regionalRowsRaw = processBundles.rawMaterialsData.raw_materials_regional_materials ?? [];
    const regionalRowsDeduped = Array.from(
      new Map(
        regionalRowsRaw.map((row, idx) => {
          const idKey =
            (typeof row._id === "string" && row._id) ||
            String(row.rawMaterialsRegionalMaterialsId ?? `${row.unitName ?? "unit"}-${row.year ?? "year"}-${idx}`);
          return [idKey, row] as const;
        })
      ).values()
    );
    const regionalUnitCards = regionalRowsDeduped
      .map((row, idx) => {
        const row1 = parseOptionalNumber(row.totalQuantityRawMaterialsUsed ?? row.row1 ?? row.yeardata1);
        const row2 = parseOptionalNumber(row.totalQuantityRegionalMaterialsUsed ?? row.row2 ?? row.yeardata2);
        const computedPercent = row1 !== null && row1 > 0 && row2 !== null ? (row2 / row1) * 100 : null;
        const unitPercent = computedPercent ?? parseOptionalNumber(row.row3 ?? row.yeardata3);
        const productionLatestYear = parseOptionalNumber(
          row.production_latest_year ?? row.latest_year_production ?? row.latestYearProduction ?? row.productionLatestYear ?? row.latestYear
        );
        const unitName =
          (typeof row.unitName === "string" && row.unitName.trim()) ||
          (typeof row.manufacturingUnitName === "string" && row.manufacturingUnitName.trim()) ||
          (typeof row.unit === "string" && row.unit.trim()) ||
          `Unit ${idx + 1}`;
        const year = parseOptionalNumber(row.year);
        const measurementUnit1 = formatRecycledContentMeasurementUnit(
          row.unitOfMeasurement1 ?? row.uom1 ?? row.unit1
        );
        const measurementUnit2 = formatRecycledContentMeasurementUnit(
          row.unitOfMeasurement2 ?? row.uom2 ?? row.unit2
        );
        const effectiveProductionLatestYear = productionLatestYear ?? row1;
        return { unitName, year, row1, row2, unitPercent, productionLatestYear: effectiveProductionLatestYear, measurementUnit1, measurementUnit2 };
      })
      .sort((a, b) => (a.year ?? 0) - (b.year ?? 0));

    const weightedAverageRegionalMaterials = (() => {
      let weightedSum = 0;
      let productionSum = 0;
      for (const row of regionalUnitCards) {
        if (
          row.unitPercent === null ||
          row.productionLatestYear === null ||
          row.productionLatestYear <= 0
        ) continue;
        weightedSum += row.unitPercent * row.productionLatestYear;
        productionSum += row.productionLatestYear;
      }
      if (productionSum <= 0) return null;
      return Number((weightedSum / productionSum).toFixed(2));
    })();

    const rapidlyRowsRaw = processBundles.rawMaterialsData.raw_materials_rapidly_renewable_materials ?? [];
    const rapidlyRowsDeduped = Array.from(
      new Map(
        rapidlyRowsRaw.map((row, idx) => {
          const idKey =
            (typeof row._id === "string" && row._id) ||
            String(row.rawMaterialsRapidlyRenewableMaterialsId ?? `${row.unitName ?? "unit"}-${row.year ?? "year"}-${idx}`);
          return [idKey, row] as const;
        })
      ).values()
    );
    const rapidlyUnitCards = rapidlyRowsDeduped
      .map((row, idx) => {
        const row1 = parseOptionalNumber(row.totalQuantityRawMaterialsUsed ?? row.row1 ?? row.yeardata1);
        const row2 = parseOptionalNumber(row.totalQuantityRapidlyRenewableMaterialsUsed ?? row.row2 ?? row.yeardata2);
        const computedPercent = row1 !== null && row1 > 0 && row2 !== null ? (row2 / row1) * 100 : null;
        const unitPercent = computedPercent ?? parseOptionalNumber(row.row3 ?? row.yeardata3);
        const productionLatestYear = parseOptionalNumber(
          row.production_latest_year ?? row.latest_year_production ?? row.latestYearProduction ?? row.productionLatestYear ?? row.latestYear
        );
        const unitName =
          (typeof row.unitName === "string" && row.unitName.trim()) ||
          (typeof row.manufacturingUnitName === "string" && row.manufacturingUnitName.trim()) ||
          (typeof row.unit === "string" && row.unit.trim()) ||
          `Unit ${idx + 1}`;
        const year = parseOptionalNumber(row.year);
        const measurementUnit1 = formatRecycledContentMeasurementUnit(
          row.unitOfMeasurement1 ?? row.uom1 ?? row.unit1
        );
        const measurementUnit2 = formatRecycledContentMeasurementUnit(
          row.unitOfMeasurement2 ?? row.uom2 ?? row.unit2
        );
        const effectiveProductionLatestYear = productionLatestYear ?? row1;
        return { unitName, year, row1, row2, unitPercent, productionLatestYear: effectiveProductionLatestYear, measurementUnit1, measurementUnit2 };
      })
      .sort((a, b) => (a.year ?? 0) - (b.year ?? 0));

    const weightedAverageRapidlyRenewable = (() => {
      let weightedSum = 0;
      let productionSum = 0;
      for (const row of rapidlyUnitCards) {
        if (
          row.unitPercent === null ||
          row.productionLatestYear === null ||
          row.productionLatestYear <= 0
        ) continue;
        weightedSum += row.unitPercent * row.productionLatestYear;
        productionSum += row.productionLatestYear;
      }
      if (productionSum <= 0) return null;
      return Number((weightedSum / productionSum).toFixed(2));
    })();

    const recoveryRowsRaw = processBundles.rawMaterialsData.raw_materials_recovery ?? [];
    const recoveryRowsDeduped = Array.from(
      new Map(
        recoveryRowsRaw.map((row, idx) => {
          const idKey =
            (typeof row._id === "string" && row._id) ||
            String(row.rawMaterialsRecoveryId ?? `${row.unitName ?? "unit"}-${row.year ?? "year"}-${idx}`);
          return [idKey, row] as const;
        })
      ).values()
    );
    const recoveryUnitCards = recoveryRowsDeduped
      .map((row, idx) => {
        const row1 = parseOptionalNumber(row.totalQuantityBrokenSolarCellsGenerated ?? row.row1 ?? row.yeardata1);
        const row2 = parseOptionalNumber(row.totalQuantityBrokenSolarCellsRecycled ?? row.row2 ?? row.yeardata2);
        const computedPercent = row1 !== null && row1 > 0 && row2 !== null ? (row2 / row1) * 100 : null;
        const unitPercent = computedPercent ?? parseOptionalNumber(row.row3 ?? row.yeardata3);
        const productionLatestYear = parseOptionalNumber(
          row.production_latest_year ?? row.latest_year_production ?? row.latestYearProduction ?? row.productionLatestYear ?? row.latestYear
        );
        const unitName =
          (typeof row.unitName === "string" && row.unitName.trim()) ||
          (typeof row.manufacturingUnitName === "string" && row.manufacturingUnitName.trim()) ||
          (typeof row.unit === "string" && row.unit.trim()) ||
          `Unit ${idx + 1}`;
        const year = parseOptionalNumber(row.year);
        const measurementUnit1 = formatSolarRecoveryMeasurementUnit(
          row.unitOfMeasurement1 ?? row.uom1 ?? row.unit1
        );
        const measurementUnit2 = formatSolarRecoveryMeasurementUnit(
          row.unitOfMeasurement2 ?? row.uom2 ?? row.unit2
        );
        const effectiveProductionLatestYear = productionLatestYear ?? row1;
        return { unitName, year, row1, row2, unitPercent, productionLatestYear: effectiveProductionLatestYear, measurementUnit1, measurementUnit2 };
      })
      .sort((a, b) => (a.year ?? 0) - (b.year ?? 0));

    const weightedAverageRecovery = (() => {
      let weightedSum = 0;
      let productionSum = 0;
      for (const row of recoveryUnitCards) {
        if (
          row.unitPercent === null ||
          row.productionLatestYear === null ||
          row.productionLatestYear <= 0
        ) continue;
        weightedSum += row.unitPercent * row.productionLatestYear;
        productionSum += row.productionLatestYear;
      }
      if (productionSum <= 0) return null;
      return Number((weightedSum / productionSum).toFixed(2));
    })();

    const fmt = (n: number | null, digits = 2) => (n === null ? "—" : n.toFixed(digits));
    const rmStepIntroExpanded = isExpanded(`rm-step-${activeRawStep}-intro`);
    const rmStepDataClass = cn(
      "space-y-4",
      rmStepIntroExpanded && "border-t border-border-subtle pt-4",
    );

    return (
      <motion.div {...fadeIn(0.05)} className="space-y-6">
        <div className="space-y-4">
          <SectionHeader
            title="Raw Materials - Introduction"
            icon={Droplets}
            expanded={isExpanded("rm-intro")}
            onToggle={() => toggleSection("rm-intro")}
          />
          {isExpanded("rm-intro") ? (
            <div className="space-y-4 border-t border-gray-100 px-1 pt-4 dark:border-gray-800">
              <div className="space-y-3 text-sm text-gray-700 dark:text-gray-300">
                <p>
                  Raw materials contribute significantly for the green performance of a final product. When a manufacturer intends
                  to manufacture green products, it is important to utilize raw materials which are green in terms of lower emissions
                  to air, water & land and which do not cause ill effects on human health.
                </p>
                <h5 className={urnDetailsTheme.subheading}>Toxic or Hazardous Substances:</h5>
                <p>
                  If the raw materials contain toxic or hazardous substances, the end product also is most likely to be toxic.
                  Some of the hazardous substances which are commonly part of raw materials include heavy metals such as Mercury,
                  Lead, Cadmium, Hexavalent Chromium and Arsenic.
                </p>
                <h5 className={urnDetailsTheme.subheading}>Recycled Content (or) Industrial Waste:</h5>
                <p>
                  Natural resources are scarce and utilization of only virgin materials for manufacturing of products leads to faster
                  depletion of natural resources. At the end of life, products are often sent to landfills which contributes further
                  to environmental burden.
                </p>
                <p className="text-gray-600 dark:text-gray-400">
                  Complete the following steps to document raw material disclosure for this product.
                </p>
              </div>
            </div>
          ) : null}

          {visibleSteps.length > 0 ? (
            <div className={cn(urnDetailsTheme.processSectionCard, "p-4")}>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm text-gray-600 dark:text-gray-400">
                <span>
                  Step <strong className="text-gray-900 dark:text-gray-100">{activeRawStep}</strong> of{" "}
                  {visibleSteps.length}
                  {stepConfigs[activeRawStep]?.title ? (
                    <span className="hidden sm:inline"> — {stepConfigs[activeRawStep].title}</span>
                  ) : null}
                </span>
                <span>
                  {rawMaterialsReviewProgress.decided}/{rawMaterialsReviewProgress.total} reviewed
                </span>
              </div>
              <div className="relative mb-1">
                <div className="absolute left-0 right-0 top-4 h-0.5 bg-gray-200 dark:bg-gray-700" />
                <div
                  className="absolute left-0 top-4 h-0.5 bg-[#15803d] transition-all duration-300"
                  style={{ width: `${rawMaterialsReviewProgress.pct}%` }}
                />
                <div className="relative flex items-center justify-between gap-1">
                  {visibleSteps.map((stepId) => {
                    const isCurrent = activeRawStep === stepId;
                    const stepReviewStatus = getTabReviewStatus(tabReviewStatusMap, "raw-materials", stepId);
                    return (
                      <button
                        key={`rm-step-progress-${stepId}`}
                        type="button"
                        onClick={() => setActiveRawStep(stepId)}
                        title={stepConfigs[stepId]?.title ?? `Step ${stepId}`}
                        className={cn(
                          "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold transition",
                          isCurrent
                            ? "border-[#15803d] bg-[#15803d] text-white shadow-sm"
                            : stepReviewStatus === 2
                              ? "border-red-400 bg-red-50 text-red-700 dark:border-red-700 dark:bg-red-950/40 dark:text-red-300"
                              : stepReviewStatus === 1
                                ? "border-emerald-400 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                                : "border-gray-300 bg-white text-gray-700 hover:border-gray-400 dark:border-gray-600 dark:bg-gray-900 dark:text-gray-200"
                        )}
                        aria-label={`Open raw material step ${stepId}: ${stepConfigs[stepId]?.title ?? ""}`}
                        aria-current={isCurrent ? "step" : undefined}
                      >
                        {stepId}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : null}

          <div className="space-y-5 p-1">

              {renderTabReviewActions("raw-materials", activeRawStep)}

              {(!readOnly ||
                hasMeaningfulAdminSectionReviewContent(stepComment, {
                  includeCredits: showAdminReviewCreditsFields,
                })) && (
              <div className={urnDetailsTheme.tableWrap}>
                <SectionHeader
                  title={`Admin comments — step ${activeRawStep}`}
                  expanded={isExpanded(`rm-step-comment-${activeRawStep}`)}
                  onToggle={() => toggleSection(`rm-step-comment-${activeRawStep}`)}
                />
                {isExpanded(`rm-step-comment-${activeRawStep}`) ? (
                  <div className="space-y-2 border-t border-border-subtle p-4">
                    <AdminRichReviewSection
                      embedded
                      dataKey={`${urnForApi ?? ""}-raw-step-${activeRawStep}`}
                      initialCommentHtml={stepComment.commentHtml}
                      initialTechnicalHtml={stepComment.technicalHtml}
                      initialCredits={stepComment.credits}
                      initialMaxCredits={stepComment.maxCredits}
                      readOnly={adminProcessCommentsReadOnly}
                      showTechnicalAdvisory={showAdminReviewTechnicalAdvisory}
                      showCreditsFields={showAdminReviewCreditsFields}
                      primaryLabel={showAdminReviewCreditsFields ? "Final Review" : "Comment"}
                      secondaryLabel={showAdminReviewCreditsFields ? "Technical Review" : "Technical Advise"}
                      submitLabel={rawStepSubmitting === activeRawStep ? "Saving..." : "Save comment"}
                      submitting={rawStepSubmitting === activeRawStep}
                      commentError={
                        tabReviewCommentErrors[reviewLookupKey("raw-materials", activeRawStep)] ?? null
                      }
                      onCommentChange={() =>
                        setTabReviewCommentErrors((prev) => {
                          const key = reviewLookupKey("raw-materials", activeRawStep);
                          if (!prev[key]) return prev;
                          const next = { ...prev };
                          delete next[key];
                          return next;
                        })
                      }
                      onSubmit={({ commentHtml, technicalHtml, credits, maxCredits }) => {
                        if (adminProcessCommentsReadOnly) return;
                        const draft = { commentHtml, technicalHtml, credits, maxCredits };
                        setRawStepComments((prev) => ({
                          ...prev,
                          [activeRawStep]: draft,
                        }));
                        void saveStepComment(activeRawStep, draft);
                      }}
                    />
                  </div>
                ) : null}
              </div>
              )}

              <div className="space-y-4">
                <SectionHeader
                  icon={Droplets}
                  title={
                    isRegionalStyleStep
                      ? "Regional Materials - Introduction"
                      : isRapidlyStyleStep
                        ? "Rapidly Renewable Materials - Introduction"
                        : isGreenSupplyStep
                          ? "Green Supply Chain Management - Introduction"
                          : isRecoveryStep
                            ? "Recovery of Broken Solar Cells / Modules - Introduction"
                          : isOzoneStep
                            ? "Elimination of Ozone Depleting and Global Warming Substances - Introduction"
                          : isProhibitedFlameStep
                            ? "Elimination of Prohibited Flame Retardants - Introduction"
                          : isProhibitedFlameSolventsStep
                            ? "Elimination of Prohibited Solvents - Introduction"
                          : isReduceEnvironmentalStep
                            ? "Reduce Environmental Impact due to Quarrying - Introduction"
                          : isUtilizationStep
                            ? "Utilization of Alternative Raw Materials - Introduction"
                          : isRawMixOptimizationStep
                            ? "Optimization of Raw Mix - Introduction"
                          : isUtilizationRmcStep
                            ? "Utilization of Alternative Raw Materials (RMC) - Introduction"
                          : isFormaldehydeStep
                            ? "Elimination of Formaldehyde - Introduction"
                          : isAdditivesStep
                            ? "Additives - Introduction"
                      : (activeCfg ? `${activeCfg.title} - Introduction` : "Step")
                  }
                  expanded={isExpanded(`rm-step-${activeRawStep}-intro`)}
                  onToggle={() => toggleSection(`rm-step-${activeRawStep}-intro`)}
                />

                {activeRawStep === 1 ? (
                  rmStepIntroExpanded ? (
                    <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                      <h5 className={urnDetailsTheme.subheading}>Intent:</h5>
                      <p>Eliminate exposure to heavy metals that can lead to long term health effects either through respiration / direct contact.</p>
                      <h5 className={urnDetailsTheme.subheading}>Award Of Points:</h5>
                      <p>
                        Demonstrate product shall not contain mercury, lead, cadmium, hexavalent chromium, arsenic & antimony.
                        Product may contain impurities / traces deriving from raw materials. Sum of all metal concentration
                        shall not exceed 0.1% (1000 ppm) in the final product.
                      </p>
                      <p>Test the product as per the standards specified below and produce the test certificates.</p>
                      <ul className="list-disc pl-5">
                        <li>Lead - ISO 3856-1 or ASTM D 3335</li>
                        <li>Cadmium - ISO 3856-4 or ASTM D 3335</li>
                        <li>Hexavalent Chromium- ISO 3856-5</li>
                        <li>Mercury - ISO 3856-7 or ASTM-D 3624</li>
                      </ul>
                      <p>Refer the respective product standard for further details and allocation of credit points.</p>
                    </div>
                  ) : null
                ) : activeRawStep === 2 ? (
                  <>
                    {rmStepIntroExpanded ? (
                  <div className="space-y-4">
                    <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                      <h5 className={urnDetailsTheme.subheading}>Intent:</h5>
                      <p>Reduce virgin material consumption by increasing use of recycled content in manufacturing process.</p>
                      <h5 className={urnDetailsTheme.subheading}>Award Of Points:</h5>
                      <p>
                        Demonstrate utilization of recycled content (post industrial waste / post consumer waste) in manufacturing
                        process and provide the raw materials consumption for the latest year.
                      </p>
                    </div>

                    <div className={urnDetailsTheme.tableWrap}>
                      <table className="w-full">
                        <thead>
                          <tr className="bg-gray-50 dark:bg-gray-950/50">
                            <th className="w-24 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Credits</th>
                            <th className="w-2/5 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Criteria</th>
                            <th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Credit Points</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr className="border-t border-gray-100 dark:border-gray-800">
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td>
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300">Raw Materials</td>
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td>
                          </tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800">
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300" rowSpan={6}>Credit</td>
                            <td className="p-3 text-sm font-semibold text-gray-700 dark:text-gray-300">Recycled Content</td>
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300" rowSpan={6}>
                              Points will be allotted as per the respective product standard
                            </td>
                          </tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800">
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300">Percentage of recycled content &gt; 5%</td>
                          </tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800">
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300">Percentage of recycled content &gt; 10%</td>
                          </tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800">
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300">Percentage of recycled content &gt; 15%</td>
                          </tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800">
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300">Percentage of recycled content &gt; 20%</td>
                          </tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800">
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300">Percentage of recycled content &gt; 25%</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>

                    <div className="space-y-1">
                      <p className={urnDetailsTheme.blockTitle}>Exemplary Performance:</p>
                      <p className="text-sm text-gray-700 dark:text-gray-300">
                        This credit is eligible for exemplary performance under Innovation Credit, if the recycled content present
                        in the product is exceeding the threshold set by GreenPro.
                      </p>
                    </div>
                  </div>
                    ) : null}
                    <div className={rmStepDataClass}>
                    {recycledUnitCards.length === 0 ? (
                      <p className="text-sm text-gray-500 dark:text-gray-400">No recycled-content unit data submitted.</p>
                    ) : (
                      <div className="space-y-4">
                        {recycledUnitCards.map((row, groupIdx) => {
                          const unitKey = `rm2-unit-group-${groupIdx}`;
                          const unitExpanded = isUnitCardExpanded(unitKey);
                          return (
                            <div key={`rm2-unit-group-${groupIdx}`} className={cn(urnDetailsTheme.contentCard, "space-y-3")}>
                              <button
                                type="button"
                                onClick={() => toggleUnitCard(unitKey)}
                                className={urnDetailsTheme.unitAccordionHeader}
                              >
                                <span>Manufacturing Unit</span>
                                <ChevronRight className={cn("h-4 w-4 transition-transform", unitExpanded && "rotate-90")} />
                              </button>
                              {unitExpanded ? (
                                <>
                              <div className="space-y-1.5">
                                <UrnLabel className="normal-case text-gray-500">Unit Name:</UrnLabel>
                                <UrnInput readOnly value={row.unitName} className="bg-gray-50/80 dark:bg-gray-950/50" />
                              </div>
                              <div className="space-y-1">
                                <p className="text-base font-semibold text-[#4a607e] dark:text-emerald-300">Recycled Content</p>
                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                  {RECYCLED_CONTENT_INTRO_DESCRIPTION}
                                </p>
                              </div>
                              <div className={urnDetailsTheme.tableWrap}>
                                <table className="w-full">
                                  <thead>
                                    <tr className="bg-gray-50 dark:bg-gray-950/50">
                                      <th className="w-14 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">S.No</th>
                                      <th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Parameters</th>
                                      <th className="w-40 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Unit of Measurements</th>
                                      <th className="w-44 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                                        Year: {fmt(row.year ?? null, 0)}
                                      </th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    <tr className="border-t border-gray-100 dark:border-gray-800">
                                      <td className="p-3 text-sm text-gray-700 dark:text-gray-300">1</td>
                                      <td className="p-3 text-sm text-gray-700 dark:text-gray-300">{RECYCLED_CONTENT_PARAMETER_LABELS.totalRawMaterialUsed}</td>
                                      <td className="p-3 text-sm text-gray-700 dark:text-gray-300">{row.measurementUnit1 ?? "—"}</td>
                                      <td className="p-3 text-sm text-gray-700 dark:text-gray-300">{fmt(row.row1 ?? null)}</td>
                                    </tr>
                                    <tr className="border-t border-gray-100 dark:border-gray-800">
                                      <td className="p-3 text-sm text-gray-700 dark:text-gray-300">2</td>
                                      <td className="p-3 text-sm text-gray-700 dark:text-gray-300">{RECYCLED_CONTENT_PARAMETER_LABELS.totalRecycledAndIndustrialWasteUsed}</td>
                                      <td className="p-3 text-sm text-gray-700 dark:text-gray-300">{row.measurementUnit2 ?? "—"}</td>
                                      <td className="p-3 text-sm text-gray-700 dark:text-gray-300">{fmt(row.row2 ?? null)}</td>
                                    </tr>
                                    <tr className="border-t border-gray-100 dark:border-gray-800">
                                      <td className="p-3 text-sm text-gray-700 dark:text-gray-300">3</td>
                                      <td className="p-3 text-sm text-gray-700 dark:text-gray-300">{RECYCLED_CONTENT_PARAMETER_LABELS.percentageRecycledContent}</td>
                                      <td className="p-3 text-sm text-gray-700 dark:text-gray-300">%</td>
                                      <td className="p-3 text-sm text-gray-700 dark:text-gray-300">{fmt(row.unitPercent ?? null)}%</td>
                                    </tr>
                                  </tbody>
                                </table>
                              </div>
                                </>
                              ) : null}
                            </div>
                          );
                        })}
                      </div>
                    )}
                    </div>
                  </>
                ) : isRapidlyStyleStep ? (
                  <>
                    {rmStepIntroExpanded ? (
                  <div className="space-y-4">
                    <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                      <h5 className={urnDetailsTheme.subheading}>Intent:</h5>
                      {RAPIDLY_RENEWABLE_MATERIALS_INTENT_PARAGRAPHS.map((paragraph) => (
                        <p key={paragraph}>{paragraph}</p>
                      ))}
                      <h5 className={urnDetailsTheme.subheading}>Award Of Points:</h5>
                      <p>
                        Demonstrate utilization of rapidly renewable materials in manufacturing process. Provide the raw materials
                        consumption for the last one year along with consumption of rapidly renewable materials.
                      </p>
                    </div>

                    <div className={urnDetailsTheme.tableWrap}>
                      <table className="w-full">
                        <thead><tr className="bg-gray-50 dark:bg-gray-950/50"><th className="w-24 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Credits</th><th className="w-2/5 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Criteria</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Credit Points</th></tr></thead>
                        <tbody>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Raw Materials</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300" rowSpan={6}>Credit</td><td className="p-3 text-sm font-semibold text-gray-700 dark:text-gray-300">Rapidly Renewable Materials</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300" rowSpan={6}>Points will be allotted as per the respective product standard</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Rapidly Renewable Materials 10%</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Rapidly Renewable Materials 20%</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Rapidly Renewable Materials 30%</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Rapidly Renewable Materials 40%</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Rapidly Renewable Materials 50%</td></tr>
                        </tbody>
                      </table>
                    </div>

                    <div className="space-y-1">
                      <p className={urnDetailsTheme.blockTitle}>Exemplary Performance:</p>
                      <p className="text-sm text-gray-700 dark:text-gray-300">This credit is not eligible for exemplary performance under Innovation Credit.</p>
                    </div>
                  </div>
                    ) : null}
                    <div className={rmStepDataClass}>
                    {rapidlyUnitCards.length === 0 ? (
                      <p className="text-sm text-gray-500 dark:text-gray-400">No rapidly-renewable unit data submitted.</p>
                    ) : (
                      <div className="space-y-4">
                        <div className="space-y-1">
                          <p className="text-base font-semibold text-[#4a607e] dark:text-emerald-300">Rapidly Renewable Materials</p>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            {RAPIDLY_RENEWABLE_MATERIALS_INTRO_DESCRIPTION}
                          </p>
                        </div>
                        {rapidlyUnitCards.map((row, idx) => (
                          <div key={`rm3-unit-${idx}`} className={cn(urnDetailsTheme.contentCard, "space-y-3")}>
                            <button
                              type="button"
                              onClick={() => toggleUnitCard(`rm3-unit-${idx}`)}
                              className={urnDetailsTheme.unitAccordionHeader}
                            >
                              <span>Manufacturing Unit</span>
                              <ChevronRight className={cn("h-4 w-4 transition-transform", isUnitCardExpanded(`rm3-unit-${idx}`) && "rotate-90")} />
                            </button>
                            {isUnitCardExpanded(`rm3-unit-${idx}`) ? (
                              <>
                            <div className="space-y-1.5"><UrnLabel className="normal-case text-gray-500">Unit Name:</UrnLabel><UrnInput readOnly value={row.unitName} className="bg-gray-50/80 dark:bg-gray-950/50" /></div>
                            <div className={urnDetailsTheme.tableWrap}>
                              <table className="w-full">
                                <thead><tr className="bg-gray-50 dark:bg-gray-950/50"><th className="w-14 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">S.No</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Parameters</th><th className="w-40 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Unit of Measurements</th><th className="w-44 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Year: {fmt(row.year, 0)}</th></tr></thead>
                                <tbody>
                                  <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">1</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">{RAPIDLY_RENEWABLE_MATERIALS_PARAMETER_LABELS.totalRawMaterialUsed}</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">{row.measurementUnit1 ?? "—"}</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">{fmt(row.row1)}</td></tr>
                                  <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">2</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">{RAPIDLY_RENEWABLE_MATERIALS_PARAMETER_LABELS.totalRapidlyRenewableMaterialsUsed}</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">{row.measurementUnit2 ?? "—"}</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">{fmt(row.row2)}</td></tr>
                                  <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">3</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">{RAPIDLY_RENEWABLE_MATERIALS_PARAMETER_LABELS.percentageRapidlyRenewableMaterials}</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">%</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">{fmt(row.unitPercent)}%</td></tr>
                                </tbody>
                              </table>
                            </div>
                              </>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    )}
                    </div>
                  </>
                ) : isProhibitedFlameStep ? (
                  <>
                    {rmStepIntroExpanded ? (
                  <div className="space-y-4">
                    <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                      <h5 className={urnDetailsTheme.subheading}>Intent:</h5>
                      <p>Encourage the manufacturer to eliminate the use of prohibited flame retardants in the products and explore alternate materials for the same.</p>
                      <h5 className={urnDetailsTheme.subheading}>Award Of Points:</h5>
                      <p>Eliminate the use of prohibited flame retardants in the manufacturing process of products. In the case flame retardants being used in the manufacturing process, the used chemicals shall be properly disposed.</p>
                    </div>

                    <div className={urnDetailsTheme.tableWrap}>
                      <table className="w-full">
                        <thead>
                          <tr className="bg-gray-50 dark:bg-gray-950/50">
                            <th className="w-24 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Credits</th>
                            <th className="w-2/5 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Criteria</th>
                            <th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Credit Points</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr className="border-t border-gray-100 dark:border-gray-800">
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td>
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300">Raw Materials</td>
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td>
                          </tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800">
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300" rowSpan={3}>Credit</td>
                            <td className="p-3 text-sm font-semibold text-gray-700 dark:text-gray-300">Elimination of Prohibited Flame Retardants</td>
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300">4</td>
                          </tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800">
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300">Proper disposal of flame retardants</td>
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300">2</td>
                          </tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800">
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300">Total elimination of flame retardants</td>
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300">4</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>

                    <div className="space-y-1">
                      <p className={urnDetailsTheme.blockTitle}>Exemplary Performance:</p>
                      <p className="text-sm text-gray-700 dark:text-gray-300">This credit is not eligible for exemplary performance under Innovation Credit.</p>
                    </div>
                  </div>
                    ) : null}
                    <div className={rmStepDataClass}>
                    <div className="space-y-1.5">
                      <UrnLabel className="normal-case text-gray-500">
                        Provide The Details Of Measures Implemented For Proper Disposal Of Prohibited Flame Retardants.
                      </UrnLabel>
                      <UrnTextarea
                        readOnly
                        value={String(prohibitedFlamePrimary.measuresImplemented ?? "—")}
                        className="min-h-[120px] bg-gray-50/80 dark:bg-gray-950/50"
                      />
                    </div>
                    </div>
                  </>
                ) : isReduceEnvironmentalStep ? (
                  <>
                    {rmStepIntroExpanded ? (
                  <div className="space-y-4">
                    <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                      <h5 className={urnDetailsTheme.subheading}>Intent:</h5>
                      <p>Minimize the environmental impact during quarrying of minerals and initiate implementation of measures for restoration of the land after the life of the quarry</p>
                      <h5 className={urnDetailsTheme.subheading}>Award Of Points:</h5>
                      <ul className="list-disc pl-5">
                        <li>Compliance to concerned SPCB and CPCB norms to minimize the adverse effects due to noise, vibration, dust and discharges of effluents</li>
                        <li>Demonstrate community engagement on addressing environment impact</li>
                      </ul>
                      <p>Credit points would be awarded on the basis of the demonstration of reduction of environmental impact due to mining as stated below</p>
                    </div>

                    <div className={urnDetailsTheme.tableWrap}>
                      <table className="w-full">
                        <thead><tr className="bg-gray-50 dark:bg-gray-950/50"><th className="w-24 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Credits</th><th className="w-2/5 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Criteria</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Credit Points</th></tr></thead>
                        <tbody>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Raw Materials</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300" rowSpan={9}>Credit</td><td className="p-3 text-sm font-semibold text-gray-700 dark:text-gray-300">Reduce Environmental impact due to Quarrying</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">5</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Projects implemented / Demonstration of efforts towards</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">a.Enhancement of Mines life</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">1</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">b.Top soil conservation (Overburden management)</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">1</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">c.Water table management</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">•Hydrological survey and improvement in water table by 5-10%</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">1</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">d.Restoration of spent mines</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">1</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">e.Green belt development and bio-diversity</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">1</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Efforts taken to minimize the environment impact due to transportation of raw materials</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">5</td></tr>
                        </tbody>
                      </table>
                    </div>

                    <div className="space-y-1">
                      <p className={urnDetailsTheme.blockTitle}>Exemplary Performance:</p>
                      <p className="text-sm text-gray-700 dark:text-gray-300">This credit is not eligible for exemplary performance under Innovation Credit.</p>
                    </div>
                  </div>
                    ) : null}
                    <div className={rmStepDataClass}>
                    {reduceEnvironmentalRows.length === 0 ? (
                      <p className="text-sm text-gray-500 dark:text-gray-400">No mine details submitted.</p>
                    ) : (
                      <div className="space-y-4">
                        {reduceEnvironmentalRows.map((row, idx) => (
                          <div key={`rm11-mine-${idx}`} className={cn(urnDetailsTheme.contentCard, "space-y-3")}>
                            <button
                              type="button"
                              onClick={() => toggleUnitCard(`rm11-mine-${idx}`)}
                              className={urnDetailsTheme.unitAccordionHeader}
                            >
                              <span>Mine</span>
                              <ChevronRight className={cn("h-4 w-4 transition-transform", isUnitCardExpanded(`rm11-mine-${idx}`) && "rotate-90")} />
                            </button>
                            {isUnitCardExpanded(`rm11-mine-${idx}`) ? (
                              <>
                            <div className="space-y-1.5"><UrnLabel className="normal-case text-gray-500">Locations</UrnLabel><UrnInput readOnly value={String(row.location ?? "—")} className="bg-gray-50/80 dark:bg-gray-950/50" /></div>
                            <p className="text-xs text-gray-500 dark:text-gray-400">Provide the details of the measures implemented to reduce environmental impacts due to quarrying</p>
                            <div className="space-y-1.5"><UrnLabel className="normal-case text-gray-500">1.Enhancement of Mines Life</UrnLabel><UrnTextarea readOnly value={String(row.enhancementOfMinesLife ?? "—")} className="min-h-[90px] bg-gray-50/80 dark:bg-gray-950/50" /></div>
                            <div className="space-y-1.5"><UrnLabel className="normal-case text-gray-500">2.Topsoil Conservation / Over burden Management</UrnLabel><UrnTextarea readOnly value={String(row.topsoilConservation ?? "—")} className="min-h-[90px] bg-gray-50/80 dark:bg-gray-950/50" /></div>
                            <div className="space-y-1.5"><UrnLabel className="normal-case text-gray-500">3.Water Table Management</UrnLabel><UrnTextarea readOnly value={String(row.waterTableManagement ?? "—")} className="min-h-[90px] bg-gray-50/80 dark:bg-gray-950/50" /></div>
                            <div className="space-y-1.5"><UrnLabel className="normal-case text-gray-500">4.Restoration of Spent Mines</UrnLabel><UrnTextarea readOnly value={String(row.restorationOfSpentMines ?? "—")} className="min-h-[90px] bg-gray-50/80 dark:bg-gray-950/50" /></div>
                            <div className="space-y-1.5"><UrnLabel className="normal-case text-gray-500">5.Green belt Development and Bio-diversity</UrnLabel><UrnTextarea readOnly value={String(row.greenBeltDevelopmentAndBioDiversity ?? "—")} className="min-h-[90px] bg-gray-50/80 dark:bg-gray-950/50" /></div>
                              </>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    )}
                    </div>
                  </>
                ) : isUtilizationRmcStep ? (
                  <>
                    {rmStepIntroExpanded ? (
                  <div className="space-y-4">
                    <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                      <h5 className={urnDetailsTheme.subheading}>Intent:</h5>
                      <p>Minimize the environmental impacts associated with the use of virgin materials by use of alternate materials like industrial waste</p>
                      <h5 className={urnDetailsTheme.subheading}>Award Of Points:</h5>
                      <p>The raw materials should conform to IS requirements (or) equivalent international standards:</p>
                      <ul className="list-disc pl-5">
                        <li>Fly Ash ( IS 3812 Part 1 )</li>
                        <li>Slag ( IS 16714 )</li>
                        <li>Water ( IS 456 )</li>
                        <li>Aggregate Size ( IS 383 )</li>
                        <li>Silica Fume ( IS 15388 )</li>
                        <li>Chemical admixtures ( IS 9103 )</li>
                        <li>Metakaolin ( IS 16354 )</li>
                        <li>Rice Husk Ash</li>
                        <li>Ultrafine GGBS (IS 16715 )</li>
                      </ul>
                      <p>Please upload the test certificates for the above raw materials.</p>
                    </div>

                    <h4 className="text-xl font-semibold text-[#37567c]">Use Of Supplementary Cementitious Materials (SCM&apos;s)</h4>
                    <p className="text-sm text-gray-700 dark:text-gray-300">Encourage use of Supplementary Cementitious Materials (SCM&apos;s) in concrete production</p>
                    <div className={urnDetailsTheme.tableWrap}>
                      <table className="w-full">
                        <thead><tr className="bg-gray-50 dark:bg-gray-950/50"><th className="w-24 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Credits</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Criteria</th><th className="w-40 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Credit Points</th></tr></thead>
                        <tbody>
                          <tr className="border-t border-gray-100"><td className="p-3 text-sm"></td><td className="p-3 text-sm">Raw Material</td><td className="p-3 text-sm"></td></tr>
                          <tr className="border-t border-gray-100"><td className="p-3 text-sm" rowSpan={5}>Credit</td><td className="p-3 text-sm font-semibold">Overall Use of Supplementary Cementitious Material</td><td className="p-3 text-sm"></td></tr>
                          <tr className="border-t border-gray-100"><td className="p-3 text-sm">Any combination of SCM substituting OPC greater than 20%</td><td className="p-3 text-sm"></td></tr>
                          <tr className="border-t border-gray-100"><td className="p-3 text-sm">Substituting OPC â‰¥ 20%</td><td className="p-3 text-sm">1</td></tr>
                          <tr className="border-t border-gray-100"><td className="p-3 text-sm">Substituting OPC â‰¥ 25%</td><td className="p-3 text-sm">3</td></tr>
                          <tr className="border-t border-gray-100"><td className="p-3 text-sm">Substituting OPC â‰¥ 30%</td><td className="p-3 text-sm">5</td></tr>
                        </tbody>
                      </table>
                    </div>

                    <h4 className="text-xl font-semibold text-[#37567c]">Use Of Recycled Coarse Aggregates</h4>
                    <p className="text-sm text-gray-700 dark:text-gray-300">Encourage use of aggregate made of iron slag or steel slag and recycled concrete aggregate</p>
                    <div className={urnDetailsTheme.tableWrap}>
                      <table className="w-full">
                        <thead><tr className="bg-gray-50 dark:bg-gray-950/50"><th className="w-24 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Credits</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Criteria</th><th className="w-64 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Credit Points</th></tr></thead>
                        <tbody>
                          <tr className="border-t border-gray-100"><td className="p-3 text-sm"></td><td className="p-3 text-sm">Raw Material</td><td className="p-3 text-sm"></td></tr>
                          <tr className="border-t border-gray-100"><td className="p-3 text-sm" rowSpan={6}>Credit</td><td className="p-3 text-sm font-semibold">Use of Recycled Coarse Aggregates<br/>Utilization of industrial waste in coarse aggregate</td><td className="p-3 text-sm" rowSpan={6}>15<br/>Points will be allotted as per the respective concrete type</td></tr>
                          <tr className="border-t border-gray-100"><td className="p-3 text-sm">Percentage Substitution â‰¥ 10%</td></tr>
                          <tr className="border-t border-gray-100"><td className="p-3 text-sm">Percentage Substitution â‰¥ 20%</td></tr>
                          <tr className="border-t border-gray-100"><td className="p-3 text-sm">Percentage Substitution â‰¥ 30%</td></tr>
                          <tr className="border-t border-gray-100"><td className="p-3 text-sm">Percentage Substitution â‰¥ 40%</td></tr>
                          <tr className="border-t border-gray-100"><td className="p-3 text-sm">Percentage Substitution â‰¥ 50%</td></tr>
                        </tbody>
                      </table>
                    </div>

                    <h4 className="text-xl font-semibold text-[#37567c]">Use Of Recycled Fine Aggregates</h4>
                    <p className="text-sm text-gray-700 dark:text-gray-300">Encourage use of aggregate made of iron slag or steel slag and recycled concrete aggregate</p>
                    <div className={urnDetailsTheme.tableWrap}>
                      <table className="w-full">
                        <thead><tr className="bg-gray-50 dark:bg-gray-950/50"><th className="w-24 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Credits</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Criteria</th><th className="w-64 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Credit Points</th></tr></thead>
                        <tbody>
                          <tr className="border-t border-gray-100"><td className="p-3 text-sm"></td><td className="p-3 text-sm">Raw Material</td><td className="p-3 text-sm"></td></tr>
                          <tr className="border-t border-gray-100"><td className="p-3 text-sm" rowSpan={6}>Credit</td><td className="p-3 text-sm font-semibold">Use of Recycled Fine Aggregates<br/>Utilization of the following materials as fine aggregate in lieu of river sand or sand produced from pebbles
                            <ul className="list-disc pl-5"><li>Iron Slag Aggregate</li><li>Steel Slag Aggregate</li><li>Copper Slag Aggregate</li><li>Recycled Concrete Aggregate</li></ul>
                          </td><td className="p-3 text-sm" rowSpan={6}>10<br/>Points will be allotted as per the respective concrete type</td></tr>
                          <tr className="border-t border-gray-100"><td className="p-3 text-sm">Percentage Substitution â‰¥ 10%</td></tr>
                          <tr className="border-t border-gray-100"><td className="p-3 text-sm">Percentage Substitution â‰¥ 20%</td></tr>
                          <tr className="border-t border-gray-100"><td className="p-3 text-sm">Percentage Substitution â‰¥ 30%</td></tr>
                          <tr className="border-t border-gray-100"><td className="p-3 text-sm">Percentage Substitution â‰¥ 40%</td></tr>
                          <tr className="border-t border-gray-100"><td className="p-3 text-sm">Percentage Substitution â‰¥ 50%</td></tr>
                        </tbody>
                      </table>
                    </div>

                    <div className="space-y-1">
                      <p className={urnDetailsTheme.blockTitle}>Exemplary Performance:</p>
                      <p className="text-sm text-gray-700 dark:text-gray-300">This credit is eligible for exemplary performance under Innovation Credit if the substitution rate is exceeding the specified threshold limits.</p>
                    </div>
                  </div>
                    ) : null}
                    <div className={rmStepDataClass}>
                    <h4 className="text-lg font-semibold text-[#37567c]">Upload: Test Report Of Raw Materials For IS Conformity</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400">If required upload any additional documentation such as test reports, measures taken to increase OPC substitution rate, etc that supports the compliance requirements.</p>

                    {utilizationRmcPrimary ? (
                      <>
                        <h4 className="text-xl font-semibold text-[#37567c]">Raw Materials Consumption</h4>
                        <div className={urnDetailsTheme.tableWrap}>
                          <table className="w-full">
                            <thead><tr className="bg-gray-50 dark:bg-gray-950/50"><th className="w-10 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">S NO</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Total raw materials consumed in plant</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Quantity per year (tons) {String(utilizationRmcPrimary.consumptionYear1 ?? "—")}</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Quantity per year (tons) {String(utilizationRmcPrimary.consumptionYear2 ?? "—")}</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Quantity per year (tons) {String(utilizationRmcPrimary.consumptionYear3 ?? "—")}</th></tr></thead>
                            <tbody>
                              <tr className="border-t border-gray-100"><td className="p-3 text-sm">1</td><td className="p-3 text-sm">Cement</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.cement1))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.cement2))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.cement3))}</td></tr>
                              <tr className="border-t border-gray-100"><td className="p-3 text-sm">2</td><td className="p-3 text-sm">Fly Ash</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.flyash1))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.flyash2))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.flyash3))}</td></tr>
                              <tr className="border-t border-gray-100"><td className="p-3 text-sm">3</td><td className="p-3 text-sm">Coarse Aggregate</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.coarseAggregate1))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.coarseAggregate2))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.coarseAggregate3))}</td></tr>
                              <tr className="border-t border-gray-100"><td className="p-3 text-sm">4</td><td className="p-3 text-sm">Fine Aggregate (CSS)</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.fineAggregate1))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.fineAggregate2))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.fineAggregate3))}</td></tr>
                              <tr className="border-t border-gray-100"><td className="p-3 text-sm">5</td><td className="p-3 text-sm">Admixture</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.admixture1))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.admixture2))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.admixture3))}</td></tr>
                              <tr className="border-t border-gray-100"><td className="p-3 text-sm">6</td><td className="p-3 text-sm">Alcofine (P100)</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.alcofine1))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.alcofine2))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.alcofine3))}</td></tr>
                              <tr className="border-t border-gray-100"><td className="p-3 text-sm">7</td><td className="p-3 text-sm">GGBS</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.ggbs1))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.ggbs2))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.ggbs3))}</td></tr>
                              <tr className="border-t border-gray-100"><td className="p-3 text-sm">8</td><td className="p-3 text-sm">Any other material</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.anyOtherMaterial1))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.anyOtherMaterial2))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.anyOtherMaterial3))}</td></tr>
                              <tr className="border-t border-gray-100"><td className="p-3 text-sm">9</td><td className="p-3 text-sm">Total(Sum of S. No 1 to S. No 8)</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.total1))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.total2))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.total3))}</td></tr>
                            </tbody>
                          </table>
                        </div>

                        <h4 className="text-xl font-semibold text-[#37567c]">Production Of Different Concrete Types</h4>
                        <div className={urnDetailsTheme.tableWrap}>
                          <table className="w-full">
                            <thead><tr className="bg-gray-50 dark:bg-gray-950/50"><th className="w-10 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">S NO</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Concrete Type</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Brand Name</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Production (m³) - {String(utilizationRmcPrimary.productionYear1 ?? "—")}</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Production (m³) - {String(utilizationRmcPrimary.productionYear2 ?? "—")}</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Production (m³) - {String(utilizationRmcPrimary.productionYear3 ?? "—")}</th></tr></thead>
                            <tbody>
                              <tr className="border-t border-gray-100"><td className="p-3 text-sm">1</td><td className="p-3 text-sm">Concrete with high SCM</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.brandConcreteWithHighScm),0)}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.productionYear1ConcreteWithHighScm))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.productionYear2ConcreteWithHighScm))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.productionYear3ConcreteWithHighScm))}</td></tr>
                              <tr className="border-t border-gray-100"><td className="p-3 text-sm">2</td><td className="p-3 text-sm">High Strength Concrete</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.brandHighStrengthConcrete),0)}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.productionYear1HighStrengthConcrete))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.productionYear2HighStrengthConcrete))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.productionYear3HighStrengthConcrete))}</td></tr>
                              <tr className="border-t border-gray-100"><td className="p-3 text-sm">3</td><td className="p-3 text-sm">Self Compacting Concrete</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.brandSelfCpmactingConcrete),0)}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.productionYear1SelfCpmactingConcrete))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.productionYear2SelfCpmactingConcrete))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.productionYear3SelfCpmactingConcrete))}</td></tr>
                              <tr className="border-t border-gray-100"><td className="p-3 text-sm">4</td><td className="p-3 text-sm">Low Density Concrete</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.brandLowDensityConcrete),0)}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.productionYear1LowDensityConcrete))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.productionYear2LowDensityConcrete))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.productionYear3LowDensityConcrete))}</td></tr>
                              <tr className="border-t border-gray-100"><td className="p-3 text-sm">5</td><td className="p-3 text-sm">CLSM Concrete</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.brandClsmConcrete),0)}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.productionYear1ClsmConcrete))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.productionYear2ClsmConcrete))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.productionYear3ClsmConcrete))}</td></tr>
                              <tr className="border-t border-gray-100"><td className="p-3 text-sm">6</td><td className="p-3 text-sm">Any other types of concrete manufactured</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.brandAnyOtherTypes),0)}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.productionYear1AnyOtherTypes))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.productionYear2AnyOtherTypes))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.productionYear3AnyOtherTypes))}</td></tr>
                              <tr className="border-t border-gray-100"><td className="p-3 text-sm">7</td><td className="p-3 text-sm">Total concrete production in plant (Sum of all concrete brands)</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.brandTotalConcrete),0)}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.productionYear1TotalConcrete))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.productionYear2TotalConcrete))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.productionYear3TotalConcrete))}</td></tr>
                            </tbody>
                          </table>
                        </div>

                        <h4 className="text-xl font-semibold text-[#37567c]">Overall Use Of Supplementary Cementitious Materials</h4>
                        <p className="text-sm text-gray-700 dark:text-gray-300">Provide the details of quantity of supplementary cementitious materials used in place of OPC in concrete production for the last one year.</p>
                        <div className={urnDetailsTheme.tableWrap}>
                          <table className="w-full">
                            <thead><tr className="bg-gray-50 dark:bg-gray-950/50"><th className="w-10 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">S. NO</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Parameters</th><th className="w-40 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Unit of Measurements</th><th className="w-40 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">{String(utilizationRmcPrimary.consumptionYear3 ?? "—")}</th></tr></thead>
                            <tbody>
                              <tr className="border-t border-gray-100"><td className="p-3 text-sm">1</td><td className="p-3 text-sm">Total Quantity of OPC Used in Concrete Production</td><td className="p-3 text-sm">Tons</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.totalQuantityOfOpcUsed))}</td></tr>
                              <tr className="border-t border-gray-100"><td className="p-3 text-sm">2</td><td className="p-3 text-sm">Total Quantity of Supplementary Cementitious Materials Used in Concrete Production</td><td className="p-3 text-sm">Tons</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.totalQuantityOfSupplementary))}</td></tr>
                              <tr className="border-t border-gray-100"><td className="p-3 text-sm">3</td><td className="p-3 text-sm">OPC Substitution (Total Quantity SCMs / (Total Quantity of OPC + Total Quantity of SCMs))</td><td className="p-3 text-sm">%</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.opcSubstitution))}</td></tr>
                            </tbody>
                          </table>
                        </div>

                        <h4 className="text-xl font-semibold text-[#37567c]">Use Of Recycled Aggregates - Coarse Aggregates</h4>
                        <p className="text-sm text-gray-700 dark:text-gray-300">Utilization of industrial waste in coarse aggregate</p>
                        <div className={urnDetailsTheme.tableWrap}>
                          <table className="w-full">
                            <thead><tr className="bg-gray-50 dark:bg-gray-950/50"><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Type of Aggregates</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">% substitution - {String(utilizationRmcPrimary.productionYear1 ?? "—")}</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">% substitution - {String(utilizationRmcPrimary.productionYear2 ?? "—")}</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">% substitution - {String(utilizationRmcPrimary.productionYear3 ?? "—")}</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">% substitution overall</th></tr></thead>
                            <tbody>
                              <tr className="border-t border-gray-100"><td className="p-3 text-sm">Iron slag aggregate</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.percentYear1SubsitutionIron ?? utilizationRmcPrimary.percentYear1SubsititutionIron))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.percentYear2SubsitutionIron ?? utilizationRmcPrimary.percentYear2SubsititutionIron))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.percentYear3SubsitutionIron ?? utilizationRmcPrimary.percentYear3SubsititutionIron))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.percentYear4SubsitutionIron ?? utilizationRmcPrimary.percentYear4SubsititutionIron))}</td></tr>
                              <tr className="border-t border-gray-100"><td className="p-3 text-sm">Steel slag aggregate</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.percentYear1SubsitutionSteel ?? utilizationRmcPrimary.percentYear1SubsititutionSteel))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.percentYear2SubsitutionSteel ?? utilizationRmcPrimary.percentYear2SubsititutionSteel))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.percentYear3SubsitutionSteel ?? utilizationRmcPrimary.percentYear3SubsititutionSteel))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.percentYear4SubsitutionSteel ?? utilizationRmcPrimary.percentYear4SubsititutionSteel))}</td></tr>
                              <tr className="border-t border-gray-100"><td className="p-3 text-sm">Copper slag aggregate</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.percentYear1SubsitutionCopper ?? utilizationRmcPrimary.percentYear1SubsititutionCopper))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.percentYear2SubsitutionCopper ?? utilizationRmcPrimary.percentYear2SubsititutionCopper))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.percentYear3SubsitutionCopper ?? utilizationRmcPrimary.percentYear3SubsititutionCopper))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.percentYear4SubsitutionCopper ?? utilizationRmcPrimary.percentYear4SubsititutionCopper))}</td></tr>
                              <tr className="border-t border-gray-100"><td className="p-3 text-sm">Recycled concrete</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.percentYear1SubsitutionRecycled ?? utilizationRmcPrimary.percentYear1SubsititutionRecycled))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.percentYear2SubsitutionRecycled ?? utilizationRmcPrimary.percentYear2SubsititutionRecycled))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.percentYear3SubsitutionRecycled ?? utilizationRmcPrimary.percentYear3SubsititutionRecycled))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.percentYear4SubsitutionRecycled ?? utilizationRmcPrimary.percentYear4SubsititutionRecycled))}</td></tr>
                              <tr className="border-t border-gray-100"><td className="p-3 text-sm">aggregate</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.percentYear1SubsitutionAggregate ?? utilizationRmcPrimary.percentYear1SubsititutionAggregate))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.percentYear2SubsitutionAggregate ?? utilizationRmcPrimary.percentYear2SubsititutionAggregate))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.percentYear3SubsitutionAggregate ?? utilizationRmcPrimary.percentYear3SubsititutionAggregate))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.percentYear4SubsitutionAggregate ?? utilizationRmcPrimary.percentYear4SubsititutionAggregate))}</td></tr>
                            </tbody>
                          </table>
                        </div>

                        <h4 className="text-xl font-semibold text-[#37567c]">Use Of Recycled Aggregates -Fine Aggregates</h4>
                        <p className="text-sm text-gray-700 dark:text-gray-300">Utilization of industrial waste in fine aggregate</p>
                        <div className={urnDetailsTheme.tableWrap}>
                          <table className="w-full">
                            <thead><tr className="bg-gray-50 dark:bg-gray-950/50"><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Plant</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">% substitution - {String(utilizationRmcPrimary.productionYear1 ?? "—")}</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">% substitution - {String(utilizationRmcPrimary.productionYear2 ?? "—")}</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">% substitution - {String(utilizationRmcPrimary.productionYear3 ?? "—")}</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">% substitution overall</th></tr></thead>
                            <tbody>
                              <tr className="border-t border-gray-100"><td className="p-3 text-sm">Iron slag aggregate</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.percentYear1Iron))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.percentYear2Iron))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.percentYear3Iron))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.percentYear4Iron))}</td></tr>
                              <tr className="border-t border-gray-100"><td className="p-3 text-sm">Steel slag aggregate</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.percentYear1Steel))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.percentYear2Steel))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.percentYear3Steel))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.percentYear4Steel))}</td></tr>
                              <tr className="border-t border-gray-100"><td className="p-3 text-sm">Copper slag aggregate</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.percentYear1Recycled))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.percentYear2Recycled))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.percentYear3Recycled))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.percentYear4Recycled))}</td></tr>
                              <tr className="border-t border-gray-100"><td className="p-3 text-sm">Recycled concrete</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.percentYear1SubsitutionRecycled ?? utilizationRmcPrimary.percentYear1SubsititutionRecycled))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.percentYear2SubsitutionRecycled ?? utilizationRmcPrimary.percentYear2SubsititutionRecycled))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.percentYear3SubsitutionRecycled ?? utilizationRmcPrimary.percentYear3SubsititutionRecycled))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.percentYear4SubsitutionRecycled ?? utilizationRmcPrimary.percentYear4SubsititutionRecycled))}</td></tr>
                              <tr className="border-t border-gray-100"><td className="p-3 text-sm">aggregate</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.percentYear1SubsitutionAggregate ?? utilizationRmcPrimary.percentYear1SubsititutionAggregate))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.percentYear2SubsitutionAggregate ?? utilizationRmcPrimary.percentYear2SubsititutionAggregate))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.percentYear3SubsitutionAggregate ?? utilizationRmcPrimary.percentYear3SubsititutionAggregate))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.percentYear4SubsitutionAggregate ?? utilizationRmcPrimary.percentYear4SubsititutionAggregate))}</td></tr>
                            </tbody>
                          </table>
                        </div>

                        <h4 className="text-xl font-semibold text-[#37567c]">Utilization Of Crushed Stone Sand Or Crushed Gravel Sand In Place Of River Sand</h4>
                        <p className="text-sm text-gray-700 dark:text-gray-300">Percentage utilization of river sand</p>
                        <div className={urnDetailsTheme.tableWrap}>
                          <table className="w-full">
                            <thead><tr className="bg-gray-50 dark:bg-gray-950/50"><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Plant 1</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">% substitution - {String(utilizationRmcPrimary.productionYear1 ?? "—")}</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">% substitution - {String(utilizationRmcPrimary.productionYear2 ?? "—")}</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">% substitution - {String(utilizationRmcPrimary.productionYear3 ?? "—")}</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">% substitution - overall</th></tr></thead>
                            <tbody>
                              <tr className="border-t border-gray-100"><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.plant1))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.plantYear1PercentSubstitution ?? utilizationRmcPrimary.plantYear1PercentSubsitution))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.plantYear2PercentSubstitution ?? utilizationRmcPrimary.plantYear2PercentSubsitution))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.plantYear3PercentSubstitution ?? utilizationRmcPrimary.plantYear3PercentSubsitution))}</td><td className="p-3 text-sm">{fmt(parseOptionalNumber(utilizationRmcPrimary.plantYear4PercentSubstitution ?? utilizationRmcPrimary.plantYear4PercentSubsitution))}</td></tr>
                            </tbody>
                          </table>
                        </div>
                      </>
                    ) : (
                      <p className="text-sm text-gray-500 dark:text-gray-400">No RMC utilization data submitted.</p>
                    )}
                    </div>
                  </>
                ) : isRawMixOptimizationStep ? (
                  <>
                    {rmStepIntroExpanded ? (
                  <div className="space-y-4">
                    <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                      <h5 className={urnDetailsTheme.subheading}>Intent:</h5>
                      <p>Optimize the raw mix to minimize the use of high quality limestone thereby reduce the associated environmental impacts.</p>
                      <h5 className={urnDetailsTheme.subheading}>Award Of Points:</h5>
                      <p>The manufacturing facility is required to demonstrate efforts taken to optimize the raw mix and trend of reduction in high quality limestone consumption reduction for the last one year.</p>
                    </div>

                    <div className={urnDetailsTheme.tableWrap}>
                      <table className="w-full">
                        <thead><tr className="bg-gray-50 dark:bg-gray-950/50"><th className="w-24 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Credits</th><th className="w-2/5 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Criteria</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Credit Points</th></tr></thead>
                        <tbody>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Raw Materials</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300" rowSpan={6}>Credit</td><td className="p-3 text-sm font-semibold text-gray-700 dark:text-gray-300">Optimization of Raw Mix</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">5</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Demonstration of efforts and system in place</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">1</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Reduction in high quality limestone consumption â‰¥ 2 %</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">2</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Reduction in high quality limestone consumption â‰¥ 3 %</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">3</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Reduction in high quality limestone consumption â‰¥ 4 %</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">4</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Reduction in high quality limestone consumption â‰¥ 5 %</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">5</td></tr>
                        </tbody>
                      </table>
                    </div>

                    <div className="space-y-1">
                      <p className={urnDetailsTheme.blockTitle}>Exemplary Performance:</p>
                      <p className="text-sm text-gray-700 dark:text-gray-300">This credit is eligible for exemplary performance under Innovation Credit if the reduction in high quality limestone consumption is exceeding the specified threshold limits.</p>
                    </div>
                  </div>
                    ) : null}
                    <div className={rmStepDataClass}>
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">Limestone Consumption</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Provide the details of high quality and low quality limestone utilized in the last one year.</p>
                    </div>
                    {rawMixRows.length === 0 ? (
                      <p className="text-sm text-gray-500 dark:text-gray-400">No raw-mix manufacturing-unit data submitted.</p>
                    ) : (
                      <div className="space-y-4">
                        {rawMixRows.map((row, idx) => (
                          <div key={`rm13-unit-${idx}`} className={cn(urnDetailsTheme.contentCard, "space-y-3")}>
                            <button
                              type="button"
                              onClick={() => toggleUnitCard(`rm13-unit-${idx}`)}
                              className={urnDetailsTheme.unitAccordionHeader}
                            >
                              <span>Manufacturing Unit</span>
                              <ChevronRight className={cn("h-4 w-4 transition-transform", isUnitCardExpanded(`rm13-unit-${idx}`) && "rotate-90")} />
                            </button>
                            {isUnitCardExpanded(`rm13-unit-${idx}`) ? (
                              <>
                                <div className="space-y-1.5"><UrnLabel className="normal-case text-gray-500">Unit Name:</UrnLabel><UrnInput readOnly value={row.unitName} className="bg-gray-50/80 dark:bg-gray-950/50" /></div>
                                <div className={urnDetailsTheme.tableWrap}>
                                  <table className="w-full">
                                    <thead><tr className="bg-gray-50 dark:bg-gray-950/50"><th className="w-14 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">S. NO</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Parameters</th><th className="w-40 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Unit of Measurements</th><th className="w-44 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Year: {fmt(row.year, 0)}</th></tr></thead>
                                    <tbody>
                                      <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">1</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Total Quantity of Lime Stone Used</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">{row.measurementUnit1 ?? "—"}</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">{fmt(row.row1)}</td></tr>
                                      <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">2</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Total Quantity of Low Quality Lime Stone Used</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">{row.measurementUnit2 ?? "—"}</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">{fmt(row.row2)}</td></tr>
                                      <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">3</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Reduction in High Quality Lime Stone (Total Quantity of Low Quality Lime Stone Used / Total Quantity of Lime Stone Used)</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">%</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">{fmt(row.unitPercent)}%</td></tr>
                                    </tbody>
                                  </table>
                                </div>
                              </>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    )}
                    <CalcSummarySingle
                      label="Weighted Average"
                      value={weightedAverageRawMix === null ? "N/A" : `${weightedAverageRawMix.toFixed(2)}%`}
                    />
                    </div>
                  </>
                ) : isUtilizationStep ? (
                  <>
                    {rmStepIntroExpanded ? (
                  <div className="space-y-4">
                    <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                      <h5 className={urnDetailsTheme.subheading}>Intent:</h5>
                      <p>Minimize the natural mineral resource consumption and reduce the environmental impact associated with mining.</p>
                      <h5 className={urnDetailsTheme.subheading}>Award Of Points:</h5>
                      <p>
                        The manufacturing facility is encouraged to use alternate raw materials apart from fly ash and slag.
                        An example of alternate raw material would be marble slurry, slag, run off mine, bottom ash, lignite ash etc
                      </p>
                    </div>

                    <div className={urnDetailsTheme.tableWrap}>
                      <table className="w-full">
                        <thead><tr className="bg-gray-50 dark:bg-gray-950/50"><th className="w-24 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Credits</th><th className="w-2/5 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Criteria</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Credit Points</th></tr></thead>
                        <tbody>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Raw Materials</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300" rowSpan={6}>Credit</td><td className="p-3 text-sm font-semibold text-gray-700 dark:text-gray-300">Utilization of alternate Raw materials</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">5</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Use of alternate raw materials â‰¥ 1%</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">1</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Use of alternate raw materials â‰¥ 2%</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">2</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Use of alternate raw materials â‰¥ 3%</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">3</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Use of alternate raw materials â‰¥ 4%</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">4</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Use of alternate raw materials â‰¥ 5%</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">5</td></tr>
                        </tbody>
                      </table>
                    </div>

                    <div className="space-y-1">
                      <p className={urnDetailsTheme.blockTitle}>Exemplary Performance:</p>
                      <p className="text-sm text-gray-700 dark:text-gray-300">This credit is eligible for exemplary performance under Innovation Credit if the quantity of alternate raw material utilized is exceeding the threshold limits.</p>
                    </div>
                  </div>
                    ) : null}
                    <div className={rmStepDataClass}>
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">Alternative Raw Materials</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Provide the raw materials consumption and alternative raw materials details for the last one year</p>
                    </div>

                    {utilizationUnitRows.length === 0 ? (
                      <p className="text-sm text-gray-500 dark:text-gray-400">No utilization manufacturing-unit data submitted.</p>
                    ) : (
                      <div className="space-y-4">
                        {utilizationUnitRows.map((row, idx) => (
                          <div key={`rm12-unit-${idx}`} className={cn(urnDetailsTheme.contentCard, "space-y-3")}>
                            <button
                              type="button"
                              onClick={() => toggleUnitCard(`rm12-unit-${idx}`)}
                              className={urnDetailsTheme.unitAccordionHeader}
                            >
                              <span>Manufacturing Unit</span>
                              <ChevronRight className={cn("h-4 w-4 transition-transform", isUnitCardExpanded(`rm12-unit-${idx}`) && "rotate-90")} />
                            </button>
                            {isUnitCardExpanded(`rm12-unit-${idx}`) ? (
                              <>
                                <div className="space-y-1.5"><UrnLabel className="normal-case text-gray-500">Unit Name:</UrnLabel><UrnInput readOnly value={row.unitName} className="bg-gray-50/80 dark:bg-gray-950/50" /></div>
                                <div className={urnDetailsTheme.tableWrap}>
                                  <table className="w-full">
                                    <thead><tr className="bg-gray-50 dark:bg-gray-950/50"><th className="w-14 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">S. NO</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Parameters</th><th className="w-40 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Unit of Measurements</th><th className="w-44 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Year: {fmt(row.year, 0)}</th></tr></thead>
                                    <tbody>
                                      <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">1</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Total Quantity of Raw Materials Used</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">{row.measurementUnit1 ?? "—"}</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">{fmt(row.row1)}</td></tr>
                                      <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">2</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Total Quantity of Alternative Raw Materials Used</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">{row.measurementUnit2 ?? "—"}</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">{fmt(row.row2)}</td></tr>
                                      <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">3</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Percentage of Alternative Raw Materials (Total Quantity of Alternative Raw Materials Used / Total Quantity of Raw Materials Used)</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">%</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">{fmt(row.unitPercent)}%</td></tr>
                                    </tbody>
                                  </table>
                                </div>
                              </>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    )}

                    <CalcSummarySingle
                      label="Weighted Average"
                      value={weightedAverageUtilization === null ? "N/A" : `${weightedAverageUtilization.toFixed(2)}%`}
                    />

                    <div className="space-y-1.5">
                      <UrnLabel className="normal-case text-gray-500">Provide The Details Of The Alternate Raw Materials Used Unit-Wise</UrnLabel>
                      <UrnTextarea readOnly value={utilizationDetailsText || "—"} className="min-h-[120px] bg-gray-50/80 dark:bg-gray-950/50" />
                    </div>
                    </div>
                  </>
                ) : isProhibitedFlameSolventsStep ? (
                  <>
                    {rmStepIntroExpanded ? (
                  <div className="space-y-4">
                    <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                      <h5 className={urnDetailsTheme.subheading}>Intent:</h5>
                      <p>Eliminate exposure to release of solvents that can lead to long term health effects either through respiration / direct contact.</p>
                      <h5 className={urnDetailsTheme.subheading}>Award Of Points:</h5>
                      <p>The following shall not be used during manufacturing process.</p>
                      <ol className="list-decimal pl-5">
                        <li>Aromatic Hydrocarbons which affects the human reproductive system</li>
                        <li>Halogenated Hydrocarbons which have ozone depletion potential &amp; toxic to human health</li>
                      </ol>
                      <p>Carry out the tests as per the following standards</p>
                      <ol className="list-decimal pl-5">
                        <li>Aromatic Hydrocarbon - ASTM D 3257</li>
                        <li>Halogenated Hydrocarbon - ASTM D 4457</li>
                      </ol>
                    </div>

                    <div className={urnDetailsTheme.tableWrap}>
                      <table className="w-full">
                        <thead><tr className="bg-gray-50 dark:bg-gray-950/50"><th className="w-24 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Credits</th><th className="w-2/5 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Criteria</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Credit Points</th></tr></thead>
                        <tbody>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Raw Materials</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300" rowSpan={3}>Credit 3.10</td><td className="p-3 text-sm font-semibold text-gray-700 dark:text-gray-300">Elimination of Prohibited Solvents</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">10</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Aromatic Hydrocarbons</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">5</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Halogenated Hydrocarbons</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">5</td></tr>
                        </tbody>
                      </table>
                    </div>

                    <div className={urnDetailsTheme.tableWrap}>
                      <table className="w-full">
                        <thead><tr className="bg-gray-50 dark:bg-gray-950/50"><th className="w-16 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">S. NO</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Product</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Aromatic Hydrocarbon (contamination by weight)</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Halogenated Hydrocarbon (contamination by weight)</th></tr></thead>
                        <tbody>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">1</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Emulsion paint</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Shall not exceed 0.1%</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">As per Indian Std</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">2</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Water based paints &amp; varnishes</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Shall not exceed 1%</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">As per Indian Std</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">3</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Solvent based paints &amp; varnishes</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Shall not exceed 5%</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">As per Indian Std</td></tr>
                        </tbody>
                      </table>
                    </div>

                    <div className="space-y-1">
                      <p className={urnDetailsTheme.blockTitle}>Exemplary Performance:</p>
                      <p className="text-sm text-gray-700 dark:text-gray-300">This credit is not eligible for exemplary performance under Innovation Credit.</p>
                    </div>
                  </div>
                    ) : null}
                    <div className={rmStepDataClass}>
                    <div className="space-y-1.5">
                      <UrnLabel className="normal-case text-gray-500">Provide The Details Of The Aromatic And Halogenated Hydrocarbon Tests Carried Out In A NABL Accredited Laboratory</UrnLabel>
                      <UrnTextarea readOnly value={String(prohibitedFlameSolventPrimary.details ?? "—")} className="min-h-[120px] bg-gray-50/80 dark:bg-gray-950/50" />
                    </div>
                    {prohibitedFlameSolventProducts.length > 0 ? (
                      <div className="space-y-3">
                        {prohibitedFlameSolventProducts.map((p, idx) => (
                          <div key={`rm10-prod-${idx}`} className="grid grid-cols-1 gap-3 md:grid-cols-2">
                            <div className="space-y-1.5">
                              <UrnLabel className="normal-case text-gray-500">Product Name</UrnLabel>
                              <UrnInput readOnly value={String(p.productsName ?? "—")} className="bg-gray-50/80 dark:bg-gray-950/50" />
                            </div>
                            <div className="space-y-1.5">
                              <UrnLabel className="normal-case text-gray-500">File Name of the Test Report</UrnLabel>
                              <UrnInput readOnly value={String(p.productsTestReport ?? "—")} className="bg-gray-50/80 dark:bg-gray-950/50" />
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                        <div className="space-y-1.5"><UrnLabel className="normal-case text-gray-500">Product Name</UrnLabel><UrnInput readOnly value="—" className="bg-gray-50/80 dark:bg-gray-950/50" /></div>
                        <div className="space-y-1.5"><UrnLabel className="normal-case text-gray-500">File Name of the Test Report</UrnLabel><UrnInput readOnly value="—" className="bg-gray-50/80 dark:bg-gray-950/50" /></div>
                      </div>
                    )}
                    </div>
                  </>
                ) : isOzoneStep ? (
                  rmStepIntroExpanded ? (
                  <div className="space-y-4">
                    <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                      <h5 className={urnDetailsTheme.subheading}>Intent:</h5>
                      <p>Encourage companies to eliminate ozone depleting and potential global warming substances during the manufacturing process of products.</p>
                      <h5 className={urnDetailsTheme.subheading}>Award Of Points:</h5>
                      <p>Eliminate the use of ozone depleting and potential global warming substances during the manufacturing process of insulation materials.</p>
                    </div>

                    <div className={urnDetailsTheme.tableWrap}>
                      <table className="w-full">
                        <thead>
                          <tr className="bg-gray-50 dark:bg-gray-950/50">
                            <th className="w-24 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Credits</th>
                            <th className="w-2/5 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Criteria</th>
                            <th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Credit Points</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr className="border-t border-gray-100 dark:border-gray-800">
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td>
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300">Raw Materials</td>
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td>
                          </tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800">
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300">Credit</td>
                            <td className="p-3 text-sm font-semibold text-gray-700 dark:text-gray-300">Elimination of Ozone Depleting &amp; Global Warming Substances</td>
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300">5</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>

                    <div className="space-y-1">
                      <p className={urnDetailsTheme.blockTitle}>Exemplary Performance:</p>
                      <p className="text-sm text-gray-700 dark:text-gray-300">This credit is not eligible for exemplary performance under Innovation Credit.</p>
                    </div>
                  </div>
                  ) : null
                ) : isRecoveryStep ? (
                  <>
                    {rmStepIntroExpanded ? (
                  <div className="space-y-4">
                    <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                      <h5 className={urnDetailsTheme.subheading}>Intent:</h5>
                      <p>Reduce solar cells / modules waste generation by recycling it efficiently for manufacturing low capacity solar photovoltaic modules.</p>
                      <h5 className={urnDetailsTheme.subheading}>Award Of Points:</h5>
                      <p>Utilize broken solar cells / modules for manufacturing of low capacity solar PV modules thereby reduce solar cell waste generation.</p>
                    </div>

                    <div className={urnDetailsTheme.tableWrap}>
                      <table className="w-full">
                        <thead><tr className="bg-gray-50 dark:bg-gray-950/50"><th className="w-24 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Credits</th><th className="w-2/5 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Criteria</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Credit Points</th></tr></thead>
                        <tbody>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Raw Materials</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300" rowSpan={4}>Credit</td><td className="p-3 text-sm font-semibold text-gray-700 dark:text-gray-300">Recycling of Broken Solar Cells</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Percentage utilization of broken cells / modules â‰¥ 15%</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">1</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Percentage utilization of broken cells / modules â‰¥ 30%</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">3</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Percentage utilization of broken cells / modules â‰¥ 50%</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">5</td></tr>
                        </tbody>
                      </table>
                    </div>

                    <div className="space-y-1">
                      <p className={urnDetailsTheme.blockTitle}>Exemplary Performance:</p>
                      <p className="text-sm text-gray-700 dark:text-gray-300">This credit is not eligible for exemplary performance under Innovation Credit.</p>
                    </div>
                  </div>
                    ) : null}
                    <div className={rmStepDataClass}>
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">{SOLAR_RECOVERY_TITLE}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {SOLAR_RECOVERY_INTRO_DESCRIPTION}
                      </p>
                    </div>

                    {recoveryUnitCards.length === 0 ? (
                      <p className="text-sm text-gray-500 dark:text-gray-400">No recovery unit data submitted.</p>
                    ) : (
                      <div className="space-y-4">
                        {recoveryUnitCards.map((row, idx) => (
                          <div key={`rm7-unit-${idx}`} className={cn(urnDetailsTheme.contentCard, "space-y-3")}>
                            <button
                              type="button"
                              onClick={() => toggleUnitCard(`rm7-unit-${idx}`)}
                              className={urnDetailsTheme.unitAccordionHeader}
                            >
                              <span>Manufacturing Unit</span>
                              <ChevronRight className={cn("h-4 w-4 transition-transform", isUnitCardExpanded(`rm7-unit-${idx}`) && "rotate-90")} />
                            </button>
                            {isUnitCardExpanded(`rm7-unit-${idx}`) ? (
                              <>
                            <div className="space-y-1.5"><UrnLabel className="normal-case text-gray-500">Unit Name:</UrnLabel><UrnInput readOnly value={row.unitName} className="bg-gray-50/80 dark:bg-gray-950/50" /></div>
                            <div className={urnDetailsTheme.tableWrap}>
                              <table className="w-full">
                                <thead><tr className="bg-gray-50 dark:bg-gray-950/50"><th className="w-14 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">S. NO</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Parameters</th><th className="w-40 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Unit of Measurements</th><th className="w-44 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Year: {fmt(row.year, 0)}</th></tr></thead>
                                <tbody>
                                  <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">1</td><td className={`p-3 text-sm ${SOLAR_RECOVERY_PARAMETER_TEXT_CLASS}`}>{SOLAR_RECOVERY_PARAMETER_LABELS.totalBrokenSolarGenerated}</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">{row.measurementUnit1 ?? "—"}</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">{fmt(row.row1)}</td></tr>
                                  <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">2</td><td className={`p-3 text-sm ${SOLAR_RECOVERY_PARAMETER_TEXT_CLASS}`}>{SOLAR_RECOVERY_PARAMETER_LABELS.totalBrokenSolarRecycled}</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">{row.measurementUnit2 ?? "—"}</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">{fmt(row.row2)}</td></tr>
                                  <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">3</td><td className={`p-3 text-sm ${SOLAR_RECOVERY_PARAMETER_TEXT_CLASS}`}>{SOLAR_RECOVERY_PARAMETER_LABELS.percentageUtilization}</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">%</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">{fmt(row.unitPercent)}%</td></tr>
                                </tbody>
                              </table>
                            </div>
                              </>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    )}
                    </div>
                  </>
                ) : isFormaldehydeStep ? (
                  <>
                    {rmStepIntroExpanded ? (
                  <div className="space-y-4">
                    <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                      <h5 className={urnDetailsTheme.subheading}>Intent:</h5>
                      <p>Eliminate exposure to formaldehyde that can lead to long term health effects such as cancer either through respiration / direct contact.</p>
                      <h5 className={urnDetailsTheme.subheading}>Award Of Points:</h5>
                      <p>
                        Formaldehyde, as it is a carcinogenic substance shall not be used as an ingredient (preservative) in the products.
                        Test the product for formaldehyde concentration in the product in a NABL accredited laboratory and produce the test certificate.
                      </p>
                    </div>

                    <div className={urnDetailsTheme.tableWrap}>
                      <table className="w-full">
                        <thead>
                          <tr className="bg-gray-50 dark:bg-gray-950/50">
                            <th className="w-24 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Credits</th>
                            <th className="w-2/5 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Criteria</th>
                            <th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Credit Points</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr className="border-t border-gray-100 dark:border-gray-800">
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td>
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300">Raw Materials</td>
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td>
                          </tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800">
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300">Credit</td>
                            <td className="p-3 text-sm font-semibold text-gray-700 dark:text-gray-300">Elimination of Formaldehyde</td>
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300">10</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>

                    <div className="space-y-1">
                      <p className={urnDetailsTheme.blockTitle}>Exemplary Performance:</p>
                      <p className="text-sm text-gray-700 dark:text-gray-300">This credit is not eligible for exemplary performance under Innovation Credit.</p>
                    </div>
                  </div>
                    ) : null}
                    <div className={rmStepDataClass}>
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      <div className="space-y-1.5">
                        <UrnLabel className="normal-case text-gray-500">Product Name</UrnLabel>
                        <UrnInput readOnly value={String(formaldehydePrimary.productsName ?? "—")} className="bg-gray-50/80 dark:bg-gray-950/50" />
                      </div>
                      <div className="space-y-1.5">
                        <UrnLabel className="normal-case text-gray-500">File Name of the Test Report</UrnLabel>
                        <UrnInput readOnly value={String(formaldehydePrimary.productsTestReport ?? "—")} className="bg-gray-50/80 dark:bg-gray-950/50" />
                      </div>
                    </div>
                    </div>
                  </>
                ) : isAdditivesStep ? (
                  <>
                    {rmStepIntroExpanded ? (
                  <div className="space-y-4">
                    <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                      <h5 className={urnDetailsTheme.subheading}>Intent:</h5>
                      <p>Increase the quantity of additives (industrial waste) addition in the final product and thereby reduce natural resource consumption such as minerals and fuels</p>
                      <h5 className={urnDetailsTheme.subheading}>Award Of Points:</h5>
                      <p>The minimum quantity of additives to be added in the final product is specified as below:</p>
                      <ul className="list-disc pl-5">
                        <li>Portland Pozzolana Cement (PPC) - 25%</li>
                        <li>Portland Slag Cement (PSC) - 30%</li>
                        <li>Composite Cement (CoC) - 27%</li>
                      </ul>
                      <p>The manufacturing facility is required to demonstrate additives usage for Portland Pozzolana Cement, Portland Slag Cement, and Composite Cement for the last one year.</p>
                    </div>

                    <div className={urnDetailsTheme.tableWrap}>
                      <table className="w-full">
                        <thead>
                          <tr className="bg-gray-50 dark:bg-gray-950/50">
                            <th className="w-24 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Credits</th>
                            <th className="w-2/5 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Criteria</th>
                            <th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Credit Points</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr className="border-t border-gray-100 dark:border-gray-800">
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td>
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300">Additives</td>
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td>
                          </tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm font-semibold text-gray-700 dark:text-gray-300">Portland Pozzolana Cement (PPC)</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Fly ash content â‰¤ 26 %</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">3</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Fly ash content â‰¤ 27 %</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">6</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Fly ash content â‰¤ 28 %</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">9</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Fly ash content â‰¤ 29 %</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">12</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Fly ash content â‰¤ 30 %</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">15</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Fly ash content â‰¤ 31 %</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">18</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Fly ash content â‰¤ 32 %</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">21</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Fly ash content â‰¤ 34 %%</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">27</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Fly ash content â‰¤ 35 %</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">30</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm font-semibold text-gray-700 dark:text-gray-300">Portland Slag Cement (PSC)</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Slag content â‰¤ 33 %</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">2</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Slag content â‰¤ 36 %</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">4</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Slag content â‰¤ 39 %</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">6</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Slag content â‰¤ 42 %</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">8</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Slag content â‰¤ 45 %</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">10</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Slag content â‰¤ 48 %</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">12</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Slag content â‰¤ 51 %</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">14</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Slag content â‰¤ 54 %</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">16</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Slag content â‰¤ 57 %</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">18</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Slag content â‰¤ 60 %</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">20</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Slag content â‰¤ 62 %</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">22</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Slag content â‰¤ 64 %</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">24</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Slag content â‰¤ 66 %</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">26</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Slag content â‰¤ 68 %</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">28</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Slag content â‰¤ 70 %</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">30</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm font-semibold text-gray-700 dark:text-gray-300">Composite Cement (PCC)</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Additive content â‰¤ 30 %</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">2</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Additive content â‰¤ 33 %</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">4</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Additive content â‰¤ 36 %</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">6</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Additive content â‰¤ 39 %</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">8</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Additive content â‰¤ 42 %</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">10</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Additive content â‰¤ 45 %</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">12</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Additive content â‰¤ 48 %</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">15</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Additive content â‰¤ 51 %</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">18</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Additive content â‰¤ 54 %</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">21</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Additive content â‰¤ 57 %</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">24</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Additive content â‰¤ 60 %</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">27</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Additive content â‰¤ 63 %</td><td className="p-3 text-sm text-gray-700 dark:text-gray-300">30</td></tr>
                        </tbody>
                      </table>
                    </div>
                    <div className="space-y-1">
                      <p className={urnDetailsTheme.blockTitle}>Exemplary Performance:</p>
                      <p className="text-sm text-gray-700 dark:text-gray-300">This credit is not eligible for exemplary performance under Innovation Credit.</p>
                    </div>
                    </div>
                    ) : null}
                  </>
                ) : isGreenSupplyStep ? (
                  <>
                    {rmStepIntroExpanded ? (
                  <div className="space-y-4">
                    <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                      <h5 className={urnDetailsTheme.subheading}>Intent:</h5>
                      <p>
                        Encourage the product manufacturers to educate the suppliers on green concepts and adopt green
                        procurement guidelines for enhancing the green performance in supply chain.
                      </p>
                      <h5 className={urnDetailsTheme.subheading}>Award Of Points:</h5>
                      <p>
                        Organize education and awareness programs on green concepts to the suppliers which cover at least 50%
                        of total suppliers. Provide the details of green procurement guidelines adopted at organization level.
                      </p>
                    </div>

                    <div className={urnDetailsTheme.tableWrap}>
                      <table className="w-full">
                        <thead>
                          <tr className="bg-gray-50 dark:bg-gray-950/50">
                            <th className="w-24 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Credits</th>
                            <th className="w-2/5 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Criteria</th>
                            <th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Credit Points</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr className="border-t border-gray-100 dark:border-gray-800">
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td>
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300">Raw Materials</td>
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td>
                          </tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800">
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300" rowSpan={5}>Credit</td>
                            <td className="p-3 text-sm font-semibold text-gray-700 dark:text-gray-300">Education and Awareness Programs on Green Concepts</td>
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300" rowSpan={5}>Points will be allotted as per the respective product standard</td>
                          </tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">&ge; 50% Suppliers</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">&ge; 80% Suppliers</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm font-semibold text-gray-700 dark:text-gray-300">Green Procurement Guidelines</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Green Procurement Guidelines for industry</td></tr>
                        </tbody>
                      </table>
                    </div>

                    <div className="space-y-1">
                      <p className={urnDetailsTheme.blockTitle}>Exemplary Performance:</p>
                      <p className="text-sm text-gray-700 dark:text-gray-300">This credit is not eligible for exemplary performance under Innovation Credit.</p>
                    </div>
                  </div>
                    ) : null}
                    <div className={rmStepDataClass}>
                    <div className="space-y-1.5">
                      <UrnLabel className="normal-case text-gray-500">
                        Provide the details of awareness and education programme conducted for educating the suppliers
                      </UrnLabel>
                      <UrnTextarea readOnly value={String(greenSupplyPrimary.awarenessAndEducation ?? "—")} className="min-h-[120px] bg-gray-50/80 dark:bg-gray-950/50" />
                    </div>
                    <div className="space-y-1.5">
                      <UrnLabel className="normal-case text-gray-500">
                        Provide the details of measures implemented as part of green procurement.
                      </UrnLabel>
                      <UrnTextarea readOnly value={String(greenSupplyPrimary.measuresImplemented ?? "—")} className="min-h-[120px] bg-gray-50/80 dark:bg-gray-950/50" />
                    </div>
                    </div>
                  </>
                ) : isRegionalStyleStep ? (
                  <>
                    {rmStepIntroExpanded ? (
                  <div className={urnDetailsTheme.contentCard}>
                    <div className="space-y-4">
                    <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                      <h5 className={urnDetailsTheme.subheading}>Intent:</h5>
                      <p>Encourage the use of raw materials extracted or manufactured locally to reduce fossil fuels for transportation.</p>
                      <h5 className={urnDetailsTheme.subheading}>Award Of Points:</h5>
                      <p>
                        Source the raw materials manufactured regionally within 250 kms from the place of manufacturing of products.
                        Credit points will be awarded based on percentage of total raw materials sourced regionally.
                      </p>
                    </div>

                    <div className={urnDetailsTheme.tableWrap}>
                      <table className="w-full">
                        <thead>
                          <tr className="bg-gray-50 dark:bg-gray-950/50">
                            <th className="w-24 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Credits</th>
                            <th className="w-2/5 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Criteria</th>
                            <th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Credit Points</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr className="border-t border-gray-100 dark:border-gray-800">
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td>
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300">Raw Materials</td>
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td>
                          </tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800">
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300" rowSpan={6}>Credit</td>
                            <td className="p-3 text-sm font-semibold text-gray-700 dark:text-gray-300">Regional Materials</td>
                            <td className="p-3 text-sm text-gray-700 dark:text-gray-300" rowSpan={6}>
                              Points will be allotted as per the respective product standard
                            </td>
                          </tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Percentage of regionally sourced content &gt; 10%</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Percentage of regionally sourced content &gt; 20%</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Percentage of regionally sourced content &gt; 30%</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Percentage of regionally sourced content &gt; 40%</td></tr>
                          <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">Percentage of regionally sourced content &gt; 50%</td></tr>
                        </tbody>
                      </table>
                    </div>

                    <div className="text-sm text-gray-700 dark:text-gray-300">
                      <span className="font-semibold text-base text-gray-800 dark:text-gray-200">Exemplary Performance:</span>
                      <div>{REGIONAL_MATERIALS_EXEMPLARY_PERFORMANCE_TEXT}</div>
                    </div>
                    </div>
                  </div>
                    ) : null}
                    <div className={rmStepDataClass}>
                    {regionalUnitCards.length === 0 ? (
                      <p className="text-sm text-gray-500 dark:text-gray-400">No regional-material unit data submitted.</p>
                    ) : (
                      <div className="space-y-4">
                        <div className="space-y-1">
                          <p className="text-base font-semibold text-[#4a607e] dark:text-emerald-300">Regional Materials</p>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            {REGIONAL_MATERIALS_INTRO_DESCRIPTION}
                          </p>
                        </div>
                        {regionalUnitCards.map((row, idx) => (
                          <div key={`rm4-unit-${idx}`} className={cn(urnDetailsTheme.contentCard, "space-y-3")}>
                            <button
                              type="button"
                              onClick={() => toggleUnitCard(`rm4-unit-${idx}`)}
                              className={urnDetailsTheme.unitAccordionHeader}
                            >
                              <span>Manufacturing Unit</span>
                              <ChevronRight className={cn("h-4 w-4 transition-transform", isUnitCardExpanded(`rm4-unit-${idx}`) && "rotate-90")} />
                            </button>
                            {isUnitCardExpanded(`rm4-unit-${idx}`) ? (
                              <>
                            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                              <div className="space-y-1.5">
                                <UrnLabel className="normal-case text-gray-500">Unit Name:</UrnLabel>
                                <UrnInput readOnly value={row.unitName} className="bg-gray-50/80 dark:bg-gray-950/50" />
                              </div>
                              <div className="space-y-1.5">
                                <UrnLabel className="normal-case text-gray-500">Year</UrnLabel>
                                <UrnInput readOnly value={fmt(row.year, 0)} className="bg-gray-50/80 dark:bg-gray-950/50" />
                              </div>
                            </div>
                            <div className={urnDetailsTheme.tableWrap}>
                              <table className="w-full">
                                <thead>
                                  <tr className="bg-gray-50 dark:bg-gray-950/50">
                                    <th className="w-14 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">S.No</th>
                                    <th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Parameters</th>
                                    <th className="w-40 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Unit of Measurements</th>
                                    <th className="w-44 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Year: {fmt(row.year, 0)}</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  <tr className="border-t border-gray-100 dark:border-gray-800">
                                    <td className="p-3 text-sm text-gray-700 dark:text-gray-300">1</td>
                                    <td className="p-3 text-sm text-gray-700 dark:text-gray-300">{REGIONAL_MATERIALS_PARAMETER_LABELS.totalRawMaterialUsed}</td>
                                    <td className="p-3 text-sm text-gray-700 dark:text-gray-300">{row.measurementUnit1 ?? "—"}</td>
                                    <td className="p-3 text-sm text-gray-700 dark:text-gray-300">{fmt(row.row1)}</td>
                                  </tr>
                                  <tr className="border-t border-gray-100 dark:border-gray-800">
                                    <td className="p-3 text-sm text-gray-700 dark:text-gray-300">2</td>
                                    <td className="p-3 text-sm text-gray-700 dark:text-gray-300">{REGIONAL_MATERIALS_PARAMETER_LABELS.totalRegionalMaterialsUsed}</td>
                                    <td className="p-3 text-sm text-gray-700 dark:text-gray-300">{row.measurementUnit2 ?? "—"}</td>
                                    <td className="p-3 text-sm text-gray-700 dark:text-gray-300">{fmt(row.row2)}</td>
                                  </tr>
                                  <tr className="border-t border-gray-100 dark:border-gray-800">
                                    <td className="p-3 text-sm text-gray-700 dark:text-gray-300">3</td>
                                    <td className="p-3 text-sm text-gray-700 dark:text-gray-300">{REGIONAL_MATERIALS_PARAMETER_LABELS.percentageRegionalMaterials}</td>
                                    <td className="p-3 text-sm text-gray-700 dark:text-gray-300">%</td>
                                    <td className="p-3 text-sm text-gray-700 dark:text-gray-300">{fmt(row.unitPercent)}%</td>
                                  </tr>
                                </tbody>
                              </table>
                            </div>
                              </>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    )}
                    </div>
                  </>
                ) : (
                  rmStepIntroExpanded ? (
                    <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                      <p>{pickDetailsText(activeRows)}</p>
                    </div>
                  ) : null
                )}

                {isUtilizationStep ? (
                  <div className={cn(urnDetailsTheme.processSectionCard, "mt-4 space-y-4 p-5")}>
                    <div className="space-y-1">
                      <p className={urnDetailsTheme.blockTitle}>
                        Alternative Raw Materials — Measurements
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        Provide the raw materials consumption and alternative raw materials details for the last one year.
                      </p>
                    </div>

                    <div className="space-y-4">
                        {utilizationUnitRows.map((row, idx) => (
                          <div key={`rm12-unit-${idx}`} className={cn(urnDetailsTheme.contentCard, "space-y-3")}>
                            <button
                              type="button"
                              onClick={() => toggleUnitCard(`rm12-unit-${idx}`)}
                              className={urnDetailsTheme.unitAccordionHeader}
                            >
                              <span>Manufacturing Unit</span>
                              <ChevronRight className={cn("h-4 w-4 transition-transform", isUnitCardExpanded(`rm12-unit-${idx}`) && "rotate-90")} />
                            </button>
                            {isUnitCardExpanded(`rm12-unit-${idx}`) ? (
                              <>
                                <div className="space-y-1.5">
                                  <UrnLabel className="normal-case text-gray-500">Unit Name:</UrnLabel>
                                  <UrnInput readOnly value={row.unitName} className="bg-gray-50/80 dark:bg-gray-950/50" />
                                </div>
                                <div className={urnDetailsTheme.tableWrap}>
                                  <table className="w-full">
                                    <thead>
                                      <tr className="bg-gray-50 dark:bg-gray-950/50">
                                        <th className="w-14 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">S. NO</th>
                                        <th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Parameters</th>
                                        <th className="w-40 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Unit of Measurements</th>
                                        <th className="w-44 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Year: {fmt(row.year, 0)}</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      <tr className="border-t border-gray-100 dark:border-gray-800">
                                        <td className="p-3 text-sm text-gray-700 dark:text-gray-300">1</td>
                                        <td className="p-3 text-sm text-gray-700 dark:text-gray-300">Total Quantity of Raw Materials Used</td>
                                        <td className="p-3 text-sm text-gray-700 dark:text-gray-300">{row.measurementUnit1 ?? "—"}</td>
                                        <td className="p-3 text-sm text-gray-700 dark:text-gray-300">{fmt(row.row1)}</td>
                                      </tr>
                                      <tr className="border-t border-gray-100 dark:border-gray-800">
                                        <td className="p-3 text-sm text-gray-700 dark:text-gray-300">2</td>
                                        <td className="p-3 text-sm text-gray-700 dark:text-gray-300">Total Quantity of Alternative Raw Materials Used</td>
                                        <td className="p-3 text-sm text-gray-700 dark:text-gray-300">{row.measurementUnit2 ?? "—"}</td>
                                        <td className="p-3 text-sm text-gray-700 dark:text-gray-300">{fmt(row.row2)}</td>
                                      </tr>
                                      <tr className="border-t border-gray-100 dark:border-gray-800">
                                        <td className="p-3 text-sm text-gray-700 dark:text-gray-300">3</td>
                                        <td className="p-3 text-sm text-gray-700 dark:text-gray-300">Percentage of Alternative Raw Materials (Total Quantity of Alternative Raw Materials Used / Total Quantity of Raw Materials Used)</td>
                                        <td className="p-3 text-sm text-gray-700 dark:text-gray-300">%</td>
                                        <td className="p-3 text-sm text-gray-700 dark:text-gray-300">
                                          {row.unitPercent === null ? "N/A" : `${row.unitPercent.toFixed(2)}%`}
                                        </td>
                                      </tr>
                                    </tbody>
                                  </table>
                                </div>
                              </>
                            ) : null}
                          </div>
                        ))}
                    </div>

                    <CalcSummarySingle
                      label="Weighted Average"
                      value={weightedAverageUtilization === null ? "N/A" : `${weightedAverageUtilization.toFixed(2)}%`}
                    />

                    <div className="space-y-1.5">
                      <UrnLabel className="normal-case text-gray-500">
                        Provide The Details Of The Alternate Raw Materials Used Unit-Wise
                      </UrnLabel>
                      <UrnTextarea
                        readOnly
                        value={utilizationDetailsText || "—"}
                        className="min-h-[120px] bg-gray-50/80 dark:bg-gray-950/50"
                      />
                    </div>
                  </div>
                ) : null}

                {isAdditivesStep ? (
                  <div className={cn(urnDetailsTheme.processSectionCard, "mt-4 space-y-4 p-5")}>
                    <div className="space-y-1">
                      <p className={urnDetailsTheme.blockTitle}>
                        Additives — Manufacturing Units
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        Fly ash, slag, and composite cement quantities per manufacturing unit for the last one year.
                      </p>
                    </div>

                    <div className="space-y-4">
                      {additivesUnits.map((row, idx) => {
                        const unitKey = `rm14-unit-${idx}`;
                        const unitExpanded = isUnitCardExpanded(unitKey);
                        const yearText = fmt(row.year, 0);
                        const unitName = row.unitName || "";
                        const unitUom = "Tons";
                        return (
                          <div key={unitKey} className={cn(urnDetailsTheme.contentCard, "space-y-3")}>
                            <button
                              type="button"
                              onClick={() => toggleUnitCard(unitKey)}
                              className={urnDetailsTheme.unitAccordionHeader}
                            >
                              <span>Manufacturing Unit</span>
                              <ChevronRight className={cn("h-4 w-4 transition-transform", unitExpanded && "rotate-90")} />
                            </button>
                            {unitExpanded ? (
                              <>
                                <div className="space-y-1.5">
                                  <UrnLabel className="normal-case text-gray-500">Unit Name:</UrnLabel>
                                  <UrnInput readOnly value={unitName} className="bg-gray-50/80 dark:bg-gray-950/50" />
                                </div>

                                <div className="space-y-2">
                                  <h4 className={urnDetailsTheme.blockTitle}>Portland Pozzolana Cement (PPC)</h4>
                                  <p className="text-sm font-semibold text-[#37567c] dark:text-emerald-300">Additives</p>
                                  <p className="text-sm text-gray-600 dark:text-gray-400">Provide the details of fly ash used and total quantity of Portland Pozzolana Cement produced in the last one year.</p>
                                  <div className={urnDetailsTheme.tableWrap}>
                                    <table className="w-full">
                                      <thead>
                                        <tr className="bg-gray-50 dark:bg-gray-950/50">
                                          <th className="w-14 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">S. NO</th>
                                          <th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Parameters</th>
                                          <th className="w-40 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Unit of Measurements</th>
                                          <th className="w-44 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Year: {yearText}</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm">1</td><td className="p-3 text-sm">Quantity of Portland Pozzolana Cement Produced</td><td className="p-3 text-sm">{unitUom}</td><td className="p-3 text-sm">{fmt(row.ppcProduced)}</td></tr>
                                        <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm">2</td><td className="p-3 text-sm">Quantity of Fly Ash Used in Portland Pozzolana Cement Production</td><td className="p-3 text-sm">{unitUom}</td><td className="p-3 text-sm">{fmt(row.ppcFlyAshUsed)}</td></tr>
                                        <tr className="border-t border-gray-100 bg-gray-50/50 dark:border-gray-800 dark:bg-gray-950/20"><td className="p-3 text-sm">3</td><td className="p-3 text-sm">{ADMIN_ADDITIVES_ROW_LABELS.ppcContent}</td><td className="p-3 text-sm">%</td><td className="p-3 text-sm">{formatAdminAdditivesPercent(row.ppcFlyAshContentPct)}</td></tr>
                                      </tbody>
                                    </table>
                                  </div>
                                </div>

                                <div className="space-y-2">
                                  <h4 className={urnDetailsTheme.blockTitle}>Portland Slag Cement (PSC)</h4>
                                  <p className="text-sm font-semibold text-[#37567c] dark:text-emerald-300">Additives</p>
                                  <p className="text-sm text-gray-600 dark:text-gray-400">Provide the details of slag used and total quantity of Portland Slag Cement produced in the last one year.</p>
                                  <div className={urnDetailsTheme.tableWrap}>
                                    <table className="w-full">
                                      <thead>
                                        <tr className="bg-gray-50 dark:bg-gray-950/50">
                                          <th className="w-14 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">S. NO</th>
                                          <th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Parameters</th>
                                          <th className="w-40 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Unit of Measurements</th>
                                          <th className="w-44 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Year: {yearText}</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm">1</td><td className="p-3 text-sm">Total Quantity of Portland Slag Cement Produced</td><td className="p-3 text-sm">{unitUom}</td><td className="p-3 text-sm">{fmt(row.pscProduced)}</td></tr>
                                        <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm">2</td><td className="p-3 text-sm">Total Quantity of Slag Used in Portland Slag Cement production</td><td className="p-3 text-sm">{unitUom}</td><td className="p-3 text-sm">{fmt(row.pscSlagUsed)}</td></tr>
                                        <tr className="border-t border-gray-100 bg-gray-50/50 dark:border-gray-800 dark:bg-gray-950/20"><td className="p-3 text-sm">3</td><td className="p-3 text-sm">{ADMIN_ADDITIVES_ROW_LABELS.pscContent}</td><td className="p-3 text-sm">%</td><td className="p-3 text-sm">{formatAdminAdditivesPercent(row.pscSlagContentPct)}</td></tr>
                                      </tbody>
                                    </table>
                                  </div>
                                </div>

                                <div className="space-y-2">
                                  <h4 className={urnDetailsTheme.blockTitle}>Composite Cement (CoC)</h4>
                                  <p className="text-sm font-semibold text-[#37567c] dark:text-emerald-300">Additives</p>
                                  <p className="text-sm text-gray-600 dark:text-gray-400">Provide the details of slag and fly ash used and total quantity of Composite Cement produced in the last one year.</p>
                                  <div className={urnDetailsTheme.tableWrap}>
                                    <table className="w-full">
                                      <thead>
                                        <tr className="bg-gray-50 dark:bg-gray-950/50">
                                          <th className="w-14 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">S. NO</th>
                                          <th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Parameters</th>
                                          <th className="w-40 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Unit of Measurements</th>
                                          <th className="w-44 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Year: {yearText}</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm">1</td><td className="p-3 text-sm">Total Quantity of Composite Cement Produced</td><td className="p-3 text-sm">{unitUom}</td><td className="p-3 text-sm">{fmt(row.cocProduced)}</td></tr>
                                        <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm">2</td><td className="p-3 text-sm">Total Quantity of Slag and Fly Ash Used in Composite Cement Production</td><td className="p-3 text-sm">{unitUom}</td><td className="p-3 text-sm">{fmt(row.cocAdditivesUsed)}</td></tr>
                                        <tr className="border-t border-gray-100 bg-gray-50/50 dark:border-gray-800 dark:bg-gray-950/20"><td className="p-3 text-sm">3</td><td className="p-3 text-sm">{ADMIN_ADDITIVES_ROW_LABELS.cocContent}</td><td className="p-3 text-sm">%</td><td className="p-3 text-sm">{formatAdminAdditivesPercent(row.cocAdditivesContentPct)}</td></tr>
                                      </tbody>
                                    </table>
                                  </div>
                                </div>
                              </>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>

                    <CalcSummary
                      rows={[
                        { label: 'Percentage of Additives in PPC', value: formatAdminAdditivesPercent(additivesRatioCards.ppc) },
                        { label: 'Percentage of Additives Used in PSC', value: formatAdminAdditivesPercent(additivesRatioCards.psc) },
                        { label: 'Percentage of Additives Used in COC', value: formatAdminAdditivesPercent(additivesRatioCards.coc) },
                      ]}
                    />
                  </div>
                ) : null}

                {activeRawStep === 1 ? (
                  <div className={rmStepDataClass}>
                    <div className="space-y-2">
                      <p className="text-sm text-gray-600 dark:text-gray-400">Provide the details of the test carried out</p>
                      <UrnTextarea
                        readOnly
                        value={hazardousDetailsText}
                        placeholder="No test details submitted."
                        className="min-h-[90px] bg-gray-50/80 dark:bg-gray-950/50"
                      />
                    </div>
                    {hazardousRowsDeduped.length === 0 ? (
                      <p className="text-sm text-gray-500 dark:text-gray-400">No hazardous products submitted.</p>
                    ) : (
                      <div className="space-y-4">
                        {hazardousRowsDeduped.map((row, idx) => (
                          <div
                            key={`rm1-product-${idx}`}
                            className={cn(urnDetailsTheme.contentCard, "grid grid-cols-1 gap-3 md:grid-cols-2")}
                          >
                            <div className="space-y-1.5">
                              <UrnLabel className="normal-case text-gray-500">Product Name</UrnLabel>
                              <UrnInput
                                readOnly
                                value={String(row.productsName ?? "").trim() || "—"}
                                className="bg-gray-50/80 dark:bg-gray-950/50"
                              />
                            </div>
                            <div className="space-y-1.5">
                              <UrnLabel className="normal-case text-gray-500">File Name of the Test Report</UrnLabel>
                              <UrnInput
                                readOnly
                                value={String(
                                  row.productsTestReport ?? row.productsTestReportFileName ?? "",
                                ).trim() || "—"}
                                className="bg-gray-50/80 dark:bg-gray-950/50"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="space-y-2">
                      <h5 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        Upload: Test Reports For Hazardous Substances
                      </h5>
                      <ReadOnlyUrnDocumentsTable
                        rows={activeDocs}
                        emptyLabel="No hazardous substance test report uploaded yet."
                      />
                    </div>
                  </div>
                ) : null}

                {activeRawStep === 2 || isRegionalStyleStep || isRapidlyStyleStep || isRecoveryStep ? (
                  <div className="space-y-3">
                    <CalcSummarySingle
                      label="Weighted Average"
                      value={
                        isRegionalStyleStep
                          ? (weightedAverageRegionalMaterials === null ? "N/A" : `${weightedAverageRegionalMaterials.toFixed(2)}%`)
                          : isRapidlyStyleStep
                            ? (weightedAverageRapidlyRenewable === null ? "N/A" : `${weightedAverageRapidlyRenewable.toFixed(2)}%`)
                            : isRecoveryStep
                              ? (weightedAverageRecovery === null ? "N/A" : `${weightedAverageRecovery.toFixed(2)}%`)
                              : (weightedAverageRecycledContent === null ? "N/A" : `${weightedAverageRecycledContent.toFixed(2)}%`)
                      }
                    />
                  </div>
                ) : null}

                {activeRawStep !== 1 ? (
                  <div className="space-y-2">
                    <h5 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Upload: Supporting Documents</h5>
                    <ReadOnlyUrnDocumentsTable rows={displayedDocs} emptyLabel="No supporting documents uploaded yet." />
                  </div>
                ) : null}
              </div>
          </div>
        </div>
      </motion.div>
    );
  };

  const renderManufacturingProcess = () => {
    const mfg = processBundles.processManufacturing;
    const mfgDocs = [...processBundles.processManufacturingDocs].sort(compareManufacturingProcessDocsNewestFirst);
    const docRows = mapManufacturingSupportingDocRowsSorted(mfgDocs, documentStreamContext);
    const dedupedUnits = processBundles.processManufacturingUnits;
    const getNum = (obj: Record<string, unknown>, key: string) => parseOptionalNumber(obj[key]);
    const getStr = (obj: Record<string, unknown>, key: string) => String(obj[key] ?? "");
    const weightedTotals = buildManufacturingWeightedTotals(
      dedupedUnits.map((u) => u as unknown as Record<string, unknown>)
    );
    return (
      <motion.div {...fadeIn(0.05)} className="space-y-6">
        {renderTabReviewActions("manufacturing-process")}
        {renderAdminReview("manufacturing-process", `manufacturing-${mfg?._id ?? "none"}`)}
        <div className="space-y-4">
          <SectionHeader title="Manufacturing Process – Introduction" expanded={isExpanded("mfg-energy")} onToggle={() => toggleSection("mfg-energy")} />
          <div className={urnDetailsTheme.processSectionCard}>
            {isExpanded("mfg-energy") ? (
              <div className="space-y-6 p-6 text-sm text-gray-700 dark:text-gray-300">
                <div className="space-y-3">
                  <h4 className="text-xl font-semibold text-[#37567c]">Energy Efficiency - Introduction</h4>
                  <p>Enhance energy efficiency in the manufacturing process of the product, to reduce environmental impacts.</p>
                  <h5 className={urnDetailsTheme.subheading}>Award of Points:</h5>
                  <p>Establish specific energy consumption of the plant and monitor it on a continuous basis. Implement projects for improving energy efficiency and benchmark at national/international level.</p>
                </div>

                <div className="space-y-3">
                  <h4 className="text-xl font-semibold text-[#37567c]">Water Efficiency - Introduction</h4>
                  <p>Incorporate water efficiency measures in the manufacturing process to reduce potable water consumption and implement measures to benefit society at large.</p>
                  <h5 className={urnDetailsTheme.subheading}>Award of Points:</h5>
                  <p>Implement water efficient measures & technologies and recycle waste water from the plant to reduce the fresh water consumption.</p>
                </div>

                <div className="space-y-3">
                  <h4 className="text-xl font-semibold text-[#37567c]">Renewable Energy - Introduction</h4>
                  <p>Encourage the use of onsite and off-site renewable energy sources to reduce the dependence on fossil fuels and their associated environmental impacts.</p>
                  <h5 className={urnDetailsTheme.subheading}>Award of Points:</h5>
                  <p>Install onsite and off-site renewable energy systems to offset energy generated by burning fossil fuels.</p>
                </div>
              </div>
            ) : null}

            <div
              className={cn(
                "space-y-6 p-6",
                isExpanded("mfg-energy") && "border-t border-border-subtle",
              )}
            >
              <div className="space-y-3">
                {dedupedUnits.length === 0 ? (
                  <p className="text-sm text-gray-500 dark:text-gray-400">No manufacturing-unit metrics submitted.</p>
                ) : (
                  <div className="space-y-4">
                    {dedupedUnits.map((u, i) => {
                      const unit = u as unknown as Record<string, unknown>;
                      const unitKey = `mfg-unit-${i}`;
                      const expanded = isUnitCardExpanded(unitKey);
                      const y1 = getStr(unit, "ecdYear1") || "Year 1";
                      const y2 = getStr(unit, "ecdYear2") || "Year 2";
                      const y3 = getStr(unit, "ecdYear3") || "Year 3";

                      const waterMetrics = buildWaterConsumptionUnitMetrics(unit);
                      const onsiteKcal = calcOnsiteRenewableKcal(unit);
                      const offsiteKcal = calcOffsiteRenewableKcal(unit);

                      return (
                        <div key={manufacturingUnitDedupeKey(u)} className={cn(urnDetailsTheme.contentCard, "space-y-3")}>
                          <button
                            type="button"
                            onClick={() => toggleUnitCard(unitKey)}
                            className={urnDetailsTheme.unitAccordionHeader}
                          >
                            <span>Manufacturing Unit</span>
                            <ChevronRight className={cn("h-4 w-4 transition-transform", expanded && "rotate-90")} />
                          </button>
                          {expanded ? (
                            <>
                              <div className="space-y-1.5"><UrnLabel className="normal-case text-gray-500">Unit Name:</UrnLabel><UrnInput readOnly value={String(u.unitName ?? "—")} className="bg-gray-50/80 dark:bg-gray-950/50" /></div>
                              <div className="space-y-1.5"><UrnLabel className="normal-case text-gray-500">Renewable Energy Utilization:</UrnLabel><UrnInput readOnly value={formatRenewableEnergyUtilizationLabel(u.renewableEnergyUtilization)} className="bg-gray-50/80 dark:bg-gray-950/50" /></div>

                              <h4 className={urnDetailsTheme.blockTitle}>Energy Consumption Details</h4>
                              <div className={urnDetailsTheme.tableWrap}>
                                <table className="w-full">
                                  <thead><tr className="bg-gray-50 dark:bg-gray-950/50"><th className="w-10 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">S. No</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Parameters</th><th className="w-32 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Unit of Measurements</th><th className="w-24 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">{y1}</th><th className="w-24 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">{y2}</th><th className="w-24 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">{y3}</th></tr></thead>
                                  <tbody>
                                    {buildEnergyConsumptionDisplayRows(unit).map((row) => (
                                      <tr key={row.sno} className="border-t border-gray-100">
                                        <td className="p-3 text-sm">{row.sno}</td>
                                        <td className="p-3 text-sm">{row.parameter}</td>
                                        <td className="p-3 text-sm">{row.unit || "—"}</td>
                                        <td className="p-3 text-sm">{row.y1}</td>
                                        <td className="p-3 text-sm">{row.y2}</td>
                                        <td className="p-3 text-sm">{row.y3}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                              <UrnTextarea readOnly value={String(u.measuresImplementedMpUnits ?? "—")} className="min-h-[90px] bg-gray-50/80 dark:bg-gray-950/50" />

                              <h4 className={urnDetailsTheme.blockTitle}>Water Consumption Details</h4>
                              <div className={urnDetailsTheme.tableWrap}>
                                <table className="w-full">
                                  <thead><tr className="bg-gray-50 dark:bg-gray-950/50"><th className="w-10 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">S.</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Parameters</th><th className="w-24 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Unit</th><th className="w-24 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">{getStr(unit, "wcdYear1")}</th><th className="w-24 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">{getStr(unit, "wcdYear2")}</th><th className="w-24 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">{getStr(unit, "wcdYear3")}</th></tr></thead>
                                  <tbody>
                                    <tr className="border-t border-gray-100"><td className="p-3 text-sm">1</td><td className="p-3 text-sm">Production</td><td className="p-3 text-sm">{getStr(unit, "wcdProductionUnit") || "—"}</td><td className="p-3 text-sm">{formatEcd2(waterMetrics.productionYear1)}</td><td className="p-3 text-sm">{formatEcd2(waterMetrics.productionYear2)}</td><td className="p-3 text-sm">{formatEcd2(waterMetrics.productionYear3)}</td></tr>
                                    <tr className="border-t border-gray-100"><td className="p-3 text-sm">2</td><td className="p-3 text-sm">Water Consumption</td><td className="p-3 text-sm">{getStr(unit, "wcdWaterUnit") || "—"}</td><td className="p-3 text-sm">{formatEcd2(waterMetrics.waterYear1)}</td><td className="p-3 text-sm">{formatEcd2(waterMetrics.waterYear2)}</td><td className="p-3 text-sm">{formatEcd2(waterMetrics.waterYear3)}</td></tr>
                                    <tr className="border-t border-gray-100"><td className="p-3 text-sm">3</td><td className="p-3 text-sm">Specific Water Consumption</td><td className="p-3 text-sm">Water / Production</td><td className="p-3 text-sm">{formatEcd2(waterMetrics.specificWaterYear1)}</td><td className="p-3 text-sm">{formatEcd2(waterMetrics.specificWaterYear2)}</td><td className="p-3 text-sm">{formatEcd2(waterMetrics.specificWaterYear3)}</td></tr>
                                    <tr className="border-t border-gray-100"><td className="p-3 text-sm">4</td><td className="p-3 text-sm">Reduction in Specific Water Consumption</td><td className="p-3 text-sm">%</td><td className="p-3 text-sm">—</td><td className="p-3 text-sm">—</td><td className="p-3 text-sm">{formatEcd2(waterMetrics.reductionPercent)}</td></tr>
                                  </tbody>
                                </table>
                              </div>
                              <UrnTextarea readOnly value={String(u.detailsOfRainWaterHarvestingMpUnits ?? "—")} className="min-h-[90px] bg-gray-50/80 dark:bg-gray-950/50" />

                              {isRenewableEnergyUtilizationYes(u.renewableEnergyUtilization) ? (
                              <>
                              <h4 className={urnDetailsTheme.blockTitle}>Table: Renewable Energy</h4>
                              <div className={urnDetailsTheme.tableWrap}>
                                <table className="w-full">
                                  <thead><tr className="bg-gray-50 dark:bg-gray-950/50"><th className="w-10 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">S.</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Onsite Renewable Sources</th><th className="w-24 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Units</th><th className="w-40 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Value</th></tr></thead>
                                  <tbody>
                                    <tr className="border-t border-gray-100"><td className="p-3 text-sm">1</td><td className="p-3 text-sm">Solar Photovoltaic</td><td className="p-3 text-sm">kWh</td><td className="p-3 text-sm">{(getNum(unit, "reSolarPhotovoltaic") ?? 0).toFixed(2)}</td></tr>
                                    <tr className="border-t border-gray-100"><td className="p-3 text-sm">2</td><td className="p-3 text-sm">Wind</td><td className="p-3 text-sm">kWh</td><td className="p-3 text-sm">{(getNum(unit, "reWind") ?? 0).toFixed(2)}</td></tr>
                                    <tr className="border-t border-gray-100"><td className="p-3 text-sm">3</td><td className="p-3 text-sm">Biomass</td><td className="p-3 text-sm">kCal</td><td className="p-3 text-sm">{(getNum(unit, "reBiomass") ?? 0).toFixed(2)}</td></tr>
                                    <tr className="border-t border-gray-100"><td className="p-3 text-sm">4</td><td className="p-3 text-sm">Solar Thermal</td><td className="p-3 text-sm">kCal</td><td className="p-3 text-sm">{(getNum(unit, "reSolarThermal") ?? 0).toFixed(2)}</td></tr>
                                    <tr className="border-t border-gray-100"><td className="p-3 text-sm">5</td><td className="p-3 text-sm">Others</td><td className="p-3 text-sm">{getStr(unit, "reOthersUnit") || "kWh"}</td><td className="p-3 text-sm">{(getNum(unit, "reOthers") ?? 0).toFixed(2)}</td></tr>
                                    <tr className="border-t border-gray-100"><td className="p-3 text-sm">6</td><td className="p-3 text-sm font-semibold">Total Renewable Energy Consumed</td><td className="p-3 text-sm">kCal</td><td className="p-3 text-sm">{onsiteKcal.toFixed(2)}</td></tr>
                                  </tbody>
                                </table>
                              </div>
                              <div className={urnDetailsTheme.tableWrap}>
                                <table className="w-full">
                                  <thead><tr className="bg-gray-50 dark:bg-gray-950/50"><th className="w-10 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">S.</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Offsite Renewable Sources</th><th className="w-24 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Units</th><th className="w-40 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Value</th></tr></thead>
                                  <tbody>
                                    <tr className="border-t border-gray-100"><td className="p-3 text-sm">1</td><td className="p-3 text-sm">Number of units of offsite renewable power wheeled through GRID</td><td className="p-3 text-sm">kWh</td><td className="p-3 text-sm">{(getNum(unit, "offsiteRenewablePower") ?? 0).toFixed(2)}</td></tr>
                                    <tr className="border-t border-gray-100"><td className="p-3 text-sm">2</td><td className="p-3 text-sm font-semibold">Offsite Renewable Energy Consumed</td><td className="p-3 text-sm">kCal</td><td className="p-3 text-sm">{offsiteKcal.toFixed(2)}</td></tr>
                                  </tbody>
                                </table>
                              </div>
                              </>
                              ) : null}

                            </>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
              <CalcSummarySingle
                label="Overall Reduction in Specific Energy Consumption on Weighted Average basis"
                formula="[(sum of total energy in base year / sum of production in base year) - (sum of total energy in reporting year / sum of production in reporting year)] / (sum of total energy in base year / sum of production in base year) x 100"
                value={formatEcd2(weightedTotals.overallEnergyReductionPercent)}
              />
              <CalcSummarySingle
                label="Overall Reduction in Specific Water Consumption on Weighted Average basis"
                formula="[(sum of water in base year / sum of production in base year) - (sum of water in reporting year / sum of production in reporting year)] / (sum of water in base year / sum of production in base year) x 100"
                value={formatEcd2(weightedTotals.overallWaterReductionPercent)}
              />
              {dedupedUnits.some((unit) => isRenewableEnergyUtilizationYes(unit.renewableEnergyUtilization)) ? (
              <CalcSummarySingle
                label="Renewable Energy as a Percentage of Total Energy Consumption:"
                formula="[(sum of renewable energy) / (sum of total energy)] x 100"
                value={formatEcd2(weightedTotals.overallRenewablePercent)}
              />
              ) : null}
              <div className="space-y-1.5">
                <UrnLabel className="normal-case text-gray-500">
                  Provide the details of the beyond the fence initiatives implemented by the company.
                </UrnLabel>
                <UrnTextarea readOnly value={String(mfg?.beyondTheFenceInitiatives ?? "—")} className="min-h-[90px] bg-gray-50/80 dark:bg-gray-950/50" />
              </div>
              <h4 className="text-sm font-bold text-gray-900 dark:text-gray-100">Upload: Supporting Documents</h4>
              <ReadOnlyUrnDocumentsTable rows={docRows} emptyLabel="No supporting documents uploaded yet." />
            </div>
          </div>
        </div>
      </motion.div>
    );
  };

  const renderWasteManagement = () => {
    const wm = processBundles.processWasteManagement;
    const docs = mapWasteManagementSupportingDocRows(
      processBundles.processWasteManagementDocs,
      documentStreamContext,
    );
    const dedupedUnits = processBundles.processWasteManagementUnits;
    const getNum = (obj: Record<string, unknown>, key: string) => parseOptionalNumber(obj[key]);
    const getStr = (obj: Record<string, unknown>, key: string) => String(obj[key] ?? "");

    const wasteCards = buildWasteManagementFooterTotals(
      dedupedUnits.map((u) => u as unknown as Record<string, unknown>)
    );

    return (
      <motion.div {...fadeIn(0.05)} className="space-y-6">
        {renderTabReviewActions("waste-management")}
        {renderAdminReview("waste-management", `waste-management-${wm?._id ?? "none"}`)}
        <div className="space-y-4">
          <SectionHeader title="Waste Management – Introduction" expanded={isExpanded("wm-intro")} onToggle={() => toggleSection("wm-intro")} />
          <div className={urnDetailsTheme.processSectionCard}>
            {isExpanded("wm-intro") ? (
              <div className="space-y-6 p-6">
              <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                <h5 className={urnDetailsTheme.subheading}>Intent:</h5>
                <p>
                  Encourage the manufacturer to implement appropriate handling and disposal of hazardous and non hazardous
                  waste generated during product manufacturing, thereby reduce environmental impacts.
                </p>
                <h5 className={urnDetailsTheme.subheading}>Award of Points:</h5>
                <p>
                  Minimize hazardous and non hazardous waste generation and sent to landfill or incineration through
                  3R principle (Reduce, Reuse and Recycle).
                </p>
              </div>

              <div className={urnDetailsTheme.tableWrap}>
                <table className="w-full">
                  <thead>
                    <tr className="bg-gray-50 dark:bg-gray-950/50">
                      <th className="w-24 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Credits</th>
                      <th className="w-2/5 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Criteria</th>
                      <th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Credit Points</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-t border-gray-100 dark:border-gray-800">
                      <td className="p-3 text-sm text-gray-700 dark:text-gray-300">5</td>
                      <td className="p-3 text-sm text-gray-700 dark:text-gray-300">Waste Management</td>
                      <td className="p-3 text-sm text-gray-700 dark:text-gray-300"></td>
                    </tr>
                    <tr className="border-t border-gray-100 dark:border-gray-800">
                      <td className="p-3 text-sm text-gray-700 dark:text-gray-300" rowSpan={7}>Credit 5</td>
                      <td className="p-3 text-sm font-semibold text-gray-700 dark:text-gray-300">Hazardous Waste</td>
                      <td className="p-3 text-sm text-gray-700 dark:text-gray-300" rowSpan={7}>Points will be allotted as per the respective product standard</td>
                    </tr>
                    <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">â‰¥ 5% reduction in disposal of waste per unit of production</td></tr>
                    <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">â‰¥ 10% reduction in disposal of waste per unit of production</td></tr>
                    <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">â‰¥ 15% reduction in disposal of waste per unit of production</td></tr>
                    <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm font-semibold text-gray-700 dark:text-gray-300">Non Hazardous Waste</td></tr>
                    <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">â‰¥ 20% reduction in disposal of waste per unit of production</td></tr>
                    <tr className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 text-sm text-gray-700 dark:text-gray-300">â‰¥ 30% reduction in disposal of waste per unit of production</td></tr>
                  </tbody>
                </table>
              </div>

              <div className="space-y-1.5 text-sm text-gray-700 dark:text-gray-300">
                <h5 className={urnDetailsTheme.blockTitle}>Exemplary Performance:</h5>
                <p>
                  This credit is eligible for exemplary performance under Innovation Credit, if the reduction in hazardous
                  and non hazardous waste disposal exceeds the specified threshold limits.
                </p>
              </div>
              </div>
            ) : null}

            <div
              className={cn(
                "space-y-6 p-6",
                isExpanded("wm-intro") && "border-t border-border-subtle",
              )}
            >
              <div className="space-y-3">
                {dedupedUnits.length === 0 ? (
                  <p className="text-sm text-gray-500 dark:text-gray-400">No waste-management unit details submitted.</p>
                ) : (
                  <div className="space-y-4">
                    {dedupedUnits.map((u, i) => {
                      const unit = u as unknown as Record<string, unknown>;
                      const unitKey = `wm-unit-${i}`;
                      const expanded = isUnitCardExpanded(unitKey);
                      const hy1 = getStr(unit, "hazardousWasteYear1");
                      const hy2 = getStr(unit, "hazardousWasteYear2");
                      const hy3 = getStr(unit, "hazardousWasteYear3");
                      const hazardous = buildHazardousWasteUnitMetrics(unit);
                      const nonHazardous = buildNonHazardousWasteUnitMetrics(unit);
                      const nhy1 = getStr(unit, "nonHazardousWasteYear1");
                      const nhy2 = getStr(unit, "nonHazardousWasteYear2");
                      const nhy3 = getStr(unit, "nonHazardousWasteYear3");

                      return (
                        <div key={`${u._id ?? "wm-unit"}-${i}`} className={cn(urnDetailsTheme.contentCard, "space-y-3")}>
                          <button
                            type="button"
                            onClick={() => toggleUnitCard(unitKey)}
                            className={urnDetailsTheme.unitAccordionHeader}
                          >
                            <span>Manufacturing Unit</span>
                            <ChevronRight className={cn("h-4 w-4 transition-transform", expanded && "rotate-90")} />
                          </button>
                          {expanded ? (
                            <>
                              <div className="space-y-1.5">
                                <UrnLabel className="normal-case text-gray-500">Unit Name:</UrnLabel>
                                <UrnInput readOnly value={String(u.unitName ?? "—")} className="bg-gray-50/80 dark:bg-gray-950/50" />
                              </div>

                              <h4 className={urnDetailsTheme.blockTitle}>Hazardous Waste</h4>
                              <div className={urnDetailsTheme.tableWrap}>
                                <table className="w-full">
                                  <thead><tr className="bg-gray-50 dark:bg-gray-950/50"><th className="w-10 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">S. No</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Parameters</th><th className="w-28 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Unit of Measurements</th><th className="w-20 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">&nbsp;</th><th className="w-20 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">&nbsp;</th><th className="w-20 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">&nbsp;</th></tr></thead>
                                  <tbody>
                                    <tr className="border-t border-gray-100"><td className="p-3 text-sm">1</td><td className="p-3 text-sm">Production</td><td className="p-3 text-sm">{getStr(unit, "hazardousWasteProductionUnit") || "—"}</td><td className="p-3 text-sm">{formatWmMetric(hazardous.productionYear1)}</td><td className="p-3 text-sm">{formatWmMetric(hazardous.productionYear2)}</td><td className="p-3 text-sm">{formatWmMetric(hazardous.productionYear3)}</td></tr>
                                    <tr className="border-t border-gray-100"><td className="p-3 text-sm">2</td><td className="p-3 text-sm">Quantity of Hazardous Waste Generated</td><td className="p-3 text-sm">{getStr(unit, "hazardousWasteQuantityUnit") || "—"}</td><td className="p-3 text-sm">{formatWmMetric(hazardous.quantityYear1)}</td><td className="p-3 text-sm">{formatWmMetric(hazardous.quantityYear2)}</td><td className="p-3 text-sm">{formatWmMetric(hazardous.quantityYear3)}</td></tr>
                                    <tr className="border-t border-gray-100"><td className="p-3 text-sm">3</td><td className="p-3 text-sm">Specific Hazardous Waste Disposed</td><td className="p-3 text-sm">Qty / Production</td><td className="p-3 text-sm">{formatWmMetric(hazardous.specificYear1)}</td><td className="p-3 text-sm">{formatWmMetric(hazardous.specificYear2)}</td><td className="p-3 text-sm">{formatWmMetric(hazardous.specificYear3)}</td></tr>
                                    <tr className="border-t border-gray-100"><td className="p-3 text-sm">4</td><td className="p-3 text-sm">Reduction in Specific Hazardous Waste Disposal</td><td className="p-3 text-sm">%</td><td className="p-3 text-sm" colSpan={3}>{formatWmMetric(hazardous.reductionPercent)}</td></tr>
                                  </tbody>
                                </table>
                              </div>

                              <h4 className={urnDetailsTheme.blockTitle}>Non Hazardous Waste</h4>
                              <div className={urnDetailsTheme.tableWrap}>
                                <table className="w-full">
                                  <thead><tr className="bg-gray-50 dark:bg-gray-950/50"><th className="w-10 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">S. No</th><th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Parameters</th><th className="w-28 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Unit of Measurements</th><th className="w-20 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">&nbsp;</th><th className="w-20 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">&nbsp;</th><th className="w-20 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">&nbsp;</th></tr></thead>
                                  <tbody>
                                    <tr className="border-t border-gray-100"><td className="p-3 text-sm">1</td><td className="p-3 text-sm">Production</td><td className="p-3 text-sm">{getStr(unit, "nonHazardousWasteProductionUnit") || "—"}</td><td className="p-3 text-sm">{formatWmMetric(nonHazardous.productionYear1)}</td><td className="p-3 text-sm">{formatWmMetric(nonHazardous.productionYear2)}</td><td className="p-3 text-sm">{formatWmMetric(nonHazardous.productionYear3)}</td></tr>
                                    <tr className="border-t border-gray-100"><td className="p-3 text-sm">2</td><td className="p-3 text-sm">Quantity of Non Hazardous Waste Generated</td><td className="p-3 text-sm">{getStr(unit, "nonHazardousWasteWaterUnit") || "—"}</td><td className="p-3 text-sm">{formatWmMetric(nonHazardous.quantityYear1)}</td><td className="p-3 text-sm">{formatWmMetric(nonHazardous.quantityYear2)}</td><td className="p-3 text-sm">{formatWmMetric(nonHazardous.quantityYear3)}</td></tr>
                                    <tr className="border-t border-gray-100"><td className="p-3 text-sm">3</td><td className="p-3 text-sm">Specific Non Hazardous Waste Disposed</td><td className="p-3 text-sm">Qty / Production</td><td className="p-3 text-sm">{formatWmMetric(nonHazardous.specificYear1)}</td><td className="p-3 text-sm">{formatWmMetric(nonHazardous.specificYear2)}</td><td className="p-3 text-sm">{formatWmMetric(nonHazardous.specificYear3)}</td></tr>
                                    <tr className="border-t border-gray-100"><td className="p-3 text-sm">4</td><td className="p-3 text-sm">Reduction in Specific Non Hazardous Waste Disposal</td><td className="p-3 text-sm">%</td><td className="p-3 text-sm" colSpan={3}>{formatWmMetric(nonHazardous.reductionPercent)}</td></tr>
                                  </tbody>
                                </table>
                              </div>

                              <div className="space-y-1.5">
                                <UrnLabel className="normal-case text-gray-500">
                                  Provide the details of the waste management related projects implemented by the company
                                  for reducing hazardous and non hazardous waste generation and disposal.
                                </UrnLabel>
                                <UrnTextarea readOnly value={String(u.wmImplementationDetailsWmUnits ?? "—")} className="min-h-[90px] bg-gray-50/80 dark:bg-gray-950/50" />
                              </div>
                            </>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <CalcSummary
                rows={[
                  { label: 'Sum of all Hazardous waste', value: wasteCards.hazardousWasteSum.toFixed(2) },
                  { label: 'Sum of all Non Hazardous waste', value: wasteCards.nonHazardousWasteSum.toFixed(2) },
                  {
                    label: 'Overall Reduction in Specific Hazardous Waste Disposal on Weighted Average basis',
                    value: wasteCards.hazardousFinalValue.toFixed(2),
                  },
                  {
                    label: 'Overall Reduction in Specific Non Hazardous Waste Disposal on Weighted Average basis',
                    value: wasteCards.nonHazardousFinalValue.toFixed(2),
                  },
                ]}
              />

              <div className="space-y-3">
                <h4 className={urnDetailsTheme.blockTitle}>Upload: Supporting Documents</h4>
                <ReadOnlyUrnDocumentsTable rows={docs} emptyLabel="No waste-management document uploaded yet." />
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    );
  };

  const renderLifeCycleApproach = () => {
    const lca = processBundles.processLifeCycleApproach;
    const assessDocs = mapLifeCycleApproachDocRows(
      processBundles.processLifeCycleDocs,
      "assessment",
      documentStreamContext,
    );
    const supportDocs = mapLifeCycleApproachDocRows(
      processBundles.processLifeCycleDocs,
      "implementation",
      documentStreamContext,
    );

    const lcaRecord = (lca ?? {}) as Record<string, unknown>;
    const lcaImplementationDetailsCandidates = [
      lca?.lifeCycleImplementationDetails,
      typeof lcaRecord.measuresImplemented === "string" ? lcaRecord.measuresImplemented : "",
      typeof lcaRecord.implementationDetails === "string" ? lcaRecord.implementationDetails : "",
      typeof lcaRecord.details === "string" ? lcaRecord.details : "",
    ];
    const lcaImplementationDetails =
      lcaImplementationDetailsCandidates.find((value) => typeof value === "string" && value.trim()) ?? "";

    return (
      <motion.div {...fadeIn(0.05)} className="space-y-6">
        {renderTabReviewActions("life-cycle-approach")}
        {renderAdminReview("life-cycle-approach", `life-cycle-${lca?._id ?? "none"}`)}
        <div className="space-y-4">
          <SectionHeader title="Life Cycle Approach - Introduction" expanded={isExpanded("lca-intro")} onToggle={() => toggleSection("lca-intro")} />
          {isExpanded("lca-intro") && (
            <div className={cn(urnDetailsTheme.processSectionCard, "space-y-6 p-6")}>
              <div className="space-y-3 text-sm text-gray-700 dark:text-gray-300">
                <div className="space-y-1.5">
                  <h4 className={urnDetailsTheme.blockTitle}>Intent:</h4>
                  <p>
                    Identify environmental impacts at every stage of the product life cycle and implement measures to
                    reduce environmental impacts.
                  </p>
                </div>
                <div className="space-y-1.5">
                  <h4 className={urnDetailsTheme.blockTitle}>Award of Points:</h4>
                  <p>
                    Carryout life cycle analysis considering Cradle to Cradle / Cradle to Gate / Gate to Gate as
                    boundary condition by external agency or internal team, using a validated LCA tool and identify
                    emission reduction strategies. Identified strategies shall be implemented for reducing the
                    environmental impacts.
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-800">
                <table className="min-w-full border-collapse text-sm text-gray-800 dark:text-gray-200">
                  <thead>
                    <tr className="bg-gray-50 dark:bg-gray-950/50">
                      <th className="border border-gray-200 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600 dark:border-gray-700 dark:text-gray-400">
                        CREDITS
                      </th>
                      <th className="border border-gray-200 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600 dark:border-gray-700 dark:text-gray-400">
                        CRITERIA
                      </th>
                      <th className="border border-gray-200 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600 dark:border-gray-700 dark:text-gray-400">
                        CREDIT POINTS
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="border border-gray-200 px-4 py-3 align-top font-medium dark:border-gray-700">6</td>
                      <td className="border border-gray-200 px-4 py-3 align-top text-lg font-medium text-gray-500 dark:border-gray-700 dark:text-gray-400">
                        Life Cycle Approach
                      </td>
                      <td className="border border-gray-200 px-4 py-3 align-top dark:border-gray-700" />
                    </tr>
                    <tr>
                      <td className="border border-gray-200 px-4 py-3 align-top font-medium dark:border-gray-700" rowSpan={5}>
                        Credit 6.1
                      </td>
                      <td className="border border-gray-200 px-4 py-3 align-top text-gray-700 dark:border-gray-700 dark:text-gray-300">
                        Carry out life cycle analysis considering &lsquo;Cradle to Cradle / Cradle to Gate / Gate to
                        Gate&rsquo; as boundary condition and identify environmental reduction strategies.
                      </td>
                      <td className="border border-gray-200 px-4 py-3 align-middle text-gray-700 dark:border-gray-700 dark:text-gray-300" rowSpan={5}>
                        Points will be allotted as per the respective product standard
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-gray-200 px-4 py-3 align-top font-semibold text-gray-900 dark:border-gray-700 dark:text-gray-100">
                        Implementation of Identified Strategies and Quantification of Benefits
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-gray-200 px-4 py-3 align-top text-gray-700 dark:border-gray-700 dark:text-gray-300">
                        Strategies implemented &ge; 1
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-gray-200 px-4 py-3 align-top text-gray-700 dark:border-gray-700 dark:text-gray-300">
                        Strategies implemented &ge; 2
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-gray-200 px-4 py-3 align-top text-gray-700 dark:border-gray-700 dark:text-gray-300">
                        Strategies implemented &ge; 3
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="space-y-1.5 text-sm text-gray-700 dark:text-gray-300">
                <h4 className={urnDetailsTheme.blockTitle}>Exemplary Performance:</h4>
                <p>
                  This credit is eligible for exemplary performance under Innovation Credit, if the strategies
                  implemented for reducing environmental impacts are exceeded the specified threshold limits.
                </p>
              </div>
            </div>
          )}
        </div>

        <div className={cn(urnDetailsTheme.processSectionCard, "space-y-3 p-6")}>
          <h4 className={urnDetailsTheme.blockTitle}>Upload: Life Cycle Assessment Report</h4>
          <ReadOnlyUrnDocumentsTable rows={assessDocs} emptyLabel="No life cycle assessment report uploaded yet." />
        </div>

        <div className={cn(urnDetailsTheme.processSectionCard, "space-y-3 bg-surface-muted/50 p-6")}>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Provide the details of the measures implemented to reduce the environmental impact based on life cycle
            assessment.
          </p>
          <UrnTextarea
            readOnly
            value={lcaImplementationDetails}
            placeholder="No life-cycle implementation details submitted."
            className="min-h-[100px] bg-white dark:bg-gray-950/50"
          />
        </div>

        <div className={cn(urnDetailsTheme.processSectionCard, "space-y-3 p-6")}>
          <h4 className={urnDetailsTheme.blockTitle}>Upload: Supporting Documents</h4>
          <ReadOnlyUrnDocumentsTable rows={supportDocs} emptyLabel="No supporting documents uploaded yet." />
        </div>
      </motion.div>
    );
  };

  const renderProductStewardship = () => {
    const ps = processBundles.processProductStewardship;
    const seaDocs = mapDocsToRowsBySubsections(
      processBundles.processProductStewardshipDocs,
      "process_product_stewardship",
      [
        "sea_supporting_documents",
        "stakeholder_education_supporting_documents",
        "stakeholder_education_and_awareness_supporting_documents",
      ],
      documentStreamContext,
    );
    const qmDocs = mapDocsToRowsBySubsections(
      processBundles.processProductStewardshipDocs,
      "process_product_stewardship",
      [
        "qm_supporting_documents",
        "quality_management_supporting_documents",
        "quality_management_system_supporting_documents",
      ],
      documentStreamContext,
    );
    const eprDocs = mapDocsToRowsBySubsections(
      processBundles.processProductStewardshipDocs,
      "process_product_stewardship",
      ["epr_supporting_documents", "extended_producer_responsibility_supporting_documents"],
      documentStreamContext,
    );
    const psRecord = (ps ?? {}) as Record<string, unknown>;
    const stakeholderDetailsCandidates = [
      typeof psRecord.stakeholderEducationAndAwarenessDetails === "string" ? psRecord.stakeholderEducationAndAwarenessDetails : "",
      typeof psRecord.seaImplementationDetails === "string" ? psRecord.seaImplementationDetails : "",
      typeof psRecord.stakeholderEducationDetails === "string" ? psRecord.stakeholderEducationDetails : "",
      typeof psRecord.details === "string" ? psRecord.details : "",
    ];
    const stakeholderDetails =
      stakeholderDetailsCandidates.find((value) => typeof value === "string" && value.trim()) ?? "";

    const qualityDetailsCandidates = [
      ps?.qualityManagementDetails,
      typeof psRecord.qmsImplementationDetails === "string" ? psRecord.qmsImplementationDetails : "",
      typeof psRecord.qualityManagementSystemDetails === "string" ? psRecord.qualityManagementSystemDetails : "",
    ];
    const qualityDetails =
      qualityDetailsCandidates.find((value) => typeof value === "string" && value.trim()) ?? "";

    const eprTakeBackCandidates = [
      ps?.eprImplementedDetails,
      typeof psRecord.eprTakeBackDetails === "string" ? psRecord.eprTakeBackDetails : "",
      typeof psRecord.extendedProducerResponsibilityDetails === "string" ? psRecord.extendedProducerResponsibilityDetails : "",
    ];
    const eprTakeBackDetails =
      eprTakeBackCandidates.find((value) => typeof value === "string" && value.trim()) ?? "";

    const eprPackagingCandidates = [
      ps?.eprGreenPackagingDetails,
      typeof psRecord.greenPackagingDetails === "string" ? psRecord.greenPackagingDetails : "",
      typeof psRecord.eprPackagingDetails === "string" ? psRecord.eprPackagingDetails : "",
    ];
    const eprPackagingDetails =
      eprPackagingCandidates.find((value) => typeof value === "string" && value.trim()) ?? "";

    return (
      <motion.div {...fadeIn(0.05)} className="space-y-6">
        {renderTabReviewActions("product-stewardship")}
        {renderAdminReview("product-stewardship", `product-stewardship-${ps?._id ?? "none"}`)}
        <div className="space-y-4">
          <div className={urnDetailsTheme.accordionShell}>
            <SectionHeader
              title="Product Stewardship - Introduction"
              expanded={isExpanded("ps-sea")}
              onToggle={() => toggleSection("ps-sea")}
              icon={Cloud}
            />
          {isExpanded("ps-sea") && (
            <div className={urnDetailsTheme.accordionBody}>
              <h4 className="text-[28px] font-semibold leading-tight text-[#2d5a45] dark:text-emerald-400">
                Stakeholder Education and Awareness
              </h4>
              <div>
                <div className="font-bold text-gray-900 dark:text-gray-100">Intent:</div>
                <p className="mt-1.5">
                  Educate those involved in handling the product at every stage of post-dispatch, so as to reap the
                  intended environmental benefits of the green product.
                </p>
              </div>
              <div>
                <div className="font-bold text-gray-900 dark:text-gray-100">Award of Points:</div>
                <p className="mt-1.5">
                  Manufacturer to develop and implement stakeholder&apos;s specific awareness and information sharing
                  programmes for reaping the benefits of Green Products at every stage after dispatch of the product.
                </p>
              </div>

              <div className="overflow-x-auto border border-gray-300 dark:border-gray-600">
                <table className="w-full min-w-[520px] border-collapse text-sm">
                  <thead>
                    <tr className="bg-gray-100 dark:bg-gray-950/50">
                      <th className="w-[18%] border border-gray-300 px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-gray-700 dark:border-gray-600 dark:text-gray-300">
                        CREDITS
                      </th>
                      <th className="border border-gray-300 px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-gray-700 dark:border-gray-600 dark:text-gray-300">
                        CRITERIA
                      </th>
                      <th className="w-[22%] border border-gray-300 px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-gray-700 dark:border-gray-600 dark:text-gray-300">
                        CREDIT POINTS
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="border border-gray-300 px-4 py-3 text-center align-middle text-base font-semibold text-gray-900 dark:border-gray-600 dark:text-gray-100">
                        7
                      </td>
                      <td className="border border-gray-300 px-4 py-3 align-top text-gray-800 dark:border-gray-600 dark:text-gray-200">
                        Product Stewardship
                      </td>
                      <td className="border border-gray-300 px-4 py-3 align-middle dark:border-gray-600" />
                    </tr>
                    <tr>
                      <td
                        rowSpan={3}
                        className="border border-gray-300 px-4 py-3 text-center align-middle text-base font-semibold text-gray-900 dark:border-gray-600 dark:text-gray-100"
                      >
                        Credit 7.1
                      </td>
                      <td className="border border-gray-300 px-4 py-3 align-top text-gray-800 dark:border-gray-600 dark:text-gray-200">
                        Stakeholder Education and Awareness
                      </td>
                      <td className="border border-gray-300 px-4 py-3 align-middle dark:border-gray-600" />
                    </tr>
                    <tr>
                      <td className="border border-gray-300 px-4 py-3 align-top text-gray-700 dark:border-gray-600 dark:text-gray-300">
                        System and resources in place for creating awareness among stakeholders
                      </td>
                      <td className="border border-gray-300 px-4 py-3 text-center align-middle text-gray-800 dark:border-gray-600 dark:text-gray-200">
                        1
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-gray-300 px-4 py-3 align-top text-gray-700 dark:border-gray-600 dark:text-gray-300">
                        Number of education and awareness programs conducted
                      </td>
                      <td className="border border-gray-300 px-4 py-3 text-center align-middle text-gray-800 dark:border-gray-600 dark:text-gray-200">
                        1
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div>
                <div className="font-bold text-gray-900 dark:text-gray-100">Exemplary Performance:</div>
                <p className="mt-1.5">This credit is not eligible for exemplary performance under Innovation Credit.</p>
              </div>
            </div>
          )}
          </div>

          <div className={cn(urnDetailsTheme.processSectionCard, "space-y-6 p-6")}>
            <div className={cn(urnDetailsTheme.contentCard, "space-y-3 bg-surface-muted/50")}>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Provide the details of the education and awareness programs conducted / measures implemented for educating stakeholders.
              </p>
              <UrnTextarea readOnly value={stakeholderDetails} className="min-h-[100px] bg-white dark:bg-gray-950/50" />
            </div>

            <div className="space-y-3">
              <h4 className={urnDetailsTheme.blockTitle}>Upload: Supporting Documents</h4>
              <ReadOnlyUrnDocumentsTable rows={seaDocs} emptyLabel="No supporting documents uploaded yet." />
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className={urnDetailsTheme.accordionShell}>
            <SectionHeader
              title="Quality Management System"
              expanded={isExpanded("ps-qm")}
              onToggle={() => toggleSection("ps-qm")}
              icon={Cloud}
            />
            {isExpanded("ps-qm") && (
              <div className={urnDetailsTheme.accordionBody}>
                <div>
                  <div className="font-bold text-gray-900 dark:text-gray-100">Intent:</div>
                  <p className="mt-1.5">
                    Reduce rejection rate of products after dispatch by implementing effective quality management system.
                  </p>
                </div>
                <div>
                  <div className="font-bold text-gray-900 dark:text-gray-100">Award of Points:</div>
                  <p className="mt-1.5">
                    Establish a Quality Management System (QMS) for monitoring the quality of the product after dispatch till
                    installation. Develop corrective and preventive actions plan to reduce rejection rate after dispatch.
                  </p>
                </div>

                <div className="overflow-x-auto border border-gray-300 dark:border-gray-600">
                  <table className="w-full min-w-[520px] border-collapse text-sm">
                    <thead>
                      <tr className="bg-gray-100 dark:bg-gray-950/50">
                        <th className="w-[18%] border border-gray-300 px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-gray-700 dark:border-gray-600 dark:text-gray-300">
                          CREDITS
                        </th>
                        <th className="border border-gray-300 px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-gray-700 dark:border-gray-600 dark:text-gray-300">
                          CRITERIA
                        </th>
                        <th className="w-[22%] border border-gray-300 px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-gray-700 dark:border-gray-600 dark:text-gray-300">
                          CREDIT POINTS
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="border border-gray-300 px-4 py-3 align-top text-base font-semibold text-gray-900 dark:border-gray-600 dark:text-gray-100">
                          7
                        </td>
                        <td className="border border-gray-300 px-4 py-3 align-top text-gray-800 dark:border-gray-600 dark:text-gray-200">
                          Product Stewardship
                        </td>
                        <td className="border border-gray-300 px-4 py-3 align-top dark:border-gray-600" />
                      </tr>
                      <tr>
                        <td
                          rowSpan={2}
                          className="border border-gray-300 px-4 py-3 align-top text-base font-semibold text-gray-900 dark:border-gray-600 dark:text-gray-100"
                        >
                          Credit 7.2
                        </td>
                        <td className="border border-gray-300 px-4 py-3 align-top text-gray-800 dark:border-gray-600 dark:text-gray-200">
                          Quality Management System
                        </td>
                        <td className="border border-gray-300 px-4 py-3 align-top dark:border-gray-600" />
                      </tr>
                      <tr>
                        <td className="border border-gray-300 px-4 py-3 align-top text-gray-700 dark:border-gray-600 dark:text-gray-300">
                          Minimize product rejection rate after dispatch
                        </td>
                        <td className="border border-gray-300 px-4 py-3 align-top text-gray-800 dark:border-gray-600 dark:text-gray-200">
                          1
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div>
                  <div className="font-bold text-gray-900 dark:text-gray-100">Exemplary Performance:</div>
                  <p className="mt-1.5">This credit is not eligible for exemplary performance under Innovation Credit.</p>
                </div>
              </div>
            )}
          </div>

          <div className={cn(urnDetailsTheme.processSectionCard, "space-y-6 p-6")}>
            <div className={cn(urnDetailsTheme.contentCard, "space-y-3 bg-surface-muted/50")}>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Provide the details of the measures implemented to ensure quality of the product during dispatch and storage
                until the final use and reduction in rejection rate.
              </p>
              <UrnTextarea readOnly value={qualityDetails} className="min-h-[100px] bg-white dark:bg-gray-950/50" />
            </div>

            <div className="space-y-3">
              <h4 className={urnDetailsTheme.blockTitle}>Upload: Supporting Documents</h4>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Provide any additional documentation that supports the implemented measures.
              </p>
              <ReadOnlyUrnDocumentsTable rows={qmDocs} emptyLabel="No supporting documents uploaded yet." />
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className={urnDetailsTheme.accordionShell}>
            <SectionHeader
              title="Extended Producer Responsibility"
              expanded={isExpanded("ps-epr")}
              onToggle={() => toggleSection("ps-epr")}
              icon={Cloud}
            />
            {isExpanded("ps-epr") && (
              <div className={urnDetailsTheme.accordionBody}>
                <div>
                  <div className="font-bold text-gray-900 dark:text-gray-100">Intent:</div>
                  <p className="mt-1.5">
                    Encourage manufacturers to institute a mechanism for product take-back for recycling or safe disposal at
                    the end of useful life.
                  </p>
                </div>
                <div>
                  <div className="font-bold text-gray-900 dark:text-gray-100">Award of Points:</div>
                  <p className="mt-1.5">
                    Establish a mechanism for products and packaging materials take-back at the end of life to promote circular
                    economy by reusing or recycling. Inventory on extended producer responsibility shall be maintained by the plant
                    team to monitor the quantity of used products sent for recycling / safe disposal.
                  </p>
                  <p className="mt-3">
                    Manufacturer shall employ an environmentally friendly method to dispose of products that cannot be reused or
                    recycled. The disposal method must comply with applicable acts &amp; rules of the country.
                  </p>
                </div>

                <div className="overflow-x-auto border border-gray-300 dark:border-gray-600">
                  <table className="w-full min-w-[520px] border-collapse text-sm">
                    <thead>
                      <tr className="bg-gray-100 dark:bg-gray-950/50">
                        <th className="w-[18%] border border-gray-300 px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-gray-700 dark:border-gray-600 dark:text-gray-300">
                          CREDITS
                        </th>
                        <th className="border border-gray-300 px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-gray-700 dark:border-gray-600 dark:text-gray-300">
                          CRITERIA
                        </th>
                        <th className="w-[22%] border border-gray-300 px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-gray-700 dark:border-gray-600 dark:text-gray-300">
                          CREDIT POINTS
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="border border-gray-300 px-4 py-3 align-top text-base font-semibold text-gray-900 dark:border-gray-600 dark:text-gray-100">
                          7
                        </td>
                        <td className="border border-gray-300 px-4 py-3 align-top text-gray-800 dark:border-gray-600 dark:text-gray-200">
                          Product Stewardship
                        </td>
                        <td className="border border-gray-300 px-4 py-3 align-top dark:border-gray-600" />
                      </tr>
                      <tr>
                        <td className="border border-gray-300 px-4 py-3 align-top dark:border-gray-600" />
                        <td className="border border-gray-300 px-4 py-3 align-top text-gray-800 dark:border-gray-600 dark:text-gray-200">
                          Extended Producer Responsibility
                        </td>
                        <td className="border border-gray-300 px-4 py-3 align-top dark:border-gray-600" />
                      </tr>
                      <tr>
                        <td
                          rowSpan={2}
                          className="border border-gray-300 px-4 py-3 align-top text-base font-semibold text-gray-900 dark:border-gray-600 dark:text-gray-100"
                        >
                          Credit 7.3
                        </td>
                        <td className="border border-gray-300 px-4 py-3 align-top text-gray-700 dark:border-gray-600 dark:text-gray-300">
                          Institute a system for product take-back at the end of useful life for recycling or safe disposal by
                          encouraging the suppliers to give undertaking for facilitating product recycling
                        </td>
                        <td className="border border-gray-300 px-4 py-3 align-top text-gray-800 dark:border-gray-600 dark:text-gray-200">
                          1
                        </td>
                      </tr>
                      <tr>
                        <td className="border border-gray-300 px-4 py-3 align-top text-gray-700 dark:border-gray-600 dark:text-gray-300">
                          Institute a system for packaging materials take-back for reuse / recycle or use green packaging or
                          recycled packaging materials
                        </td>
                        <td className="border border-gray-300 px-4 py-3 align-top text-gray-800 dark:border-gray-600 dark:text-gray-200">
                          1
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <p className="text-gray-700 dark:text-gray-300">
                  Green Packaging is made of recycled content (post consumer / pre-consumer waste) or rapidly renewable materials
                  (harvesting cycle is less than 10 years) or Sourced, manufactured and transported in a resource efficient way (using
                  production technologies and best practices) and with minimal environmental impacts.
                </p>

                <div>
                  <div className="font-bold text-gray-900 dark:text-gray-100">Exemplary Performance:</div>
                  <p className="mt-1.5">This credit is not eligible for exemplary performance under Innovation Credit.</p>
                </div>
              </div>
            )}
          </div>

          <div className={cn(urnDetailsTheme.processSectionCard, "space-y-6 p-6")}>
            <div className={cn(urnDetailsTheme.contentCard, "space-y-3 bg-surface-muted/50")}>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Provide the details of the measures taken by the company towards product take-back for recycling or safe disposal.
              </p>
              <UrnTextarea readOnly value={eprTakeBackDetails} className="min-h-[100px] bg-white dark:bg-gray-950/50" />
            </div>

            <div className={cn(urnDetailsTheme.contentCard, "space-y-3 bg-surface-muted/50")}>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Provide the details of packaging used complying with requirements of green packaging.
              </p>
              <UrnTextarea readOnly value={eprPackagingDetails} className="min-h-[100px] bg-white dark:bg-gray-950/50" />
            </div>

            <div className="space-y-3">
              <h4 className={urnDetailsTheme.blockTitle}>Upload: Supporting Documents</h4>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Provide any additional documentation that supports the implemented measures.
              </p>
              <ReadOnlyUrnDocumentsTable rows={eprDocs} emptyLabel="No supporting documents uploaded yet." />
            </div>
          </div>
        </div>
      </motion.div>
    );
  };

  const renderInnovation = () => {
    const inv = processBundles.processInnovation;
    const docs = mapDocsToRowsBySubsections(
      processBundles.processInnovationDocs,
      "process_innovation",
      ["innovation_implementation_documents", "innovation_supporting_documents", "supporting_documents"],
      documentStreamContext,
    );
    const invRecord = (inv ?? {}) as Record<string, unknown>;
    const innovationDetailsCandidates = [
      inv?.innovationImplementationDetails,
      typeof invRecord.details === "string" ? invRecord.details : "",
      typeof invRecord.innovationDetails === "string" ? invRecord.innovationDetails : "",
      typeof invRecord.measuresImplemented === "string" ? invRecord.measuresImplemented : "",
    ];
    const innovationDetails =
      innovationDetailsCandidates.find((value) => typeof value === "string" && value.trim()) ?? "";

    return (
      <motion.div {...fadeIn(0.05)} className="space-y-6">
        {renderTabReviewActions("innovation")}
        {renderAdminReview("innovation", `innovation-${inv?._id ?? "none"}`)}
        <div className="space-y-4">
          <SectionHeader title="Product Innovation - Introduction" expanded={isExpanded("inn-intro")} onToggle={() => toggleSection("inn-intro")} />
          <div className={urnDetailsTheme.processSectionCard}>
            {isExpanded("inn-intro") ? (
              <div className="space-y-6 p-6">
              <div className="space-y-3 text-sm text-gray-700 dark:text-gray-300">
                <div className="space-y-1.5">
                  <h5 className={urnDetailsTheme.blockTitle}>Intent:</h5>
                  <p>
                    Recognize initiatives that are not addressed in this certification system but have a profound impact
                    in protecting the environment.
                  </p>
                </div>
                <div className="space-y-1.5">
                  <h5 className={urnDetailsTheme.blockTitle}>Award of Points:</h5>
                  <p>
                    As part of the credit, the product manufacturer can apply for maximum five innovative measures. If the
                    implemented measures meet any one of the following criteria that can be considered as an innovative measure,
                  </p>
                  <ul className="list-disc space-y-1 pl-5 text-gray-600 dark:text-gray-400">
                    <li>Achieve significant and measurable environmental performance using a strategy not addressed in the GreenPro standard</li>
                    <li>Any measure exceeding the threshold of the credits that are applicable for exemplary performance</li>
                    <li>Receipt of Ecolabels, Awards & Accolades related to environment and sustainability</li>
                  </ul>
                </div>
              </div>

              <div className={urnDetailsTheme.tableWrap}>
                <table className="w-full">
                  <thead>
                    <tr className="bg-gray-50 dark:bg-gray-950/50">
                      <th className="w-24 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Credits</th>
                      <th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Criteria</th>
                      <th className="w-24 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Credit Points</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-t border-gray-100 dark:border-gray-800">
                      <td className="p-3 text-sm text-gray-700 dark:text-gray-300">8</td>
                      <td className="p-3 text-sm text-gray-800 dark:text-gray-200">Innovation</td>
                      <td className="p-3 text-sm text-gray-700 dark:text-gray-300"> </td>
                    </tr>
                    <tr className="border-t border-gray-100 dark:border-gray-800">
                      <td className="p-3 text-sm text-gray-700 dark:text-gray-300">Credit 1.1</td>
                      <td className="p-3 text-sm text-gray-700 dark:text-gray-300">
                        Achieve significant and measurable environmental performance using a strategy not addressed in
                        the GreenPro standard - Any measure exceeding the threshold of the credits that are applicable
                        for exemplary performance
                      </td>
                      <td className="p-3 text-sm text-gray-700 dark:text-gray-300">4</td>
                    </tr>
                    <tr className="border-t border-gray-100 dark:border-gray-800">
                      <td className="p-3 text-sm text-gray-700 dark:text-gray-300">Credit 8.2</td>
                      <td className="p-3 text-sm text-gray-700 dark:text-gray-300">
                        Other credentials or other international ecolabels, awards and accolades
                      </td>
                      <td className="p-3 text-sm text-gray-700 dark:text-gray-300">1</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              </div>
            ) : null}

            <div
              className={cn(
                "space-y-6 p-6",
                isExpanded("inn-intro") && "border-t border-border-subtle",
              )}
            >
              <div className={cn(urnDetailsTheme.contentCard, "space-y-3 bg-surface-muted/50")}>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Provide the details of innovative measures implemented at any stage of the life cycle which are meeting the criteria.
                </p>
                <UrnTextarea readOnly value={innovationDetails} placeholder="No innovation details submitted." className="min-h-[100px] bg-white dark:bg-gray-950/50" />
              </div>

              <div className="space-y-3">
                <h4 className={urnDetailsTheme.blockTitle}>Upload: Supporting Documents</h4>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Provide any additional documentation such as calculations, images, etc., that supports the implemented measures.
                </p>
                <ReadOnlyUrnDocumentsTable rows={docs} emptyLabel="No innovation supporting document uploaded yet." />
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    );
  };

  const renderSiteVisits = () => (
    <motion.div {...fadeIn(0.05)} className={cn(urnDetailsTheme.panel, "p-4")}>
      <UrnSiteVisitsPanel urnNo={urnForApi ?? ""} readOnly={readOnly} />
    </motion.div>
  );

  const tabContent: Record<string, () => React.ReactElement> = {
    "quick-view": renderQuickView,
    payment: renderPayment,
    "site-visits": renderSiteVisits,
    "product-design": renderProductDesign,
    "product-performance": renderProductPerformance,
    "raw-materials": renderRawMaterials,
    "manufacturing-process": renderManufacturingProcess,
    "waste-management": renderWasteManagement,
    "life-cycle-approach": renderLifeCycleApproach,
    "product-stewardship": renderProductStewardship,
    innovation: renderInnovation,
  };

  return (
    <DocumentStreamProvider value={documentStreamContext}>
    <div className={urnDetailsTheme.pageShell}>
      <UrnDetailsPageHeader
        title="Process Review"
        urn={displayUrn}
        subtitle={
          quickViewData.vendorName && quickViewData.vendorName !== "-"
            ? quickViewData.vendorName
            : undefined
        }
        listBreadcrumbLabel={
          listHref.includes("/certified") ? "Certified Products" : "Un-certified Products"
        }
        listBreadcrumbHref={listHref}
        statusLabel={mappedWorkflowStatusLabel ?? (readOnly ? "Certified" : "In review")}
        statusTone={readOnly ? "success" : "pending"}
        stats={urnDetailsStats}
        onBack={() => router.push(listHref)}
        actions={
          <>
            {canAddProductToUrn ? (
              <Button
                size="sm"
                className="gap-2"
                type="button"
                disabled={addProductOpening || !urnForApi}
                onClick={() => void handleOpenAddProductDrawer()}
              >
                {addProductOpening ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                Add Product
              </Button>
            ) : null}
            {canShowCertifiedUrnMergeAction ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  router.push(
                    `/dashboard/products/certified/urn/${encodeURIComponent(displayUrn)}/merge`
                  )
                }
              >
                Merge into another URN
              </Button>
            ) : null}
          </>
        }
      />

      <UrnDetailsSectionChips
        tabs={sidebarTabs}
        activeTab={activeTab}
        onSelect={setActiveTab}
      />

      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden lg:grid lg:min-h-0 lg:grid-cols-[232px_minmax(0,1fr)]">
        <UrnDetailsSidebar
          tabs={sidebarTabs}
          activeTab={activeTab}
          onSelect={setActiveTab}
        />

        <section className={urnDetailsTheme.contentSection}>
          <UrnDetailsTabHeader
            label={activeTabMeta.label}
            icon={activeTabMeta.icon}
            reviewVisual={activeTabReviewVisual}
          />

          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="min-w-0"
              >
                {tabContent[activeTab]?.() ?? (
                  <p className="text-sm text-muted-foreground">No content for this tab.</p>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </section>
      </div>

      <ConfirmActionModal
        open={!!urnConfirm}
        title={urnConfirm?.title ?? ""}
        description={urnConfirm?.description ?? ""}
        confirmLabel={urnConfirm?.confirmLabel ?? "Confirm"}
        confirmVariant={urnConfirm?.confirmVariant ?? "primary"}
        closeOnBackdropClick={!urnPatchLoading}
        isLoading={urnPatchLoading}
        loadingConfirmLabel="Please wait..."
        onCancel={() => {
          if (urnPatchLoading) return;
          closeUrnConfirm(false);
        }}
        onConfirm={() => closeUrnConfirm(true)}
      />

      <PaymentRejectRemarksModal
        open={paymentRejectRemarksOpen}
        draft={paymentRejectRemarksDraft}
        error={paymentRejectRemarksError}
        isLoading={urnPatchLoading}
        onDraftChange={(value) => {
          setPaymentRejectRemarksDraft(value);
          if (paymentRejectRemarksError) setPaymentRejectRemarksError(null);
        }}
        onCancel={() => closePaymentRejectRemarks(null)}
        onConfirm={() => {
          const remarks = paymentRejectRemarksDraft.trim();
          if (!remarks) {
            setPaymentRejectRemarksError("Rejection remarks are required");
            return;
          }
          closePaymentRejectRemarks(remarks);
        }}
      />

      <UploadAssessmentReportModal
        open={assessmentReportModalOpen}
        isLoading={assessmentReportUploading}
        onCancel={() => {
          if (assessmentReportUploading) return;
          setAssessmentReportModalOpen(false);
        }}
        onSubmit={(file) => void handleAssessmentReportModalSubmit(file)}
      />

      <AddProductToUrnDrawer
        open={addProductDrawerOpen}
        urnNo={urnForApi ?? displayUrn}
        context={addProductContext}
        existingProductNames={existingUrnProductNames}
        submitting={addProductSubmitting}
        onClose={() => {
          if (addProductSubmitting) return;
          setAddProductDrawerOpen(false);
          setAddProductContext(null);
        }}
        onSubmit={handleAddProductSubmit}
      />
    </div>
    </DocumentStreamProvider>
  );
}
