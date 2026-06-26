import type { ApplicationRow } from "@/lib/vendorDashboardApplications";

export type StatusWidgetCounts = {
  registration: { pending: number; inReview: number; complete: number };
  documents: { notStarted: number; inReview: number; approved: number };
  productApproval: { pending: number; submitted: number; approved: number; rejected: number };
  siteVisit: { scheduled: number; none: number };
  certification: { certified: number; notCertified: number };
};

function registrationLabel(urnStatus: number, productStatus: number): string {
  if (urnStatus === 0 && productStatus === 0) return "Pending";
  if (urnStatus === 12 && productStatus === 2) return "Complete";
  return "In review";
}

function documentLabel(urnStatus: number, productStatus: number): string {
  if (urnStatus === 0 && productStatus === 0) return "Not started";
  if (urnStatus === 12 && productStatus === 2) return "Approved";
  return "In review";
}

function normalizeProductApproval(value: string): string {
  const v = value.trim();
  if (/^pending$/i.test(v)) return "Pending";
  if (/^submitted$/i.test(v)) return "Submitted";
  if (/^approved$/i.test(v)) return "Approved";
  if (/^rejected$/i.test(v)) return "Rejected";
  return v || "Pending";
}

function normalizeCertification(value: string): string {
  return /^certified$/i.test(value.trim()) ? "Certified" : "Not certified";
}

function hasSiteVisit(value: string | null | undefined): boolean {
  const v = String(value ?? "").trim();
  return v.length > 0 && v !== "—" && !/^n\/?a$/i.test(v);
}

export function computeStatusWidgetCounts(rows: ApplicationRow[]): StatusWidgetCounts {
  const out: StatusWidgetCounts = {
    registration: { pending: 0, inReview: 0, complete: 0 },
    documents: { notStarted: 0, inReview: 0, approved: 0 },
    productApproval: { pending: 0, submitted: 0, approved: 0, rejected: 0 },
    siteVisit: { scheduled: 0, none: 0 },
    certification: { certified: 0, notCertified: 0 },
  };

  for (const row of rows) {
    const reg = registrationLabel(row.urn_status, row.product_status);
    if (reg === "Pending") out.registration.pending += 1;
    else if (reg === "Complete") out.registration.complete += 1;
    else out.registration.inReview += 1;

    const doc = documentLabel(row.urn_status, row.product_status);
    if (doc === "Not started") out.documents.notStarted += 1;
    else if (doc === "Approved") out.documents.approved += 1;
    else out.documents.inReview += 1;

    const prod = normalizeProductApproval(row.product_approval);
    if (prod === "Pending") out.productApproval.pending += 1;
    else if (prod === "Submitted") out.productApproval.submitted += 1;
    else if (prod === "Approved") out.productApproval.approved += 1;
    else if (prod === "Rejected") out.productApproval.rejected += 1;

    if (hasSiteVisit(row.site_visit)) out.siteVisit.scheduled += 1;
    else out.siteVisit.none += 1;

    if (normalizeCertification(row.certification) === "Certified") {
      out.certification.certified += 1;
    } else {
      out.certification.notCertified += 1;
    }
  }

  return out;
}
