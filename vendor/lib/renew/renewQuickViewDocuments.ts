import { buildQuickViewDocumentRows, type QuickViewDocumentRow } from '@/lib/quickViewHelpers';
import {
  buildPaymentFileInputs,
  collectUrnCertificationDocuments,
  mapCertificationDocumentToQuickViewRow,
} from '@/lib/urnCertificationDocuments';
import { pickRenewPaymentFromPayments } from '@/lib/renew/payments';

/** Product tab uploads plus renewal payment proposal/TDS/cheque files for vendor Quick View. */
export function buildRenewVendorQuickViewDocumentRows(
  productDocs: unknown[],
  payments: unknown[] | null | undefined,
  renewalCycleId?: string | null
): QuickViewDocumentRow[] {
  const activeDocs = (Array.isArray(productDocs) ? productDocs : []).filter(
    (entry): entry is Record<string, unknown> => Boolean(entry && typeof entry === 'object')
  );

  const renewPayment = pickRenewPaymentFromPayments(payments, renewalCycleId);
  const paymentFiles = buildPaymentFileInputs(renewPayment ? [renewPayment] : []);

  const certDocs = collectUrnCertificationDocuments(
    [{ all_renew_product_documents: activeDocs }],
    paymentFiles
  );

  const merged = certDocs.map(mapCertificationDocumentToQuickViewRow);
  return buildQuickViewDocumentRows(merged);
}
