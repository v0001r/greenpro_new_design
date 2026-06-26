/** Normalize API `documentFormSubsection` values for Product Design uploads. */
export function normalizeProductDesignSubsection(value: unknown): string {
  return String(value ?? '')
    .toLowerCase()
    .trim()
    .replace(/[\s-]+/g, '_');
}

export function isProductDesignEcoVisionDocument(
  doc: { documentFormSubsection?: string; documentForm?: string } | null | undefined
): boolean {
  if (!doc) return false;
  const subsection = normalizeProductDesignSubsection(doc.documentFormSubsection);
  if (!subsection) return false;
  if (subsection.includes('eco') && subsection.includes('vision')) return true;
  return subsection === 'eco_vision_upload' || subsection === 'eco_vision';
}

export function isProductDesignSupportingDocument(
  doc: { documentFormSubsection?: string; documentForm?: string } | null | undefined
): boolean {
  if (!doc) return false;
  const subsection = normalizeProductDesignSubsection(doc.documentFormSubsection);
  if (!subsection) return false;
  if (subsection.includes('supporting')) return true;
  return subsection === 'supporting_documents' || subsection === 'supporting_document';
}

export function countProductDesignDocuments(
  docs: unknown,
  kind: 'eco_vision' | 'supporting'
): number {
  if (!Array.isArray(docs)) return 0;
  const predicate =
    kind === 'eco_vision' ? isProductDesignEcoVisionDocument : isProductDesignSupportingDocument;
  return docs.filter((doc) => predicate(doc as { documentFormSubsection?: string })).length;
}
