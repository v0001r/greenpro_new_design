"use client";

import type { ReadOnlyUrnDocumentRow } from "../urn-process-blocks";
import { RawMaterialStepShell } from "./RawMaterialStepShell";

export function GenericRawMaterialStep(props: {
  stepId: number;
  title: string;
  details: string;
  docs: ReadOnlyUrnDocumentRow[];
  comment: string;
  onCommentChange: (value: string) => void;
  onSaveComment: () => void;
  savingComment?: boolean;
}) {
  const { stepId, title, details, docs, comment, onCommentChange, onSaveComment, savingComment = false } = props;
  return (
    <RawMaterialStepShell
      stepId={stepId}
      title={title}
      details={details}
      docs={docs}
      comment={comment}
      onCommentChange={onCommentChange}
      onSaveComment={onSaveComment}
      savingComment={savingComment}
    />
  );
}

