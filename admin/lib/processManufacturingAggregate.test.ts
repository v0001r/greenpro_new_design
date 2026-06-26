import { describe, expect, it } from "vitest";
import {
  dedupeManufacturingDocuments,
  dedupeManufacturingUnits,
  isManufacturingProcessDocument,
  isRenewableEnergyUtilizationYes,
  manufacturingUnitDedupeKey,
  pickLatestProcessManufacturing,
} from "./processManufacturingAggregate";

describe("processManufacturingAggregate", () => {
  it("dedupes waste-management units repeated with different Mongo _id per product row", () => {
    const base = {
      unitName: "Plant A",
      hazardousWasteYear1: "2021",
      hazardousWasteYear2: "2022",
      hazardousWasteYear3: "2023",
      hazardousWasteProductionYear3: 10,
    };
    const deduped = dedupeManufacturingUnits([
      { _id: "a1", ...base },
      { _id: "a2", ...base },
      { _id: "a3", ...base },
    ] as never[]);
    expect(deduped).toHaveLength(1);
    expect((deduped[0] as { _id?: string })._id).toBe("a1");
  });

  it("uses stable unit key without array index", () => {
    const unit = { unitName: "Plant A", ecdYear1: "2023", ecdYear2: "2024", ecdYear3: "2025" };
    const key = manufacturingUnitDedupeKey(unit);
    expect(key).toBe(manufacturingUnitDedupeKey(unit));
    expect(key).toMatch(/^name:/);
    expect(key).not.toMatch(/-\d+$/);
  });

  it("merges duplicate unit1 when one row has hazardous waste year fields and one does not", () => {
    const deduped = dedupeManufacturingUnits([
      {
        processMpManufacturingUnitId: 1,
        unitName: "unit1",
        ecdProductionYear3: 10,
        hazardousWasteYear1: "2020",
        hazardousWasteYear2: "2021",
        hazardousWasteYear3: "2022",
      } as never,
      {
        processMpManufacturingUnitId: 2,
        unitName: "unit1",
        ecdProductionYear3: 99,
        updatedDate: "2025-06-01",
      } as never,
    ]);
    expect(deduped).toHaveLength(1);
    expect((deduped[0] as { ecdProductionYear3?: number }).ecdProductionYear3).toBe(99);
  });

  it("dedupes duplicate units from repeated product_details_list rows", () => {
    const unit = { processMpManufacturingUnitId: 42, unitName: "Plant A" };
    const deduped = dedupeManufacturingUnits([unit, { ...unit }, unit]);
    expect(deduped).toHaveLength(1);
  });

  it("keeps latest unit row when vendor resubmit creates a new processMpManufacturingUnitId", () => {
    const deduped = dedupeManufacturingUnits([
      {
        processMpManufacturingUnitId: 1,
        unitName: "Plant A",
        ecdProductionYear3: 10,
        renewableEnergyUtilization: "2",
        updatedDate: "2024-01-01",
      } as never,
      {
        processMpManufacturingUnitId: 2,
        unitName: "Plant A",
        ecdProductionYear3: 99,
        renewableEnergyUtilization: "1",
        updatedDate: "2025-06-01",
      } as never,
    ]);
    expect(deduped).toHaveLength(1);
    expect((deduped[0] as { ecdProductionYear3?: number }).ecdProductionYear3).toBe(99);
    expect((deduped[0] as { renewableEnergyUtilization?: string }).renewableEnergyUtilization).toBe(
      "1"
    );
  });

  it("keeps two units when plant names differ", () => {
    const deduped = dedupeManufacturingUnits([
      { processMpManufacturingUnitId: 1, unitName: "A" },
      { processMpManufacturingUnitId: 2, unitName: "B" },
    ]);
    expect(deduped).toHaveLength(2);
  });

  it("keeps multiple distinct files in the same manufacturing subsection", () => {
    const docs = dedupeManufacturingDocuments([
      {
        productDocumentId: 1,
        documentForm: "process_manufacturing",
        documentFormSubsection: "energy_conservation_supporting_documents",
        documentLink: "/old.pdf",
        updatedDate: "2024-01-01",
      },
      {
        productDocumentId: 2,
        documentForm: "process_manufacturing",
        documentFormSubsection: "energy_conservation_supporting_documents",
        documentLink: "/new.pdf",
        updatedDate: "2025-06-01",
      },
      {
        productDocumentId: 3,
        documentForm: "process_manufacturing",
        documentFormSubsection: "energy_consumption_documents",
        documentLink: "/b.pdf",
      },
    ]);
    expect(docs).toHaveLength(3);
    expect(docs.map((d) => d.documentLink).sort()).toEqual(["/b.pdf", "/new.pdf", "/old.pdf"]);
  });

  it("dedupes identical manufacturing document rows repeated across product list copies", () => {
    const row = {
      productDocumentId: 1,
      documentForm: "process_manufacturing",
      documentFormSubsection: "energy_conservation_supporting_documents",
      documentLink: "/same.pdf",
    };
    const docs = dedupeManufacturingDocuments([row, row]);
    expect(docs).toHaveLength(1);
  });

  it("picks latest process_manufacturing header", () => {
    const latest = pickLatestProcessManufacturing([
      { processManufacturingId: 1, beyondTheFenceInitiatives: "old", updatedDate: "2024-01-01" },
      { processManufacturingId: 2, beyondTheFenceInitiatives: "new", updatedDate: "2025-06-01" },
    ]);
    expect(latest?.beyondTheFenceInitiatives).toBe("new");
  });

  it("isRenewableEnergyUtilizationYes matches vendor", () => {
    expect(isRenewableEnergyUtilizationYes("yes")).toBe(true);
    expect(isRenewableEnergyUtilizationYes("1")).toBe(true);
    expect(isRenewableEnergyUtilizationYes("no")).toBe(false);
    expect(isRenewableEnergyUtilizationYes("2")).toBe(false);
  });

  it("recognizes both manufacturing document subsections", () => {
    expect(
      isManufacturingProcessDocument({
        documentForm: "process_manufacturing",
        documentFormSubsection: "energy_consumption_documents",
      })
    ).toBe(true);
  });
});
