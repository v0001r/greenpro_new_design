import type { DocumentStreamContext } from '@/lib/documentStream';

export function buildRenewDocumentStreamQuery(
  doc: {
    productDocumentId: number;
    documentForm: string;
    documentFormSubsection?: string;
  },
  ctx: { urnNo: string; renewalCycleId?: string | null },
  options?: { singleSlotSubsection?: boolean }
): DocumentStreamContext & {
  sectionKey: string;
  subsectionKey?: string;
  slotKey: string;
} {
  const sectionKey = doc.documentForm.trim();
  const subsection = doc.documentFormSubsection?.trim();
  const useSubsectionSlot = options?.singleSlotSubsection === true;
  return {
    urnNo: ctx.urnNo,
    processType: 'renewal',
    renewalCycleId: ctx.renewalCycleId ?? undefined,
    sectionKey,
    subsectionKey: subsection || undefined,
    slotKey: useSubsectionSlot ? subsection || 'default' : String(doc.productDocumentId),
  };
}
