"use client";

import { Button } from "@/components/ui/Button";
import { UrnTextarea } from "../urnProcessPrimitives";
import { ReadOnlyUrnDocumentsTable, type ReadOnlyUrnDocumentRow } from "../urn-process-blocks";

export type RawMaterialStepShellProps = {
  stepId: number;
  title: string;
  description?: string;
  details?: string;
  docs?: ReadOnlyUrnDocumentRow[];
  comment: string;
  onCommentChange: (value: string) => void;
  onSaveComment: () => void;
  savingComment?: boolean;
  children?: React.ReactNode;
};

export function RawMaterialStepShell({
  stepId,
  title,
  description = "",
  details = "",
  docs = [],
  comment,
  onCommentChange,
  onSaveComment,
  savingComment = false,
  children,
}: RawMaterialStepShellProps) {
  return (
    <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
      <div className="flex items-center justify-between">
        <h4 className="text-base font-semibold text-[#2d5a45] dark:text-emerald-400">
          Step {stepId}: {title}
        </h4>
      </div>

      {description ? <p className="text-sm text-gray-600 dark:text-gray-400">{description}</p> : null}

      {details ? (
        <div className="space-y-2 rounded-lg border border-gray-200 bg-gray-50/50 p-4 dark:border-gray-800 dark:bg-gray-950/20">
          <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Details</p>
          <UrnTextarea readOnly value={details} className="min-h-[90px] bg-white dark:bg-gray-950/50" />
        </div>
      ) : null}

      {children}

      <div className="space-y-2">
        <h5 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Upload: Supporting Documents</h5>
        <ReadOnlyUrnDocumentsTable rows={docs} emptyLabel="No supporting documents uploaded yet." />
      </div>

      <div className="space-y-2 rounded-lg border border-gray-200 p-4 dark:border-gray-800">
        <p className="text-sm font-medium text-gray-800 dark:text-gray-200">Admin Comment</p>
        <UrnTextarea
          value={comment}
          onChange={(e) => onCommentChange(e.target.value)}
          placeholder="Enter comment for this step..."
          className="min-h-[90px] bg-gray-50/80 dark:bg-gray-950/50"
        />
        <div>
          <Button type="button" size="sm" variant="primary" disabled={savingComment} onClick={onSaveComment}>
            {savingComment ? "Saving..." : "Save Comment"}
          </Button>
        </div>
      </div>
    </div>
  );
}

