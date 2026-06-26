import {
  getRenewDetailsPrimaryRow,
  hasRenewProductPerformanceInDetails,
  type RenewDetailsShape,
} from '@/lib/renew/renewDetailsExtract';
import { getRenewProductPerformance } from '@/services/renew/renewProductPerformance.service';
import {
  getRenewInnovation,
  getRenewManufacturing,
  getRenewWasteManagement,
} from '@/services/renew/renewProcessSections.service';
import { resolveRenewalCycleId } from '@/lib/renew/renewCycleContext';
import {
  buildRenewDetailsReadShape,
  readRenewProcessStatus,
} from '@/lib/renew/renewProcessSaveStatus';
import type { VendorRenewUrnDetailsResult } from '@/services/renew/renewUrnDetails.service';

function toRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function mergePrimaryRow(
  details: VendorRenewUrnDetailsResult,
  patch: Record<string, unknown>
): VendorRenewUrnDetailsResult {
  if (details.items.length === 0) {
    return {
      ...details,
      items: [patch],
      productDetailsList: [patch],
      rawRoot: { ...details.rawRoot, ...patch },
    };
  }

  const items = details.items.map((item, idx) => (idx === 0 ? { ...item, ...patch } : item));

  return {
    ...details,
    items,
    productDetailsList: items,
    rawRoot: { ...details.rawRoot, ...patch },
  };
}

function mergeSectionBlock(
  existing: Record<string, unknown> | null | undefined,
  section: Record<string, unknown>,
  blockKey: string,
  statusKey: string
): Record<string, unknown> {
  const fromSection = toRecord(section[blockKey]) ?? {};
  const status = Number(fromSection[statusKey] ?? section[statusKey] ?? existing?.[statusKey] ?? 0);
  return {
    ...(existing ?? {}),
    ...fromSection,
    ...(status === 1 ? { [statusKey]: 1 } : {}),
  };
}

function readString(value: unknown): string {
  return typeof value === 'string' && value.trim() ? value.trim() : '';
}

/** Same as admin: merge section GETs when renew details is missing joined process_renew_* data. */
export async function enrichVendorRenewUrnDetails(
  urnNo: string,
  details: VendorRenewUrnDetailsResult
): Promise<VendorRenewUrnDetailsResult> {
  const trimmed = urnNo.trim();
  if (!trimmed) return details;

  const cycleId =
    resolveRenewalCycleId(details.renewContext?.renewalCycleId, { urnDetails: details }) || null;
  let current = details;
  const tasks: Promise<void>[] = [];

  const shape = () => buildRenewDetailsReadShape(current, null);

  if (
    !hasRenewProductPerformanceInDetails(shape()) ||
    readRenewProcessStatus(shape(), null, ['product_performance', 'productPerformance'], 'productPerformanceStatus') !== 1
  ) {
    tasks.push(
      getRenewProductPerformance(trimmed, cycleId)
        .then((perf) => {
          const testReports = perf.testReports;
          const productPerformance = mergeSectionBlock(
            toRecord(perf.product_performance),
            perf,
            'product_performance',
            'productPerformanceStatus'
          );
          const hasPayload =
            Object.keys(productPerformance).length > 0 ||
            Array.isArray(testReports) ||
            Array.isArray(perf.product_performance_test_reports);
          if (!hasPayload) return;

          current = mergePrimaryRow(current, {
            product_performance: {
              ...productPerformance,
              ...(Array.isArray(testReports) ? { testReports } : {}),
            },
            product_performance_test_reports: perf.product_performance_test_reports,
            product_performance_documents:
              perf.product_performance_documents ?? perf.all_renew_product_documents,
          });
        })
        .catch(() => {})
    );
  }

  if (
    readRenewProcessStatus(
      shape(),
      null,
      ['process_manufacturing', 'process_renew_manufacturing'],
      'processManufacturingStatus'
    ) !== 1
  ) {
    tasks.push(
      getRenewManufacturing(trimmed, cycleId)
        .then((section) => {
          const text =
            readString(section.beyondTheFenceInitiatives) ||
            readString(section.measuresImplemented) ||
            readString(section.details);
          const mpUnits = section.process_mp_manufacturing_units ?? section.process_renew_mp_manufacturing_units;
          const processManufacturing = mergeSectionBlock(
            toRecord(getRenewDetailsPrimaryRow(shape())?.process_manufacturing) ??
              toRecord(section.process_manufacturing),
            section,
            'process_manufacturing',
            'processManufacturingStatus'
          );
          if (!text && Object.keys(processManufacturing).length === 0 && !Array.isArray(mpUnits)) return;

          current = mergePrimaryRow(current, {
            process_manufacturing:
              Object.keys(processManufacturing).length > 0
                ? processManufacturing
                : { beyondTheFenceInitiatives: text },
            process_manufacturing_documents: section.process_manufacturing_documents,
            ...(Array.isArray(mpUnits) && mpUnits.length > 0
              ? { process_mp_manufacturing_units: mpUnits }
              : {}),
          });
        })
        .catch(() => {})
    );
  }

  if (
    readRenewProcessStatus(
      shape(),
      null,
      ['process_waste_management', 'process_renew_waste_management'],
      'processWasteManagementStatus'
    ) !== 1
  ) {
    tasks.push(
      getRenewWasteManagement(trimmed, cycleId)
        .then((section) => {
          const text =
            readString(section.wmImplementationDetails) || readString(section.details);
          const processWaste = mergeSectionBlock(
            toRecord(getRenewDetailsPrimaryRow(shape())?.process_waste_management) ??
              toRecord(section.process_waste_management),
            section,
            'process_waste_management',
            'processWasteManagementStatus'
          );
          if (!text && Object.keys(processWaste).length === 0) return;

          current = mergePrimaryRow(current, {
            process_waste_management:
              Object.keys(processWaste).length > 0
                ? processWaste
                : { wmImplementationDetails: text },
            process_waste_management_documents: section.process_waste_management_documents,
          });
        })
        .catch(() => {})
    );
  }

  if (
    readRenewProcessStatus(
      shape(),
      null,
      ['process_innovation', 'process_renew_innovation'],
      'processInnovationStatus'
    ) !== 1
  ) {
    tasks.push(
      getRenewInnovation(trimmed, cycleId)
        .then((section) => {
          const text =
            readString(section.innovationImplementationDetails) || readString(section.details);
          const invDocs = section.process_innovation_documents ?? section.all_renew_product_documents;
          const processInnovation = mergeSectionBlock(
            toRecord(getRenewDetailsPrimaryRow(shape())?.process_innovation) ??
              toRecord(section.process_innovation),
            section,
            'process_innovation',
            'processInnovationStatus'
          );
          if (!text && Object.keys(processInnovation).length === 0 && !invDocs) return;

          current = mergePrimaryRow(current, {
            process_innovation:
              Object.keys(processInnovation).length > 0
                ? processInnovation
                : { innovationImplementationDetails: text },
            process_innovation_documents: invDocs,
          });
        })
        .catch(() => {})
    );
  }

  await Promise.all(tasks);
  return current;
}
