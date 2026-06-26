import { describe, expect, it } from "vitest";

import { shouldEnrichRenewDetails } from "@/lib/renew/shouldEnrichRenewDetails";

describe("shouldEnrichRenewDetails", () => {
  it("requires enrichment when only stub section objects are present", () => {
    const needsEnrich = shouldEnrichRenewDetails({
      items: [
        {
          product_performance: { testReports: [{ productName: "A", testReportFileName: "a.pdf" }] },
          process_manufacturing: {},
          process_waste_management: {},
          process_innovation: {},
        },
      ],
    });
    expect(needsEnrich).toBe(true);
  });

  it("skips enrichment when joined units and innovation docs are present", () => {
    const needsEnrich = shouldEnrichRenewDetails({
      items: [
        {
          product_performance: { testReports: [{ productName: "A", testReportFileName: "a.pdf" }] },
          product_performance_documents: [{ productDocumentId: 1 }],
          process_manufacturing: { beyondTheFenceInitiatives: "done" },
          process_mp_manufacturing_units: [{ unitName: "Plant A" }],
          process_manufacturing_documents: [{ productDocumentId: 2 }],
          process_waste_management: { wmImplementationDetails: "done" },
          process_wm_manufacturing_units: [{ unitName: "WM A" }],
          process_waste_management_documents: [{ productDocumentId: 3 }],
          process_innovation: { innovationImplementationDetails: "done" },
          process_innovation_documents: [{ productDocumentId: 4 }],
        },
      ],
    });
    expect(needsEnrich).toBe(false);
  });
});
