"use client";

import type { ReadOnlyUrnDocumentRow } from "../urn-process-blocks";
import { RawMaterialStepShell } from "./RawMaterialStepShell";

type HazardousRow = {
  productsName?: string;
  productsTestReport?: string;
};

export function Step01HazardousSubstances(props: {
  rows: HazardousRow[];
  detailsNarrative: string;
  docs: ReadOnlyUrnDocumentRow[];
  comment: string;
  onCommentChange: (value: string) => void;
  onSaveComment: () => void;
  savingComment?: boolean;
}) {
  const { rows, detailsNarrative, docs, comment, onCommentChange, onSaveComment, savingComment = false } = props;

  return (
    <RawMaterialStepShell
      stepId={1}
      title="Elimination of Hazardous Substances"
      description="Hazardous products list and test report details."
      details={detailsNarrative}
      docs={docs}
      comment={comment}
      onCommentChange={onCommentChange}
      onSaveComment={onSaveComment}
      savingComment={savingComment}
    >
      <div className="space-y-2">
        <h5 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Hazardous Products</h5>
        <div className="overflow-hidden rounded-lg border border-gray-200 dark:border-gray-800">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-950/50">
                <th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Product Name</th>
                <th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Test Report</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr className="border-t border-gray-100 dark:border-gray-800">
                  <td colSpan={2} className="p-4 text-sm text-gray-500 dark:text-gray-400">
                    No hazardous products submitted.
                  </td>
                </tr>
              ) : (
                rows.map((row, idx) => (
                  <tr key={`haz-${idx}`} className="border-t border-gray-100 dark:border-gray-800">
                    <td className="p-3 text-sm text-gray-800 dark:text-gray-200">{row.productsName || "—"}</td>
                    <td className="p-3 text-sm text-gray-700 dark:text-gray-300">{row.productsTestReport || "—"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </RawMaterialStepShell>
  );
}

