"use client";

import { useMemo } from "react";
import { ChevronRight } from "lucide-react";
import { useRenewalContext } from "@/context/RenewalContext";
import { useDocumentStreamContext } from "@/context/DocumentStreamContext";
import { ReadOnlyUrnDocumentsTable, SectionHeader } from "@/components/products/uncertified/urn-process-blocks";
import { UrnInput, UrnLabel, UrnTextarea } from "@/components/products/uncertified/urnProcessPrimitives";
import {
  useRenewIntroAccordion,
  useRenewUnitCardsAccordion,
} from "@/lib/renew/renewAccordionSessionState";
import { dedupeManufacturingUnits } from "@/lib/processManufacturingAggregate";
import {
  buildHazardousWasteUnitMetrics,
  buildNonHazardousWasteUnitMetrics,
  buildWasteManagementFooterTotals,
  formatWmMetric,
} from "@/lib/wasteManagementReadMetrics";
import { mapWasteManagementSupportingDocRows } from "@/lib/renew/renewUncertifiedDocMappers";
import type { RenewProcessBundles } from "@/lib/renew/renewProcessBundles";
import { cn } from "@/lib/cn";
import { urnDetailsTheme } from "@/components/products/urn-details/urnDetailsTheme";
import { CalcSummary, CalcSummarySingle } from "@/components/products/urn-details/section-primitives";

function parseOptionalNumber(v: unknown): number | null {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

type AdminRenewWasteManagementProcessViewProps = {
  bundles: RenewProcessBundles;
};

export function AdminRenewWasteManagementProcessView({ bundles }: AdminRenewWasteManagementProcessViewProps) {
  const { urnNo, renewalCycleId } = useRenewalContext();
  const documentStreamCtx = useDocumentStreamContext();
  const { isOpen: introExpanded, toggleIntro } = useRenewIntroAccordion({
    sectionKey: "wm-intro",
    urnNo,
    renewalCycleId,
  });

  const wm = bundles.processWasteManagement;
  const dedupedUnits = useMemo(
    () => dedupeManufacturingUnits(bundles.processWasteManagementUnits),
    [bundles.processWasteManagementUnits]
  );

  const unitCardKeys = useMemo(
    () => dedupedUnits.map((_, i) => `wm-unit-${i}`),
    [dedupedUnits]
  );
  const { isCardExpanded, toggleCard } = useRenewUnitCardsAccordion(
    { sectionKey: "wm-units", urnNo, renewalCycleId },
    unitCardKeys
  );

  const docRows = useMemo(
    () => mapWasteManagementSupportingDocRows(bundles.processWasteManagementDocs, documentStreamCtx),
    [bundles.processWasteManagementDocs, documentStreamCtx]
  );

  const isUnitCardExpanded = (key: string) => isCardExpanded(key);
  const toggleUnitCard = (key: string) => toggleCard(key);

  const getNum = (obj: Record<string, unknown>, key: string) => parseOptionalNumber(obj[key]);
  const getStr = (obj: Record<string, unknown>, key: string) => String(obj[key] ?? "");

  const wasteCards = useMemo(
    () =>
      buildWasteManagementFooterTotals(
        dedupedUnits.map((u) => u as unknown as Record<string, unknown>)
      ),
    [dedupedUnits]
  );

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Waste Management – Introduction"
        expanded={introExpanded}
        onToggle={toggleIntro}
      />
      <div className={`${urnDetailsTheme.contentCard} overflow-hidden p-0`}>
        {introExpanded ? (
          <div className="space-y-6 p-6">
            <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
              <h5 className={urnDetailsTheme.subheading}>Intent:</h5>
              <p>
                Encourage the manufacturer to implement appropriate handling and disposal of hazardous and non hazardous
                waste generated during product manufacturing, thereby reduce environmental impacts.
              </p>
              <h5 className={urnDetailsTheme.subheading}>Award of Points:</h5>
              <p>
                Minimize hazardous and non hazardous waste generation and sent to landfill or incineration through 3R
                principle (Reduce, Reuse and Recycle).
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
                    <td className="p-3 text-sm text-gray-700 dark:text-gray-300" />
                  </tr>
                  <tr className="border-t border-gray-100 dark:border-gray-800">
                    <td className="p-3 text-sm text-gray-700 dark:text-gray-300" rowSpan={7}>
                      Credit 5
                    </td>
                    <td className="p-3 text-sm font-semibold text-gray-700 dark:text-gray-300">Hazardous Waste</td>
                    <td className="p-3 text-sm text-gray-700 dark:text-gray-300" rowSpan={7}>
                      Points will be allotted as per the respective product standard
                    </td>
                  </tr>
                  <tr className="border-t border-gray-100 dark:border-gray-800">
                    <td className="p-3 text-sm text-gray-700 dark:text-gray-300">≥ 5% reduction in disposal of waste per unit of production</td>
                  </tr>
                  <tr className="border-t border-gray-100 dark:border-gray-800">
                    <td className="p-3 text-sm text-gray-700 dark:text-gray-300">≥ 10% reduction in disposal of waste per unit of production</td>
                  </tr>
                  <tr className="border-t border-gray-100 dark:border-gray-800">
                    <td className="p-3 text-sm text-gray-700 dark:text-gray-300">≥ 15% reduction in disposal of waste per unit of production</td>
                  </tr>
                  <tr className="border-t border-gray-100 dark:border-gray-800">
                    <td className="p-3 text-sm font-semibold text-gray-700 dark:text-gray-300">Non Hazardous Waste</td>
                  </tr>
                  <tr className="border-t border-gray-100 dark:border-gray-800">
                    <td className="p-3 text-sm text-gray-700 dark:text-gray-300">≥ 20% reduction in disposal of waste per unit of production</td>
                  </tr>
                  <tr className="border-t border-gray-100 dark:border-gray-800">
                    <td className="p-3 text-sm text-gray-700 dark:text-gray-300">≥ 30% reduction in disposal of waste per unit of production</td>
                  </tr>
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

        <div className={cn("space-y-6 p-6", introExpanded && "border-t border-border-subtle")}>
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
                              <thead>
                                <tr className="bg-gray-50 dark:bg-gray-950/50">
                                  <th className="w-10 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">S. No</th>
                                  <th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Parameters</th>
                                  <th className="w-28 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Unit of Measurements</th>
                                  <th className="w-20 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">{hy1}</th>
                                  <th className="w-20 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">{hy2}</th>
                                  <th className="w-20 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">{hy3}</th>
                                </tr>
                              </thead>
                              <tbody>
                                <tr className="border-t border-gray-100">
                                  <td className="p-3 text-sm">1</td>
                                  <td className="p-3 text-sm">Production</td>
                                  <td className="p-3 text-sm">{getStr(unit, "hazardousWasteProductionUnit") || "—"}</td>
                                  <td className="p-3 text-sm">{formatWmMetric(hazardous.productionYear1)}</td>
                                  <td className="p-3 text-sm">{formatWmMetric(hazardous.productionYear2)}</td>
                                  <td className="p-3 text-sm">{formatWmMetric(hazardous.productionYear3)}</td>
                                </tr>
                                <tr className="border-t border-gray-100">
                                  <td className="p-3 text-sm">2</td>
                                  <td className="p-3 text-sm">Quantity of Hazardous Waste Generated</td>
                                  <td className="p-3 text-sm">{getStr(unit, "hazardousWasteQuantityUnit") || "—"}</td>
                                  <td className="p-3 text-sm">{formatWmMetric(hazardous.quantityYear1)}</td>
                                  <td className="p-3 text-sm">{formatWmMetric(hazardous.quantityYear2)}</td>
                                  <td className="p-3 text-sm">{formatWmMetric(hazardous.quantityYear3)}</td>
                                </tr>
                                <tr className="border-t border-gray-100">
                                  <td className="p-3 text-sm">3</td>
                                  <td className="p-3 text-sm">Specific Hazardous Waste Disposed</td>
                                  <td className="p-3 text-sm">Qty / Production</td>
                                  <td className="p-3 text-sm">{formatWmMetric(hazardous.specificYear1)}</td>
                                  <td className="p-3 text-sm">{formatWmMetric(hazardous.specificYear2)}</td>
                                  <td className="p-3 text-sm">{formatWmMetric(hazardous.specificYear3)}</td>
                                </tr>
                                <tr className="border-t border-gray-100">
                                  <td className="p-3 text-sm">4</td>
                                  <td className="p-3 text-sm">Reduction in Specific Hazardous Waste Disposal</td>
                                  <td className="p-3 text-sm">%</td>
                                  <td className="p-3 text-sm" colSpan={3}>
                                    {formatWmMetric(hazardous.reductionPercent)}
                                  </td>
                                </tr>
                              </tbody>
                            </table>
                          </div>

                          <h4 className={urnDetailsTheme.blockTitle}>Non Hazardous Waste</h4>
                          <div className={urnDetailsTheme.tableWrap}>
                            <table className="w-full">
                              <thead>
                                <tr className="bg-gray-50 dark:bg-gray-950/50">
                                  <th className="w-10 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">S. No</th>
                                  <th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Parameters</th>
                                  <th className="w-28 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Unit of Measurements</th>
                                  <th className="w-20 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">{nhy1}</th>
                                  <th className="w-20 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">{nhy2}</th>
                                  <th className="w-20 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">{nhy3}</th>
                                </tr>
                              </thead>
                              <tbody>
                                <tr className="border-t border-gray-100">
                                  <td className="p-3 text-sm">1</td>
                                  <td className="p-3 text-sm">Production</td>
                                  <td className="p-3 text-sm">{getStr(unit, "nonHazardousWasteProductionUnit") || "—"}</td>
                                  <td className="p-3 text-sm">{formatWmMetric(nonHazardous.productionYear1)}</td>
                                  <td className="p-3 text-sm">{formatWmMetric(nonHazardous.productionYear2)}</td>
                                  <td className="p-3 text-sm">{formatWmMetric(nonHazardous.productionYear3)}</td>
                                </tr>
                                <tr className="border-t border-gray-100">
                                  <td className="p-3 text-sm">2</td>
                                  <td className="p-3 text-sm">Quantity of Non Hazardous Waste Generated</td>
                                  <td className="p-3 text-sm">{getStr(unit, "nonHazardousWasteWaterUnit") || "—"}</td>
                                  <td className="p-3 text-sm">{formatWmMetric(nonHazardous.quantityYear1)}</td>
                                  <td className="p-3 text-sm">{formatWmMetric(nonHazardous.quantityYear2)}</td>
                                  <td className="p-3 text-sm">{formatWmMetric(nonHazardous.quantityYear3)}</td>
                                </tr>
                                <tr className="border-t border-gray-100">
                                  <td className="p-3 text-sm">3</td>
                                  <td className="p-3 text-sm">Specific Non Hazardous Waste Disposed</td>
                                  <td className="p-3 text-sm">Qty / Production</td>
                                  <td className="p-3 text-sm">{formatWmMetric(nonHazardous.specificYear1)}</td>
                                  <td className="p-3 text-sm">{formatWmMetric(nonHazardous.specificYear2)}</td>
                                  <td className="p-3 text-sm">{formatWmMetric(nonHazardous.specificYear3)}</td>
                                </tr>
                                <tr className="border-t border-gray-100">
                                  <td className="p-3 text-sm">4</td>
                                  <td className="p-3 text-sm">Reduction in Specific Non Hazardous Waste Disposal</td>
                                  <td className="p-3 text-sm">%</td>
                                  <td className="p-3 text-sm" colSpan={3}>
                                    {formatWmMetric(nonHazardous.reductionPercent)}
                                  </td>
                                </tr>
                              </tbody>
                            </table>
                          </div>

                          <div className="space-y-1.5">
                            <UrnLabel className="normal-case text-gray-500">
                              Provide the details of the waste management related projects implemented by the company for
                              reducing hazardous and non hazardous waste generation and disposal.
                            </UrnLabel>
                            <UrnTextarea
                              readOnly
                              value={
                                getStr(unit, "wmImplementationDetailsWmUnits") ||
                                String(wm?.wmImplementationDetails ?? "") ||
                                "—"
                              }
                              className="min-h-[90px] bg-gray-50/80 dark:bg-gray-950/50"
                            />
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
            <ReadOnlyUrnDocumentsTable rows={docRows} emptyLabel="No waste-management document uploaded yet." />
          </div>
        </div>
      </div>
    </div>
  );
}
