import { describe, expect, it } from "vitest";
import {
  buildPaymentFileInputs,
  collectUrnCertificationDocuments,
  filterCertificationDocumentsForAdminQuickView,
  sortCertificationDocumentsForQuickView,
  sectionLabelFromDocumentForm,
  shouldShowProcessDocumentsInAdminQuickView,
} from "./urnCertificationDocuments";

describe("urnCertificationDocuments", () => {
  it("maps document form to section labels", () => {
    expect(sectionLabelFromDocumentForm("product_design")).toBe("Product Design");
    expect(sectionLabelFromDocumentForm("raw_materials_hazardous_products")).toBe(
      "Raw Materials — Hazardous Products"
    );
  });

  it("collects and dedupes documents from all *_documents keys", () => {
    const items = [
      {
        product_design_documents: [
          {
            _id: "a1",
            documentLink: "/uploads/design.pdf",
            documentOriginalName: "design.pdf",
            documentName: "stored-design.pdf",
            documentForm: "product_design",
            documentFormSubsection: "supporting_docs",
          },
        ],
        process_manufacturing_documents: [
          {
            _id: "a1",
            documentLink: "/uploads/design.pdf",
            documentOriginalName: "design.pdf",
            documentName: "stored-design.pdf",
            documentForm: "product_design",
            documentFormSubsection: "supporting_docs",
          },
        ],
      },
    ];
    const paymentFiles = buildPaymentFileInputs([
      {
        feeType: "Registration",
        proposalFile: "/uploads/proposal.pdf",
      },
    ]);
    const docs = collectUrnCertificationDocuments(items, paymentFiles);
    expect(docs).toHaveLength(2);
    expect(docs.map((d) => d.sectionLabel).sort()).toEqual(["Payment — Registration", "Product Design"]);
  });

  it("uses separate payment stream subsection for certification fee documents", () => {
    const paymentFiles = buildPaymentFileInputs([
      {
        paymentType: "registration",
        tdsFile: "/uploads/reg-tds.pdf",
      },
      {
        paymentType: "certification",
        tdsFile: "/uploads/cert-tds.pdf",
      },
    ]);
    const docs = collectUrnCertificationDocuments([], paymentFiles, undefined, {
      urnNo: "URN-1",
      processType: "initial",
    });
    const reg = docs.find((d) => d.sectionLabel === "Payment — Registration");
    const cert = docs.find((d) => d.sectionLabel === "Payment — Certification");
    expect(reg?.streamQuery?.subsectionKey).toBe("registration");
    expect(cert?.streamQuery?.subsectionKey).toBe("certification");
    expect(reg?.streamQuery?.slotKey).toBe("tdsFile");
    expect(cert?.streamQuery?.slotKey).toBe("tdsFile");
  });

  it("keeps multiple product design eco-vision rows but shares subsection stream", () => {
    const docs = collectUrnCertificationDocuments(
      [
        {
          all_urn_product_documents: [
            {
              productDocumentId: 100,
              documentLink: "uploads/urns/URN-1/bulk.xlsx",
              documentOriginalName: "bulk-product-upload-test-cases.xlsx",
              documentForm: "product_design",
              documentFormSubsection: "eco_vision_upload",
            },
            {
              productDocumentId: 200,
              documentLink: "uploads/urns/URN-1/products_export.xlsx",
              documentOriginalName: "products_export (1).xlsx",
              documentForm: "product_design",
              documentFormSubsection: "eco_vision_upload",
            },
          ],
        },
      ],
      [],
      undefined,
      { urnNo: "URN-1", processType: "initial" },
    );
    expect(docs).toHaveLength(2);
    expect(docs[0]?.streamQuery?.slotKey).toBe("eco_vision_upload");
    expect(docs[1]?.streamQuery?.slotKey).toBe("eco_vision_upload");
  });

  it("dedupes innovation docs to one row per tag slot and uses subsection+tag stream", () => {
    const docs = collectUrnCertificationDocuments(
      [
        {
          all_urn_product_documents: [
            {
              productDocumentId: 100,
              documentLink: "uploads/urns/URN-1/products_export.xlsx",
              documentOriginalName: "products_export (2).xlsx",
              documentForm: "process_innovation",
              documentFormSubsection: "innovation_implementation_documents",
              documentTag: "tech",
            },
            {
              productDocumentId: 200,
              documentLink: "uploads/urns/URN-1/sample_excel.xlsx",
              documentOriginalName: "sample_excel_upload_eoi (5).xlsx",
              documentForm: "process_innovation",
              documentFormSubsection: "innovation_implementation_documents",
              documentTag: "tech",
            },
          ],
        },
      ],
      [],
      undefined,
      { urnNo: "URN-1", processType: "initial" },
    );
    expect(docs).toHaveLength(1);
    expect(docs[0]?.originalName).toBe("sample_excel_upload_eoi (5).xlsx");
    expect(docs[0]?.streamQuery?.slotKey).toBe("innovation_implementation_documents__tech");
  });

  it("collects life cycle approach documents from all_urn_product_documents master list", () => {
    const docs = collectUrnCertificationDocuments([
      {
        all_urn_product_documents: [
          {
            productDocumentId: 99,
            documentLink: "uploads/urns/URN-1/lca.pdf",
            documentOriginalName: "lca.pdf",
            documentForm: "process_life_cycle_approach",
            documentFormSubsection: "life_cycle_assesment_reports",
          },
        ],
        process_life_cycle_approach_documents: [],
      },
    ]);
    expect(docs).toHaveLength(1);
    expect(docs[0]?.sectionLabel).toBe("Life Cycle Approach");
    expect(docs[0]?.subsectionLabel).toMatch(/Assesment|Assessment/i);
  });

  it("uses wm_supporting_documents stream slot when waste subsection is omitted", () => {
    const docs = collectUrnCertificationDocuments(
      [
        {
          process_waste_management_documents: [
            {
              productDocumentId: 42,
              documentLink: "uploads/urns/URN-1/wm.pdf",
              documentOriginalName: "wm.pdf",
              documentForm: "process_waste_management",
            },
          ],
        },
      ],
      [],
      undefined,
      { urnNo: "URN-1", processType: "initial" },
    );
    expect(docs[0]?.streamQuery?.slotKey).toBe("wm_supporting_documents");
    expect(docs[0]?.streamQuery?.sectionKey).toBe("process_waste_management");
  });

  it("hides process documents in quick view until vendor submit-for-review (urn status 4+)", () => {
    const items = [
      {
        product_design_documents: [
          {
            documentLink: "/uploads/design.pdf",
            documentForm: "product_design",
            documentFormSubsection: "supporting_docs",
          },
        ],
      },
    ];
    const paymentFiles = buildPaymentFileInputs([
      { feeType: "Registration", proposalFile: "/uploads/proposal.pdf" },
    ]);
    const all = collectUrnCertificationDocuments(items, paymentFiles);

    expect(filterCertificationDocumentsForAdminQuickView(all, 3)).toEqual([
      expect.objectContaining({ sectionLabel: "Payment — Registration" }),
    ]);
    expect(filterCertificationDocumentsForAdminQuickView(all, 4)).toHaveLength(2);
    expect(shouldShowProcessDocumentsInAdminQuickView(3)).toBe(false);
    expect(shouldShowProcessDocumentsInAdminQuickView(4)).toBe(true);
    expect(shouldShowProcessDocumentsInAdminQuickView(15)).toBe(true);
    expect(shouldShowProcessDocumentsInAdminQuickView(14)).toBe(false);
  });

  it("sorts quick view documents tab-wise with latest upload first within a tab", () => {
    const sorted = sortCertificationDocumentsForQuickView([
      {
        id: "b",
        sectionLabel: "Product Design",
        subsectionLabel: "Supporting Docs",
        eoiNo: "—",
        previewUrl: "",
        originalName: "old.pdf",
        storedName: "old.pdf",
        sourcePath: "/old.pdf",
        documentForm: "product_design",
        productDocumentId: 10,
      },
      {
        id: "a",
        sectionLabel: "Payment — Certification",
        subsectionLabel: "TDS file",
        eoiNo: "—",
        previewUrl: "",
        originalName: "cert-tds.pdf",
        storedName: "cert-tds.pdf",
        sourcePath: "/cert-tds.pdf",
        documentForm: "payment",
        productDocumentId: 99,
      },
      {
        id: "c",
        sectionLabel: "Product Design",
        subsectionLabel: "Supporting Docs",
        eoiNo: "—",
        previewUrl: "",
        originalName: "new.pdf",
        storedName: "new.pdf",
        sourcePath: "/new.pdf",
        documentForm: "product_design",
        productDocumentId: 50,
      },
    ]);
    expect(sorted.map((d) => d.originalName)).toEqual(["cert-tds.pdf", "new.pdf", "old.pdf"]);
  });
});
