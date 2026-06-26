/** Admin rejection remarks when payment proof is rejected (paymentStatus 3). */

export function getAdminPaymentRejectionRemarks(
  payment: Record<string, unknown> | null | undefined
): string {
  if (!payment) return '';
  const raw =
    payment.paymentRejectionRemarks ??
    payment.payment_rejection_remarks ??
    payment.adminPaymentRejectionRemarks ??
    payment.admin_payment_rejection_remarks;
  return typeof raw === 'string' ? raw.trim() : '';
}
