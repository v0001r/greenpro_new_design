const OZONE_GWP_DOCUMENT_KEYS = [
  'raw_materials_elimination_of_ozone_depleting_global_warming_substances_documents',
  'raw_materials_elimination_of_ozone_depleting_and_global_warming_substances_documents',
] as const;

/** GET may return one document object or an array — normalize before `.filter` / `.map`. */
export function ozoneGwpDocumentListFromUrn(urnData: unknown): Array<Record<string, unknown>> {
  if (!urnData || typeof urnData !== 'object') return [];
  const record = urnData as Record<string, unknown>;
  for (const key of OZONE_GWP_DOCUMENT_KEYS) {
    const value = record[key];
    if (value == null) continue;
    if (Array.isArray(value)) {
      return value.filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object');
    }
    if (typeof value === 'object') {
      return [value as Record<string, unknown>];
    }
  }
  return [];
}

export function isOzoneGwpSupportingDoc(doc: unknown): boolean {
  if (!doc || typeof doc !== 'object') return false;
  const record = doc as Record<string, unknown>;
  const sub = String(record.documentFormSubsection ?? record.document_form_subsection ?? '')
    .trim()
    .toLowerCase();
  if (!sub) return true;
  return sub === 'supporting_documents';
}

export function ozoneGwpSupportingDocsFromUrn(urnData: unknown): Array<Record<string, unknown>> {
  return ozoneGwpDocumentListFromUrn(urnData).filter(isOzoneGwpSupportingDoc);
}

export function ozoneGwpDocumentLink(doc: Record<string, unknown>): string {
  return String(doc.documentLink ?? doc.document_url ?? doc.link ?? '').trim();
}

export function ozoneGwpDocumentOriginalName(doc: Record<string, unknown>): string {
  return String(
    doc.documentOriginalName ?? doc.originalName ?? doc.name ?? doc.documentName ?? 'Document'
  ).trim();
}
