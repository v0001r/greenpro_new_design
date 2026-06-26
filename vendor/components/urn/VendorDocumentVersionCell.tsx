'use client';

import { useMemo } from 'react';
import { DocumentVersionHistory } from '@/components/urn/DocumentVersionHistory';
import { useDocumentStreamContext } from '@/context/DocumentStreamContext';
import {
  buildStreamQueryForCertificationDoc,
  isSingleSlotDocumentSection,
  type DocumentStreamQuery,
} from '@/lib/documentStream';
import { resolveUrnDocumentUrl } from '@/lib/urnDocumentUrl';

type VendorDocumentVersionCellProps = {
  doc: Record<string, unknown>;
  /** Live section key used for delete API when documentForm is missing. */
  sectionKey: string;
  singleSlotSubsection?: boolean;
  className?: string;
};

export function VendorDocumentVersionCell({
  doc,
  sectionKey,
  singleSlotSubsection,
  className,
}: VendorDocumentVersionCellProps) {
  const ctx = useDocumentStreamContext();

  const streamQuery = useMemo((): DocumentStreamQuery | null => {
    if (!ctx?.urnNo) return null;
    const resolvedSection = String(doc.documentForm || doc.document_form || sectionKey);
    return buildStreamQueryForCertificationDoc(doc, ctx, {
      sectionKey: resolvedSection,
      singleSlotSubsection: singleSlotSubsection ?? isSingleSlotDocumentSection(sectionKey),
    });
  }, [ctx, doc, sectionKey, singleSlotSubsection]);

  return (
    <DocumentVersionHistory
      streamQuery={streamQuery}
      resolveFileUrl={resolveUrnDocumentUrl}
      className={className}
      observeVisibility
    />
  );
}
