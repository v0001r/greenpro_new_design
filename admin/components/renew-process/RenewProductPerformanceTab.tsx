"use client";

import { useMemo } from "react";
import { useRenewalContext } from "@/context/RenewalContext";
import { useDocumentStreamContext } from "@/context/DocumentStreamContext";
import { RenewAdminProcessTabShell } from "@/components/renew-process/RenewAdminProcessTabShell";
import { ReadOnlyUrnDocumentsTable, SectionHeader } from "@/components/products/uncertified/urn-process-blocks";
import { UrnInput, UrnLabel } from "@/components/products/uncertified/urnProcessPrimitives";
import {
  buildProductPerformanceHydrationPayload,
  readRenewSectionDocuments,
  toAdminRenewDetailsShape,
} from "@/lib/renew/renewDetailsExtract";
import { mapRenewProductPerformanceDocRows } from "@/lib/renew/renewDocumentRows";
import { extractRenewProductPerformanceTestReports } from "@/lib/renew/renewProductPerformancePayload";
import { useRenewIntroAccordion } from "@/lib/renew/renewAccordionSessionState";
import { cn } from "@/lib/cn";
import { urnDetailsTheme } from "@/components/products/urn-details/urnDetailsTheme";

const performanceParameterRows: Array<{ sNo: number; category: string; parameter: string }> = [
  { sNo: 1, category: "Construction Blocks", parameter: "Overall Heat Transfer Coefficient - U Value (W/ m 2 K)" },
  { sNo: 2, category: "Paints & Coatings", parameter: "Volatile Organic Compounds (VOCs)" },
  {
    sNo: 3,
    category: "Glass",
    parameter: "Solar Heat Gain Coefficient (SHGC), Visible Light Transmittance (VLT) and U Value (W/ m 2 K)",
  },
  { sNo: 4, category: "False Ceiling", parameter: "Volatile Organic Compounds (VOCs) and Formaldehyde Emissions" },
  {
    sNo: 5,
    category: "Cleaning Chemicals",
    parameter: "Volatile Organic Compounds, Flammability, Elimination of Environmental pollutants",
  },
  { sNo: 6, category: "Insulation", parameter: "Thermal Conductivity - K Value (W/ m K)" },
  { sNo: 7, category: "Roofing Sheets", parameter: "U Value and Solar Reflectance Index (SRI)" },
  { sNo: 8, category: "Cement", parameter: "CO₂ Emission per ton of cement" },
  { sNo: 9, category: "Lighting System", parameter: "Efficacy (Lumens / Watt)" },
  { sNo: 10, category: "Plumbing Fixtures", parameter: "Water flow rate (litre per minute)" },
  {
    sNo: 11,
    category: "Solar Photovoltaic Modules",
    parameter: "Module Efficiency, Performance Deterioration and Potential-induced Degradation (PID)",
  },
];

export default function RenewProductPerformanceTab() {
  const { urnDetails, quickView, detailsLoading, urnNo, renewalCycleId } = useRenewalContext();
  const documentStreamCtx = useDocumentStreamContext();
  const { isOpen: introExpanded, toggleIntro } = useRenewIntroAccordion({
    sectionKey: "pp",
    urnNo,
    renewalCycleId,
  });

  const detailsShape = useMemo(() => toAdminRenewDetailsShape(urnDetails), [urnDetails]);
  const perfPayload = useMemo(
    () => buildProductPerformanceHydrationPayload(detailsShape) ?? {},
    [detailsShape]
  );

  const testReportRows = useMemo(
    () => extractRenewProductPerformanceTestReports(perfPayload as Record<string, unknown>),
    [perfPayload]
  );

  const docRows = useMemo(() => {
    const rawDocs = readRenewSectionDocuments(detailsShape, quickView as Record<string, unknown>, {
      documentFormIncludes: "product_performance",
      rowDocKeys: ["product_performance_documents"],
    });
    return mapRenewProductPerformanceDocRows(rawDocs, documentStreamCtx);
  }, [detailsShape, quickView, documentStreamCtx]);

  const perfId = String(
    (perfPayload as Record<string, unknown>).product_performance &&
      typeof (perfPayload as Record<string, unknown>).product_performance === "object"
      ? ((perfPayload as Record<string, unknown>).product_performance as Record<string, unknown>)._id ?? ""
      : ""
  );

  if (detailsLoading) {
    return (
      <div className={`${urnDetailsTheme.contentCard} py-10 text-center text-sm text-gray-500`}>
        Loading product performance...
      </div>
    );
  }

  return (
    <RenewAdminProcessTabShell
      tabKey="product-performance"
      commentSuffix={`product-performance-${perfId || "none"}`}
      scrollLongCommentPanels
    >
      <div className="space-y-4">
        <SectionHeader
          title="Product Performance - Introduction"
          expanded={introExpanded}
          onToggle={toggleIntro}
        />
        <div className={`${urnDetailsTheme.contentCard} overflow-hidden p-0`}>
          {introExpanded ? (
            <div className="space-y-6 p-6 text-sm text-gray-700 dark:text-gray-300">
              <div className="space-y-3">
                <h4 className="text-base font-semibold text-[#2d5a45] dark:text-emerald-400">Intent:</h4>
                <p>
                  To enhance the performance of the product during its use thereby leading to environmental benefits.
                </p>
              </div>
              <div className="space-y-1.5">
                <h4 className="text-base font-semibold text-[#2d5a45] dark:text-emerald-400">Compliance Options</h4>
                <p>
                  Carry out the testing of the product for the specified performance parameters as per the product
                  specific GreenPro standard and produce the test certificates.
                </p>
                <ul className="list-disc space-y-1 pl-5 text-gray-600 dark:text-gray-400">
                  <li>
                    Tests can be carried out in laboratories accredited by NABL as per standards for testing or
                    equivalent internationally accepted standards.
                  </li>
                  <li>
                    If the product testing has been carried out in a NABL accredited laboratory owned by the product
                    manufacturer within the last one year, submit the details of test procedures and methodology for
                    verification.
                  </li>
                  <li>
                    If the relevant testing facility is not available in India, testing can be done in a foreign
                    laboratory recognized by an international accreditation agency or their local government.
                  </li>
                  <li>
                    If the product has already adopted any other internationally recognized Type I Ecolabel and tested
                    relevant performance parameters, the testing need not be repeated again. The manufacturer has to
                    produce the details of validity of the Ecolabel and the test certificates of performance parameters.
                  </li>
                </ul>
              </div>
              <div className="space-y-1.5">
                <h4 className="text-base font-semibold text-[#2d5a45] dark:text-emerald-400">Award of Points</h4>
                <p>Credit points allotted for product performance will vary depending upon the product category.</p>
              </div>
              <div className="space-y-3">
                <p className="text-sm">Performance parameters of some product categories are as below,</p>
                <div className="overflow-hidden rounded-lg border border-gray-200 dark:border-gray-800">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-gray-50 dark:bg-gray-950/50">
                        <th className="w-16 p-3 text-left text-xs font-semibold uppercase text-gray-500">S. NO</th>
                        <th className="w-1/4 p-3 text-left text-xs font-semibold uppercase text-gray-500">
                          Product Category
                        </th>
                        <th className="p-3 text-left text-xs font-semibold uppercase text-gray-500">
                          Product Performance Parameters
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {performanceParameterRows.map((row) => (
                        <tr key={`pp-param-${row.sNo}`} className="border-t border-gray-100 dark:border-gray-800">
                          <td className="p-3 text-sm">{row.sNo}</td>
                          <td className="p-3 text-sm font-medium">{row.category}</td>
                          <td className="p-3 text-sm">{row.parameter}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Refer the respective product category specific GreenPro standard for further details and allocation of
                  credit points.
                </p>
              </div>
            </div>
          ) : null}

          <div
            className={cn(
              "space-y-4 p-4",
              introExpanded && "border-t border-gray-200 dark:border-gray-800"
            )}
          >
            <div className="space-y-4">
              {testReportRows.length === 0 ? (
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
                testReportRows.map((row, idx) => (
                  <div
                    key={`pp-test-report-${idx}`}
                    className={cn(
                      testReportRows.length > 1 &&
                        "space-y-3 rounded-lg border border-gray-200 bg-gray-50/70 p-4 dark:border-gray-800 dark:bg-gray-950/30"
                    )}
                  >
                    {testReportRows.length > 1 ? (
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
                        <UrnInput
                          readOnly
                          value={row.testReportFileName}
                          className="h-10 bg-gray-50/80 dark:bg-gray-950/50"
                        />
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
            <h4 className="text-sm font-bold text-gray-900 dark:text-gray-100">
              Upload: Product Performance Test Reports
            </h4>
            <ReadOnlyUrnDocumentsTable
              rows={docRows}
              emptyLabel="No product performance test report uploaded yet."
            />
          </div>
        </div>
      </div>
    </RenewAdminProcessTabShell>
  );
}
