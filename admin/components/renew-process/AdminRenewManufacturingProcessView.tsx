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
import {
  buildEnergyConsumptionDisplayRows,
  buildManufacturingWeightedTotals,
  buildWaterConsumptionUnitMetrics,
  calcOffsiteRenewableKcal,
  calcOnsiteRenewableKcal,
  formatEcd2,
} from "@/lib/manufacturingEcdMetrics";
import {
  dedupeManufacturingUnits,
  formatRenewableEnergyUtilizationLabel,
  isRenewableEnergyUtilizationYes,
  manufacturingUnitDedupeKey,
  type ManufacturingUnitLike,
} from "@/lib/processManufacturingAggregate";
import {
  compareManufacturingProcessDocsNewestFirst,
  mapManufacturingSupportingDocRowsSorted,
} from "@/lib/renew/renewUncertifiedDocMappers";
import type { RenewProcessBundles } from "@/lib/renew/renewProcessBundles";
import { cn } from "@/lib/cn";
import { urnDetailsTheme } from "@/components/products/urn-details/urnDetailsTheme";
import { CalcSummarySingle } from "@/components/products/urn-details/section-primitives";

function parseOptionalNumber(v: unknown): number | null {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

type AdminRenewManufacturingProcessViewProps = {
  bundles: RenewProcessBundles;
};

export function AdminRenewManufacturingProcessView({ bundles }: AdminRenewManufacturingProcessViewProps) {
  const { urnNo, renewalCycleId } = useRenewalContext();
  const documentStreamCtx = useDocumentStreamContext();
  const { isOpen: introExpanded, toggleIntro } = useRenewIntroAccordion({
    sectionKey: "mp-intro",
    urnNo,
    renewalCycleId,
  });

  const mfg = bundles.processManufacturing;
  const dedupedUnits = useMemo(
    () => dedupeManufacturingUnits(bundles.processManufacturingUnits),
    [bundles.processManufacturingUnits]
  );

  const unitCardKeys = useMemo(
    () => dedupedUnits.map((_, i) => `mfg-unit-${i}`),
    [dedupedUnits]
  );
  const { isCardExpanded, toggleCard } = useRenewUnitCardsAccordion(
    { sectionKey: "mp-units", urnNo, renewalCycleId },
    unitCardKeys
  );

  const docRows = useMemo(() => {
    const sorted = [...bundles.processManufacturingDocs].sort(compareManufacturingProcessDocsNewestFirst);
    return mapManufacturingSupportingDocRowsSorted(sorted, documentStreamCtx);
  }, [bundles.processManufacturingDocs, documentStreamCtx]);

  const isUnitCardExpanded = (key: string) => isCardExpanded(key);
  const toggleUnitCard = (key: string) => toggleCard(key);

  const getNum = (obj: Record<string, unknown>, key: string) => parseOptionalNumber(obj[key]);
  const getStr = (obj: Record<string, unknown>, key: string) => String(obj[key] ?? "");

  const weightedTotals = useMemo(
    () =>
      buildManufacturingWeightedTotals(
        dedupedUnits.map((u) => u as unknown as Record<string, unknown>)
      ),
    [dedupedUnits]
  );

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Manufacturing Process – Introduction"
        expanded={introExpanded}
        onToggle={toggleIntro}
      />
      <div className={`${urnDetailsTheme.contentCard} overflow-hidden p-0`}>
        {introExpanded ? (
          <div className="space-y-6 p-6 text-sm text-gray-700 dark:text-gray-300">
            <div className="space-y-3">
              <h4 className="text-xl font-semibold text-[#37567c]">Energy Efficiency - Introduction</h4>
              <p>Enhance energy efficiency in the manufacturing process of the product, to reduce environmental impacts.</p>
              <h5 className={urnDetailsTheme.subheading}>Award of Points:</h5>
              <p>
                Establish specific energy consumption of the plant and monitor it on a continuous basis. Implement projects
                for improving energy efficiency and benchmark at national/international level.
              </p>
            </div>
            <div className="space-y-3">
              <h4 className="text-xl font-semibold text-[#37567c]">Water Efficiency - Introduction</h4>
              <p>
                Incorporate water efficiency measures in the manufacturing process to reduce potable water consumption and
                implement measures to benefit society at large.
              </p>
              <h5 className={urnDetailsTheme.subheading}>Award of Points:</h5>
              <p>
                Implement water efficient measures & technologies and recycle waste water from the plant to reduce the fresh
                water consumption.
              </p>
            </div>
            <div className="space-y-3">
              <h4 className="text-xl font-semibold text-[#37567c]">Renewable Energy - Introduction</h4>
              <p>
                Encourage the use of onsite and off-site renewable energy sources to reduce the dependence on fossil fuels
                and their associated environmental impacts.
              </p>
              <h5 className={urnDetailsTheme.subheading}>Award of Points:</h5>
              <p>
                Install onsite and off-site renewable energy systems to offset energy generated by burning fossil fuels.
              </p>
            </div>
          </div>
        ) : null}

        <div className={cn("space-y-6 p-6", introExpanded && "border-t border-border-subtle")}>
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
                    <div
                      key={manufacturingUnitDedupeKey(u as ManufacturingUnitLike)}
                      className={cn(urnDetailsTheme.contentCard, "space-y-3")}
                    >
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
                          <div className="space-y-1.5">
                            <UrnLabel className="normal-case text-gray-500">Renewable Energy Utilization:</UrnLabel>
                            <UrnInput
                              readOnly
                              value={formatRenewableEnergyUtilizationLabel(u.renewableEnergyUtilization)}
                              className="bg-gray-50/80 dark:bg-gray-950/50"
                            />
                          </div>

                          <h4 className={urnDetailsTheme.blockTitle}>Energy Consumption Details</h4>
                          <div className={urnDetailsTheme.tableWrap}>
                            <table className="w-full">
                              <thead>
                                <tr className="bg-gray-50 dark:bg-gray-950/50">
                                  <th className="w-10 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">S. No</th>
                                  <th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Parameters</th>
                                  <th className="w-32 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Unit of Measurements</th>
                                  <th className="w-24 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">{y1}</th>
                                  <th className="w-24 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">{y2}</th>
                                  <th className="w-24 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">{y3}</th>
                                </tr>
                              </thead>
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
                          <UrnTextarea
                            readOnly
                            value={getStr(unit, "measuresImplementedMpUnits") || "—"}
                            className="min-h-[90px] bg-gray-50/80 dark:bg-gray-950/50"
                          />

                          <h4 className={urnDetailsTheme.blockTitle}>Water Consumption Details</h4>
                          <div className={urnDetailsTheme.tableWrap}>
                            <table className="w-full">
                              <thead>
                                <tr className="bg-gray-50 dark:bg-gray-950/50">
                                  <th className="w-10 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">S.</th>
                                  <th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Parameters</th>
                                  <th className="w-24 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Unit</th>
                                  <th className="w-24 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">{getStr(unit, "wcdYear1")}</th>
                                  <th className="w-24 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">{getStr(unit, "wcdYear2")}</th>
                                  <th className="w-24 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">{getStr(unit, "wcdYear3")}</th>
                                </tr>
                              </thead>
                              <tbody>
                                <tr className="border-t border-gray-100">
                                  <td className="p-3 text-sm">1</td>
                                  <td className="p-3 text-sm">Production</td>
                                  <td className="p-3 text-sm">{getStr(unit, "wcdProductionUnit") || "—"}</td>
                                  <td className="p-3 text-sm">{formatEcd2(waterMetrics.productionYear1)}</td>
                                  <td className="p-3 text-sm">{formatEcd2(waterMetrics.productionYear2)}</td>
                                  <td className="p-3 text-sm">{formatEcd2(waterMetrics.productionYear3)}</td>
                                </tr>
                                <tr className="border-t border-gray-100">
                                  <td className="p-3 text-sm">2</td>
                                  <td className="p-3 text-sm">Water Consumption</td>
                                  <td className="p-3 text-sm">{getStr(unit, "wcdWaterUnit") || "—"}</td>
                                  <td className="p-3 text-sm">{formatEcd2(waterMetrics.waterYear1)}</td>
                                  <td className="p-3 text-sm">{formatEcd2(waterMetrics.waterYear2)}</td>
                                  <td className="p-3 text-sm">{formatEcd2(waterMetrics.waterYear3)}</td>
                                </tr>
                                <tr className="border-t border-gray-100">
                                  <td className="p-3 text-sm">3</td>
                                  <td className="p-3 text-sm">Specific Water Consumption</td>
                                  <td className="p-3 text-sm">Water / Production</td>
                                  <td className="p-3 text-sm">{formatEcd2(waterMetrics.specificWaterYear1)}</td>
                                  <td className="p-3 text-sm">{formatEcd2(waterMetrics.specificWaterYear2)}</td>
                                  <td className="p-3 text-sm">{formatEcd2(waterMetrics.specificWaterYear3)}</td>
                                </tr>
                                <tr className="border-t border-gray-100">
                                  <td className="p-3 text-sm">4</td>
                                  <td className="p-3 text-sm">Reduction in Specific Water Consumption</td>
                                  <td className="p-3 text-sm">%</td>
                                  <td className="p-3 text-sm">—</td>
                                  <td className="p-3 text-sm">—</td>
                                  <td className="p-3 text-sm">{formatEcd2(waterMetrics.reductionPercent)}</td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                          <UrnTextarea
                            readOnly
                            value={getStr(unit, "detailsOfRainWaterHarvestingMpUnits") || "—"}
                            className="min-h-[90px] bg-gray-50/80 dark:bg-gray-950/50"
                          />

                          {isRenewableEnergyUtilizationYes(u.renewableEnergyUtilization) ? (
                            <>
                              <h4 className={urnDetailsTheme.blockTitle}>Table: Renewable Energy</h4>
                              <div className={urnDetailsTheme.tableWrap}>
                                <table className="w-full">
                                  <thead>
                                    <tr className="bg-gray-50 dark:bg-gray-950/50">
                                      <th className="w-10 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">S.</th>
                                      <th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Onsite Renewable Sources</th>
                                      <th className="w-24 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Units</th>
                                      <th className="w-40 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Value</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    <tr className="border-t border-gray-100">
                                      <td className="p-3 text-sm">1</td>
                                      <td className="p-3 text-sm">Solar Photovoltaic</td>
                                      <td className="p-3 text-sm">kWh</td>
                                      <td className="p-3 text-sm">{(getNum(unit, "reSolarPhotovoltaic") ?? 0).toFixed(2)}</td>
                                    </tr>
                                    <tr className="border-t border-gray-100">
                                      <td className="p-3 text-sm">2</td>
                                      <td className="p-3 text-sm">Wind</td>
                                      <td className="p-3 text-sm">kWh</td>
                                      <td className="p-3 text-sm">{(getNum(unit, "reWind") ?? 0).toFixed(2)}</td>
                                    </tr>
                                    <tr className="border-t border-gray-100">
                                      <td className="p-3 text-sm">3</td>
                                      <td className="p-3 text-sm">Biomass</td>
                                      <td className="p-3 text-sm">kCal</td>
                                      <td className="p-3 text-sm">{(getNum(unit, "reBiomass") ?? 0).toFixed(2)}</td>
                                    </tr>
                                    <tr className="border-t border-gray-100">
                                      <td className="p-3 text-sm">4</td>
                                      <td className="p-3 text-sm">Solar Thermal</td>
                                      <td className="p-3 text-sm">kCal</td>
                                      <td className="p-3 text-sm">{(getNum(unit, "reSolarThermal") ?? 0).toFixed(2)}</td>
                                    </tr>
                                    <tr className="border-t border-gray-100">
                                      <td className="p-3 text-sm">5</td>
                                      <td className="p-3 text-sm">Others</td>
                                      <td className="p-3 text-sm">{getStr(unit, "reOthersUnit") || "kWh"}</td>
                                      <td className="p-3 text-sm">{(getNum(unit, "reOthers") ?? 0).toFixed(2)}</td>
                                    </tr>
                                    <tr className="border-t border-gray-100">
                                      <td className="p-3 text-sm">6</td>
                                      <td className="p-3 text-sm font-semibold">Total Renewable Energy Consumed</td>
                                      <td className="p-3 text-sm">kCal</td>
                                      <td className="p-3 text-sm">{onsiteKcal.toFixed(2)}</td>
                                    </tr>
                                  </tbody>
                                </table>
                              </div>
                              <div className={urnDetailsTheme.tableWrap}>
                                <table className="w-full">
                                  <thead>
                                    <tr className="bg-gray-50 dark:bg-gray-950/50">
                                      <th className="w-10 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">S.</th>
                                      <th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Offsite Renewable Sources</th>
                                      <th className="w-24 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Units</th>
                                      <th className="w-40 p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Value</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    <tr className="border-t border-gray-100">
                                      <td className="p-3 text-sm">1</td>
                                      <td className="p-3 text-sm">Number of units of offsite renewable power wheeled through GRID</td>
                                      <td className="p-3 text-sm">kWh</td>
                                      <td className="p-3 text-sm">{(getNum(unit, "offsiteRenewablePower") ?? 0).toFixed(2)}</td>
                                    </tr>
                                    <tr className="border-t border-gray-100">
                                      <td className="p-3 text-sm">2</td>
                                      <td className="p-3 text-sm font-semibold">Offsite Renewable Energy Consumed</td>
                                      <td className="p-3 text-sm">kCal</td>
                                      <td className="p-3 text-sm">{offsiteKcal.toFixed(2)}</td>
                                    </tr>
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
            value={formatEcd2(weightedTotals.overallEnergyReductionPercent)}
          />
          <CalcSummarySingle
            label="Overall Reduction in Specific Water Consumption on Weighted Average basis"
            value={formatEcd2(weightedTotals.overallWaterReductionPercent)}
          />
          {dedupedUnits.some((unit) => isRenewableEnergyUtilizationYes(unit.renewableEnergyUtilization)) ? (
            <CalcSummarySingle
              label="Renewable Energy as % of total energy consumptions:"
              value={formatEcd2(weightedTotals.overallRenewablePercent)}
            />
          ) : null}
          <UrnTextarea
            readOnly
            value={String(mfg?.beyondTheFenceInitiatives ?? mfg?.measuresImplemented ?? "—")}
            className="min-h-[90px] bg-gray-50/80 dark:bg-gray-950/50"
          />
          <h4 className="text-sm font-bold text-gray-900 dark:text-gray-100">Upload: Supporting Documents</h4>
          <ReadOnlyUrnDocumentsTable rows={docRows} emptyLabel="No supporting documents uploaded yet." />
        </div>
      </div>
    </div>
  );
}
