"use client";

import { useMemo } from "react";
import { useRenewalContext } from "@/context/RenewalContext";
import { useDocumentStreamContext } from "@/context/DocumentStreamContext";
import { RenewAdminProcessTabShell } from "@/components/renew-process/RenewAdminProcessTabShell";
import { ReadOnlyUrnDocumentsTable, SectionHeader } from "@/components/products/uncertified/urn-process-blocks";
import { UrnTextarea } from "@/components/products/uncertified/urnProcessPrimitives";
import {
  getRenewDetailsPrimaryRow,
  readProcessFieldFromDetails,
  readRenewSectionDocuments,
  toAdminRenewDetailsShape,
} from "@/lib/renew/renewDetailsExtract";
import { mapRenewInnovationDocRows } from "@/lib/renew/renewDocumentRows";
import { useRenewIntroAccordion } from "@/lib/renew/renewAccordionSessionState";
import { cn } from "@/lib/cn";
import { urnDetailsTheme } from "@/components/products/urn-details/urnDetailsTheme";

export default function RenewInnovationTab() {
  const { urnDetails, quickView, detailsLoading, urnNo, renewalCycleId } = useRenewalContext();
  const documentStreamCtx = useDocumentStreamContext();
  const { isOpen: introExpanded, toggleIntro } = useRenewIntroAccordion({
    sectionKey: "innovation",
    urnNo,
    renewalCycleId,
  });
  const detailsShape = useMemo(() => toAdminRenewDetailsShape(urnDetails), [urnDetails]);

  const innovationDetails = useMemo(() => {
    const fromDetails = readProcessFieldFromDetails(detailsShape, "process_innovation", [
      "innovationImplementationDetails",
      "implementationDetails",
      "details",
    ]);
    if (fromDetails) return fromDetails;
    const qv = quickView as Record<string, unknown>;
    return String(qv.innovationImplementationDetails ?? "").trim();
  }, [detailsShape, quickView]);

  const docRows = useMemo(() => {
    const rawDocs = readRenewSectionDocuments(detailsShape, quickView as Record<string, unknown>, {
      documentFormIncludes: "process_innovation",
      documentFormAliases: ["process_innovation", "innovation"],
      rowDocKeys: ["process_innovation_documents"],
    });
    return mapRenewInnovationDocRows(rawDocs, documentStreamCtx);
  }, [detailsShape, quickView, documentStreamCtx]);

  const invId = String(
    getRenewDetailsPrimaryRow(detailsShape)?.process_innovation &&
      typeof getRenewDetailsPrimaryRow(detailsShape)?.process_innovation === "object"
      ? ((getRenewDetailsPrimaryRow(detailsShape)?.process_innovation as Record<string, unknown>)._id ?? "")
      : ""
  );

  if (detailsLoading) {
    return <div className="py-10 text-center text-sm text-gray-500">Loading innovation section...</div>;
  }

  return (
    <RenewAdminProcessTabShell tabKey="innovation" commentSuffix={`innovation-${invId || "none"}`}>
      <div className="space-y-4">
        <SectionHeader
          title="Innovation – Introduction"
          expanded={introExpanded}
          onToggle={toggleIntro}
        />
        <div className={`${urnDetailsTheme.contentCard} overflow-hidden p-0`}>
          {introExpanded ? (
            <div className="space-y-3 p-6 text-sm text-gray-700 dark:text-gray-300">
              <div className="font-semibold text-[#2d5a45] dark:text-emerald-400">Intent:</div>
              <p>
                Recognize initiatives that are not addressed in this certification system but have a profound impact in
                protecting the environment.
              </p>

              <div className="mt-4 font-semibold text-[#2d5a45] dark:text-emerald-400">Award of Points</div>
              <p>
                As part of the credit, the product manufacturer can apply for maximum five innovative measures. If the
                implemented measures meet any one of the following criteria that can be considered as an innovative
                measure:
              </p>
              <ul className="list-disc space-y-2 pl-5">
                <li>
                  Achieve significant and measurable environmental performance using a strategy not addressed in the
                  GreenPro standard
                </li>
                <li>
                  Any measure exceeding the threshold of the credits that are applicable for exemplary performance
                </li>
                <li>Receipt of Ecolabels, Awards &amp; Accolades related to environment and sustainability</li>
              </ul>

              <div className="mt-4 font-semibold text-[#2d5a45] dark:text-emerald-400">Credits</div>
              <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-800">
                <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="bg-gray-50 dark:bg-gray-950/50">
                      <th className="border border-gray-200 px-5 py-4 font-semibold uppercase tracking-wide dark:border-gray-800 w-[12%] align-top">
                        Credits
                      </th>
                      <th className="border border-gray-200 px-5 py-4 font-semibold uppercase tracking-wide dark:border-gray-800 align-top">
                        Criteria
                      </th>
                      <th className="border border-gray-200 px-5 py-4 font-semibold uppercase tracking-wide dark:border-gray-800 w-[14%] align-top">
                        Credit points
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="border border-gray-200 px-5 py-4 align-top dark:border-gray-800">8</td>
                      <td className="border border-gray-200 px-5 py-4 align-top dark:border-gray-800">Innovation</td>
                      <td className="border border-gray-200 px-5 py-4 align-top dark:border-gray-800">&nbsp;</td>
                    </tr>
                    <tr>
                      <td className="border border-gray-200 px-5 py-4 align-top dark:border-gray-800">Credit 8.1</td>
                      <td className="border border-gray-200 px-5 py-4 align-top dark:border-gray-800">
                        <span className="block">
                          • Achieve significant and measurable environmental performance using a strategy not addressed in
                          the GreenPro standard
                        </span>
                        <span className="mt-2 block">
                          • Any measure exceeding the threshold of the credits that are applicable for exemplary
                          performance
                        </span>
                      </td>
                      <td className="border border-gray-200 px-5 py-4 align-top dark:border-gray-800">4</td>
                    </tr>
                    <tr>
                      <td className="border border-gray-200 px-5 py-4 align-top dark:border-gray-800">Credit 8.2</td>
                      <td className="border border-gray-200 px-5 py-4 align-top dark:border-gray-800">
                        Other credentials or other international ecolabels, awards and accolades
                      </td>
                      <td className="border border-gray-200 px-5 py-4 align-top dark:border-gray-800">1</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}
          <div
            className={cn(
              "space-y-6 p-6",
              introExpanded && "border-t border-gray-200 dark:border-gray-800"
            )}
          >
            <div className="space-y-1.5">
              <span className="text-xs font-semibold uppercase text-gray-600 dark:text-gray-400">
                Implementation details
              </span>
              <UrnTextarea
                readOnly
                value={innovationDetails || "—"}
                className="min-h-[90px] bg-gray-50/80 dark:bg-gray-950/50"
              />
            </div>

            <h4 className="text-sm font-bold text-gray-900 dark:text-gray-100">Upload: Supporting Documents</h4>
            <ReadOnlyUrnDocumentsTable rows={docRows} emptyLabel="No innovation document uploaded yet." />
          </div>
        </div>
      </div>
    </RenewAdminProcessTabShell>
  );
}
