import { describe, expect, it } from "vitest";
import {
  adminUrnAssessmentReportPath,
  canUploadUrnAssessmentReport,
  findUrnAssessmentReportDocument,
  isUrnAssessmentReportFileAllowed,
  URN_ASSESSMENT_REPORT_DOCUMENT_FORM,
  URN_ASSESSMENT_REPORT_DOCUMENT_SUBSECTION,
  URN_STATUS_ASSESSMENT_REPORT_UPLOAD_MIN,
} from "./urnAssessmentReport";

describe("adminUrnAssessmentReportPath", () => {
  it("resolves URN when env template uses {urn} placeholder", () => {
    expect(
      adminUrnAssessmentReportPath(
        "URN-2026/TEST",
        "/api/admin/products/urn/{urn}/assessment-report"
      )
    ).toBe("/api/admin/products/urn/URN-2026%2FTEST/assessment-report");
  });
});

describe("canUploadUrnAssessmentReport", () => {
  it("requires certified urn status (11+)", () => {
    expect(canUploadUrnAssessmentReport(10)).toBe(false);
    expect(canUploadUrnAssessmentReport(URN_STATUS_ASSESSMENT_REPORT_UPLOAD_MIN)).toBe(true);
    expect(canUploadUrnAssessmentReport(12)).toBe(true);
    expect(canUploadUrnAssessmentReport(null)).toBe(false);
  });
});

describe("isUrnAssessmentReportFileAllowed", () => {
  it("allows common document types", () => {
    expect(isUrnAssessmentReportFileAllowed(new File(["x"], "report.pdf", { type: "application/pdf" }))).toBe(true);
    expect(
      isUrnAssessmentReportFileAllowed(new File(["x"], "notes.docx", {
        type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      }))
    ).toBe(true);
    expect(isUrnAssessmentReportFileAllowed(new File(["x"], "sheet.xlsx", { type: "application/vnd.ms-excel" }))).toBe(
      true
    );
  });

  it("rejects zip archives", () => {
    expect(isUrnAssessmentReportFileAllowed(new File(["x"], "bundle.zip", { type: "application/zip" }))).toBe(false);
  });

  it("rejects empty or folder-like names", () => {
    expect(isUrnAssessmentReportFileAllowed(new File([], "", { type: "" }))).toBe(false);
    expect(isUrnAssessmentReportFileAllowed(new File([], "folder/", { type: "" }))).toBe(false);
  });
});

describe("findUrnAssessmentReportDocument", () => {
  it("finds the latest matching document in all_urn_product_documents", () => {
    const found = findUrnAssessmentReportDocument([
      {
        all_urn_product_documents: [
          {
            documentForm: URN_ASSESSMENT_REPORT_DOCUMENT_FORM,
            documentFormSubsection: URN_ASSESSMENT_REPORT_DOCUMENT_SUBSECTION,
            documentLink: "uploads/old.pdf",
            documentOriginalName: "old.pdf",
            createdDate: "2026-01-01T00:00:00.000Z",
          },
          {
            documentForm: URN_ASSESSMENT_REPORT_DOCUMENT_FORM,
            documentFormSubsection: URN_ASSESSMENT_REPORT_DOCUMENT_SUBSECTION,
            documentLink: "uploads/new.pdf",
            documentOriginalName: "new.pdf",
            createdDate: "2026-02-01T00:00:00.000Z",
          },
        ],
      },
    ]);
    expect(found?.documentOriginalName).toBe("new.pdf");
    expect(found?.documentLink).toBe("uploads/new.pdf");
  });

  it("reads direct urn_assessment_report object", () => {
    const found = findUrnAssessmentReportDocument([
      {
        urn_assessment_report: {
          documentForm: URN_ASSESSMENT_REPORT_DOCUMENT_FORM,
          documentFormSubsection: URN_ASSESSMENT_REPORT_DOCUMENT_SUBSECTION,
          documentLink: "uploads/report.pdf",
          documentOriginalName: "report.pdf",
        },
      },
    ]);
    expect(found?.documentOriginalName).toBe("report.pdf");
  });
});
