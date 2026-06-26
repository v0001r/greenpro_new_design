import {
  hasRenewProductPerformanceInDetails,
  readProcessFieldFromDetails,
  type RenewDetailsShape,
} from "@/lib/renew/renewDetailsExtract";
import {
  getRenewInnovation,
  getRenewManufacturing,
  getRenewWasteManagement,
} from "@/lib/renew/renewProcessSections.service";
import { getRenewProductPerformance } from "@/lib/renew/renewQuickView.service";
import { pickActiveRenewalCycleId } from "@/lib/renew/renewCycleContext";
import {
  listRenewMpManufacturingUnitsByUrn,
  listRenewWmManufacturingUnitsByUrn,
  readMpUnitsFromRenewSection,
  readWmUnitsFromRenewSection,
} from "@/lib/renew/renewManufacturingUnits.service";
import type { AdminRenewUrnDetailsResult } from "@/lib/renew/renewUrnDetails.service";

function toShape(details: AdminRenewUrnDetailsResult): RenewDetailsShape {
  return {
    items: details.items as Array<Record<string, unknown>>,
    rawRoot: details.rawRoot,
  };
}

function mergePrimaryRow(
  details: AdminRenewUrnDetailsResult,
  patch: Record<string, unknown>
): AdminRenewUrnDetailsResult {
  if (details.items.length === 0) {
    const item = patch as (typeof details.items)[number];
    return {
      ...details,
      items: [item],
      productDetailsList: [item],
      rawRoot: { ...details.rawRoot, ...patch },
    };
  }

  const items = details.items.map((item, idx) =>
    idx === 0 ? ({ ...item, ...patch } as (typeof details.items)[number]) : item
  );

  return {
    ...details,
    items,
    productDetailsList: items,
    rawRoot: { ...details.rawRoot, ...patch },
  };
}

function hasManufacturingInDetails(shape: RenewDetailsShape): boolean {
  return (
    readProcessFieldFromDetails(shape, "process_manufacturing", [
      "beyondTheFenceInitiatives",
      "measuresImplemented",
    ]) !== ""
  );
}

function hasWasteInDetails(shape: RenewDetailsShape): boolean {
  return (
    readProcessFieldFromDetails(shape, "process_waste_management", ["wmImplementationDetails"]) !== ""
  );
}

function hasInnovationInDetails(shape: RenewDetailsShape): boolean {
  return (
    readProcessFieldFromDetails(shape, "process_innovation", ["innovationImplementationDetails"]) !==
    ""
  );
}

function sectionDocArrayMissing(shape: RenewDetailsShape, key: string): boolean {
  const row = shape.items[0] as Record<string, unknown> | undefined;
  if (!row) return true;
  const arr = row[key];
  return !Array.isArray(arr) || arr.length === 0;
}

function readString(value: unknown): string {
  return typeof value === "string" && value.trim() ? value.trim() : "";
}

function mpUnitsMissing(shape: RenewDetailsShape): boolean {
  const row = shape.items[0] as Record<string, unknown> | undefined;
  if (!row) return true;
  const mp = row.process_mp_manufacturing_units ?? row.process_renew_mp_manufacturing_units;
  return !Array.isArray(mp) || mp.length === 0;
}

function wmUnitsMissing(shape: RenewDetailsShape): boolean {
  const row = shape.items[0] as Record<string, unknown> | undefined;
  if (!row) return true;
  const wm = row.process_wm_manufacturing_units ?? row.process_renew_wm_manufacturing_units;
  return !Array.isArray(wm) || wm.length === 0;
}

/**
 * When GET /renew/admin/details omits joined process_renew_* rows (backend not fully mirroring
 * GET /products/details), load section GETs in parallel and merge onto data[0] — same binding
 * surface uncertified UrnProcessDetail uses after its single joined details call.
 */
export async function enrichAdminRenewUrnDetails(
  urnNo: string,
  details: AdminRenewUrnDetailsResult
): Promise<AdminRenewUrnDetailsResult> {
  const trimmed = urnNo.trim();
  if (!trimmed) return details;

  const cycleId =
    details.renewContext?.renewalCycleId?.trim() ||
    pickActiveRenewalCycleId({
      renewContext: details.renewContext,
      ...(details.rawRoot as Record<string, unknown>),
    }) ||
    null;
  let current = details;
  const tasks: Promise<void>[] = [];

  const shape = () => toShape(current);

  if (
    !hasRenewProductPerformanceInDetails(shape()) ||
    sectionDocArrayMissing(shape(), "product_performance_documents")
  ) {
    tasks.push(
      getRenewProductPerformance(trimmed, cycleId)
        .then((perf) => {
          const testReports = perf.testReports;
          const productPerformance =
            (perf.product_performance as Record<string, unknown> | undefined) ??
            (Array.isArray(testReports) ? { testReports } : null);
          if (!productPerformance && !Array.isArray(testReports)) return;

          const perfDocs =
            perf.product_performance_documents ?? perf.all_renew_product_documents;
          current = mergePrimaryRow(current, {
            product_performance: productPerformance ?? { testReports },
            product_performance_test_reports: perf.product_performance_test_reports,
            product_performance_documents: perfDocs,
            all_renew_product_documents: perf.all_renew_product_documents ?? perfDocs,
            all_urn_product_documents: perf.all_renew_product_documents ?? perfDocs,
            documents: perf.all_renew_product_documents ?? perfDocs,
          });
        })
        .catch(() => {})
    );
  }

  const needsManufacturing =
    !hasManufacturingInDetails(shape()) ||
    sectionDocArrayMissing(shape(), "process_manufacturing_documents");
  if (needsManufacturing) {
    tasks.push(
      getRenewManufacturing(trimmed, cycleId)
        .then((section) => {
          const text =
            readString(section.beyondTheFenceInitiatives) ||
            readString(section.measuresImplemented) ||
            readString(section.details);
          const mfgDocs = section.process_manufacturing_documents ?? section.all_renew_product_documents;
          const mpUnits = readMpUnitsFromRenewSection(section);
          if (!text && !section.process_manufacturing && !mfgDocs && mpUnits.length === 0) return;

          current = mergePrimaryRow(current, {
            process_manufacturing:
              (section.process_manufacturing as Record<string, unknown> | undefined) ?? {
                beyondTheFenceInitiatives: text,
              },
            process_manufacturing_documents: mfgDocs,
            ...(mpUnits.length > 0 ? { process_mp_manufacturing_units: mpUnits } : {}),
            all_renew_product_documents:
              section.all_renew_product_documents ?? current.rawRoot.all_renew_product_documents ?? mfgDocs,
          });
        })
        .catch(() => {})
    );
  }

  const needsWaste =
    !hasWasteInDetails(shape()) ||
    sectionDocArrayMissing(shape(), "process_waste_management_documents");
  if (needsWaste) {
    tasks.push(
      getRenewWasteManagement(trimmed, cycleId)
        .then((section) => {
          const text =
            readString(section.wmImplementationDetails) || readString(section.details);
          const wmDocs = section.process_waste_management_documents ?? section.all_renew_product_documents;
          const wmUnits = readWmUnitsFromRenewSection(section);
          if (!text && !section.process_waste_management && !wmDocs && wmUnits.length === 0) return;

          current = mergePrimaryRow(current, {
            process_waste_management:
              (section.process_waste_management as Record<string, unknown> | undefined) ?? {
                wmImplementationDetails: text,
              },
            process_waste_management_documents: wmDocs,
            ...(wmUnits.length > 0 ? { process_wm_manufacturing_units: wmUnits } : {}),
            all_renew_product_documents:
              section.all_renew_product_documents ?? current.rawRoot.all_renew_product_documents ?? wmDocs,
          });
        })
        .catch(() => {})
    );
  }

  const needsInnovation =
    !hasInnovationInDetails(shape()) ||
    sectionDocArrayMissing(shape(), "process_innovation_documents");
  if (needsInnovation) {
    tasks.push(
      getRenewInnovation(trimmed, cycleId)
        .then((section) => {
          const text =
            readString(section.innovationImplementationDetails) || readString(section.details);
          const invDocs = section.process_innovation_documents ?? section.all_renew_product_documents;
          if (!text && !section.process_innovation && !invDocs) return;

          current = mergePrimaryRow(current, {
            process_innovation:
              (section.process_innovation as Record<string, unknown> | undefined) ?? {
                innovationImplementationDetails: text,
              },
            process_innovation_documents: invDocs,
            all_renew_product_documents:
              section.all_renew_product_documents ?? current.rawRoot.all_renew_product_documents ?? invDocs,
          });
        })
        .catch(() => {})
    );
  }

  await Promise.all(tasks);

  const finalShape = toShape(current);
  if (mpUnitsMissing(finalShape)) {
    try {
      const mpUnits = await listRenewMpManufacturingUnitsByUrn(trimmed, cycleId);
      if (mpUnits.length > 0) {
        current = mergePrimaryRow(current, { process_mp_manufacturing_units: mpUnits });
      }
    } catch {
      /* optional units GET */
    }
  }

  if (wmUnitsMissing(toShape(current))) {
    try {
      const wmUnits = await listRenewWmManufacturingUnitsByUrn(trimmed, cycleId);
      if (wmUnits.length > 0) {
        current = mergePrimaryRow(current, { process_wm_manufacturing_units: wmUnits });
      }
    } catch {
      /* optional units GET */
    }
  }

  return current;
}
