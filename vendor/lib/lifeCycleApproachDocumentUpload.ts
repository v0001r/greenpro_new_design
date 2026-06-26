import type { DropzoneAccept } from '@/components/ui/Dropzone';
import {
  STANDARD_DOCUMENT_DROPZONE_ACCEPT,
  STANDARD_DOCUMENT_USER_MESSAGE,
} from './standardDocumentUpload';
import { isMpWmSupportingDocAllowed } from './mpWmSupportingDocumentUpload';

/** Life Cycle Approach tab — assessment report and supporting documents (vendor URN). */
export const LIFE_CYCLE_APPROACH_DOC_USER_MESSAGE = STANDARD_DOCUMENT_USER_MESSAGE;

export const LIFE_CYCLE_APPROACH_DOC_ACCEPT: DropzoneAccept = STANDARD_DOCUMENT_DROPZONE_ACCEPT;

export function isLifeCycleApproachDocAllowed(file: File): boolean {
  return isMpWmSupportingDocAllowed(file);
}

const LCA_ASSESSMENT_SUBSECTIONS = new Set([
  'life_cycle_assesment_reports',
  'life_cycle_assessment_reports',
  'life_cycle_assessment_report',
  'lca_assessment_report',
  'lca_reports',
]);

const LCA_IMPLEMENTATION_SUBSECTIONS = new Set([
  'life_cycle_implementation_documents',
  'life_cycle_implementation_document',
  'life_cycle_supporting_documents',
  'supporting_documents',
]);

export type LifeCycleApproachDocumentLike = {
  documentForm?: string | null;
  documentFormSubsection?: string | null;
  documentOriginalName?: string | null;
  documentName?: string | null;
  productDocumentId?: number | null;
};

function isLifeCycleApproachDocumentForm(form: string | null | undefined): boolean {
  const f = String(form ?? '').trim().toLowerCase();
  return !f || f === 'process_life_cycle_approach' || f === 'life_cycle_approach';
}

/** Assessment report table — includes legacy rows with missing subsection. */
export function isLcaAssessmentDocument(doc: LifeCycleApproachDocumentLike): boolean {
  if (!isLifeCycleApproachDocumentForm(doc.documentForm)) return false;
  const sub = String(doc.documentFormSubsection ?? '').trim().toLowerCase();
  if (LCA_ASSESSMENT_SUBSECTIONS.has(sub)) return true;
  if (LCA_IMPLEMENTATION_SUBSECTIONS.has(sub)) return false;
  return !sub;
}

/** Supporting documents table — only explicit implementation subsections. */
export function isLcaImplementationDocument(doc: LifeCycleApproachDocumentLike): boolean {
  if (!isLifeCycleApproachDocumentForm(doc.documentForm)) return false;
  const sub = String(doc.documentFormSubsection ?? '').trim().toLowerCase();
  return LCA_IMPLEMENTATION_SUBSECTIONS.has(sub);
}

export function collectExistingLcaDocumentFileNames(
  docs: LifeCycleApproachDocumentLike[] | null | undefined,
  kind: 'assessment' | 'implementation',
  pendingDeleteIds: ReadonlySet<number>
): string {
  const matches = kind === 'assessment' ? isLcaAssessmentDocument : isLcaImplementationDocument;
  return (docs ?? [])
    .filter((doc) => {
      const id = Number(doc.productDocumentId);
      if (Number.isFinite(id) && pendingDeleteIds.has(id)) return false;
      return matches(doc);
    })
    .map((doc) => String(doc.documentOriginalName ?? doc.documentName ?? '').trim())
    .filter(Boolean)
    .join(',');
}

export function resolveLcaSubmitFileNames(
  docs: LifeCycleApproachDocumentLike[] | null | undefined,
  pendingDeleteIds: ReadonlySet<number>,
  newAssessmentFiles: File[],
  newImplementationFiles: File[]
): { assessmentFileName: string; implementationFileName: string } {
  const existingAssessment = collectExistingLcaDocumentFileNames(docs, 'assessment', pendingDeleteIds);
  const existingImplementation = collectExistingLcaDocumentFileNames(docs, 'implementation', pendingDeleteIds);

  return {
    assessmentFileName:
      newAssessmentFiles.length > 0
        ? newAssessmentFiles.map((f) => f.name).join(',')
        : existingAssessment,
    implementationFileName:
      newImplementationFiles.length > 0
        ? newImplementationFiles.map((f) => f.name).join(',')
        : existingImplementation,
  };
}
