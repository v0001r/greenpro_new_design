'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import SingleSelectDropdown from '@/components/ui/SingleSelectDropdown';
import SingleFileUploadZone from '@/components/ui/SingleFileUploadZone';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useRenewalContext } from '@/context/RenewalContext';
import { getAdminPaymentRejectionRemarks } from '@/lib/paymentRejectionRemarks';
import {
  formatPaymentFileUploadDate,
  paymentFileBasename,
  pickPaymentChequeFilePath,
  pickPaymentProposalFilePath,
  pickPaymentTdsFilePath,
  resolvePaymentFileUrl,
} from '@/lib/paymentFiles';
import { paymentModeLabel } from '@/lib/paymentsList';
import {
  findExistingPaymentByReferenceNo,
  isDuplicatePaymentReferenceMessage,
  PAYMENT_REFERENCE_ALREADY_EXISTS,
} from '@/lib/paymentReferenceValidation';
import {
  canVendorSubmitRenewPaymentProof,
  getPaymentStatusLabel,
  resolveRenewPayment,
  resolveRenewPaymentCycleId,
} from '@/lib/renew/payments';
import { RENEW_URN_STATUS } from '@/lib/renew/urnStatus';
import { paymentService } from '@/services/payment.service';
import { urnDetailsTheme } from '@/components/urn-details/urnDetailsTheme';
import {
  STANDARD_DOCUMENT_ACCEPT_STRING,
  STANDARD_DOCUMENT_UPLOAD_HINT,
  STANDARD_DOCUMENT_USER_MESSAGE,
  getStandardDocumentFileError,
  isStandardDocumentFileAllowed,
} from '@/lib/standardDocumentUpload';

const acceptedFileTypes = STANDARD_DOCUMENT_ACCEPT_STRING;
const MAX_PAYMENT_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const MIN_PAYMENT_REFERENCE_NUMBER_LEN = 3;
const MAX_PAYMENT_REFERENCE_NUMBER_LEN = 50;
const PAYMENT_REFERENCE_NUMBER_PATTERN = /^[A-Za-z0-9]+$/;

const paymentCardClassName = `${urnDetailsTheme.contentCard} min-w-0 overflow-hidden`;
const inputClassName =
  'h-11 w-full rounded-lg border bg-white px-4 text-sm text-gray-900 transition-colors focus:border-[#15803d] focus:outline-none focus:ring-2 focus:ring-[#15803d]/15';
const fileInputClassName =
  'block w-full rounded-lg border bg-white px-3 py-2 text-sm text-gray-700 file:mr-3 file:rounded-lg file:border-0 file:bg-[#E8F5E9] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#15803D] hover:file:bg-[#DCFCE7]';

function formatAmount(value?: number | string): string {
  const n = Number(value);
  if (!Number.isFinite(n)) return '—';
  return n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function pickAmount(row: Record<string, unknown> | null | undefined, keys: string[]): number | undefined {
  if (!row) return undefined;
  for (const key of keys) {
    const n = Number(row[key]);
    if (Number.isFinite(n)) return n;
  }
  return undefined;
}

function pickText(row: Record<string, unknown> | null | undefined, keys: string[], fallback = '—'): string {
  if (!row) return fallback;
  for (const key of keys) {
    const value = String(row[key] ?? '').trim();
    if (value) return value;
  }
  return fallback;
}

const isChequeOrDdFile = isStandardDocumentFileAllowed;
const isAllowedDocumentFile = isStandardDocumentFileAllowed;

function validatePaymentReferenceNumber(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return 'Please enter payment reference number';
  if (!PAYMENT_REFERENCE_NUMBER_PATTERN.test(value)) {
    return 'Transaction Reference Number should contain only letters and numbers.';
  }
  if (value.length < MIN_PAYMENT_REFERENCE_NUMBER_LEN || value.length > MAX_PAYMENT_REFERENCE_NUMBER_LEN) {
    return 'Transaction Reference Number length is invalid.';
  }
  return undefined;
}

function PaymentDetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="grid grid-cols-1 items-start gap-x-2 gap-y-0.5 sm:grid-cols-[minmax(0,11rem)_1fr]">
      <span className="text-sm font-semibold text-gray-900">{label}</span>
      <div className="min-w-0 break-words text-sm text-gray-700">
        <span className="hidden sm:inline text-gray-400">: </span>
        {value}
      </div>
    </div>
  );
}

function PaymentFileRow({
  label,
  filePath,
  uploadDate,
}: {
  label: string;
  filePath?: string;
  uploadDate?: string;
}) {
  if (!filePath) {
    return <PaymentDetailRow label={label} value={<span>No file uploaded</span>} />;
  }
  const href = resolvePaymentFileUrl(filePath);
  const fileName = paymentFileBasename(filePath);
  return (
    <PaymentDetailRow
      label={label}
      value={
        <div className="space-y-1">
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="break-all font-medium text-[#15803d] underline hover:text-[#166534]"
          >
            {fileName}
          </a>
          {uploadDate && uploadDate !== '—' ? (
            <p className="text-xs text-gray-500">Uploaded on {uploadDate}</p>
          ) : null}
        </div>
      }
    />
  );
}

function PaymentLoadingCard({ message }: { message: string }) {
  return (
    <div className={paymentCardClassName}>
      <div className="flex items-center gap-2 py-8 text-sm text-gray-600">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
        {message}
      </div>
    </div>
  );
}

function FormField({
  label,
  required,
  error,
  children,
  className = 'lg:col-span-2',
}: {
  label: string;
  required?: boolean;
  error?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`grid grid-cols-1 items-start gap-3 sm:grid-cols-3 ${className}`}>
      <label className="pt-2.5 text-xs font-semibold uppercase tracking-wide text-gray-600">
        {label}
        {required ? <span className="text-red-500"> *</span> : null}
      </label>
      <div className="sm:col-span-2">
        {children}
        {error ? <p className="mt-1 text-xs text-red-500">{error}</p> : null}
      </div>
    </div>
  );
}

export default function RenewPaymentTab() {
  const {
    urnNo,
    urnStatus,
    renewalCycleId,
    urnDetails,
    quickView,
    refetchAll,
    detailsLoading,
    quickViewLoading,
  } = useRenewalContext();

  const renewPayment = useMemo(
    () => resolveRenewPayment(urnDetails, quickView, renewalCycleId),
    [urnDetails, quickView, renewalCycleId]
  );
  const effectiveRenewalCycleId = useMemo(
    () => resolveRenewPaymentCycleId(renewalCycleId, renewPayment, { urnDetails, quickView }),
    [renewalCycleId, renewPayment, urnDetails, quickView]
  );
  const renewPaymentRow = renewPayment as Record<string, unknown> | null;

  const [paymentModeUI, setPaymentModeUI] = useState<'cheque_or_dd' | 'neft_or_rtgs' | ''>('');
  const [paymentChequeDate, setPaymentChequeDate] = useState('');
  const [paymentReferenceNo, setPaymentReferenceNo] = useState('');
  const [chequeOrDdImage, setChequeOrDdImage] = useState<File | null>(null);
  const [tdsFile, setTdsFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [paymentErrors, setPaymentErrors] = useState<Record<string, string | undefined>>({});

  const paymentLoading =
    (urnDetails === null && quickView === null && (detailsLoading || quickViewLoading)) || isSubmitting;
  const paymentStatus = Number(renewPaymentRow?.paymentStatus ?? renewPaymentRow?.payment_status ?? 0);
  const canSubmitDetails = canVendorSubmitRenewPaymentProof(renewPayment);
  const adminRejectionRemarks = renewPayment ? getAdminPaymentRejectionRemarks(renewPayment) : null;
  const fileUploadDate = formatPaymentFileUploadDate(renewPaymentRow);
  const tdsFilePath = pickPaymentTdsFilePath(renewPaymentRow);
  const chequeFilePath = pickPaymentChequeFilePath(renewPaymentRow);
  const proposalFilePath = pickPaymentProposalFilePath(renewPaymentRow);

  const feeRows = [
    { label: 'Quoted Amount', value: formatAmount(pickAmount(renewPaymentRow, ['quoteAmount', 'quotedAmount', 'quote_amount', 'quoted_amount'])) },
    { label: 'GST Amount', value: formatAmount(pickAmount(renewPaymentRow, ['quoteGstAmount', 'quote_gst_amount'])) },
    { label: 'TDS Amount', value: formatAmount(pickAmount(renewPaymentRow, ['quoteTdsAmount', 'quote_tds_amount'])) },
    { label: 'Total Amount', value: formatAmount(pickAmount(renewPaymentRow, ['quoteTotal', 'totalAmount', 'quote_total', 'total_amount'])) },
  ];

  const validate = () => {
    const errors: Record<string, string | undefined> = {};
    if (!renewPayment) {
      errors.form = 'No renewal payment record found for this URN';
      return errors;
    }
    if (!paymentModeUI) errors.mode = 'Please select a valid payment mode';
    const referenceNoError = validatePaymentReferenceNumber(paymentReferenceNo);
    if (referenceNoError) errors.referenceNo = referenceNoError;
    if (paymentModeUI === 'cheque_or_dd') {
      if (!paymentChequeDate) errors.chequeDate = 'Please select payment date';
      if (!chequeOrDdImage) errors.chequeImage = 'Please upload cheque or DD image';
      if (chequeOrDdImage && !isChequeOrDdFile(chequeOrDdImage)) {
        errors.chequeImage = STANDARD_DOCUMENT_USER_MESSAGE;
      }
    }
    if (paymentChequeDate) {
      const selected = new Date(paymentChequeDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (Number.isNaN(selected.getTime())) errors.chequeDate = 'Please select a valid payment date';
      if (selected > today) errors.chequeDate = 'Payment date cannot be in the future';
    }
    if (chequeOrDdImage && chequeOrDdImage.size > MAX_PAYMENT_FILE_SIZE_BYTES) {
      errors.chequeImage = 'Cheque or DD file must be less than 5MB';
    }
    if (!tdsFile) {
      errors.tdsFile = 'TDS File is required.';
    } else {
      if (!isAllowedDocumentFile(tdsFile)) errors.tdsFile = STANDARD_DOCUMENT_USER_MESSAGE;
      if (tdsFile.size > MAX_PAYMENT_FILE_SIZE_BYTES) errors.tdsFile = 'TDS File must be less than 5MB';
    }
    return errors;
  };

  const handleSubmitPayment = async () => {
    if (!canSubmitDetails) {
      toast.error('Renewal payment cannot be submitted in the current status.');
      return;
    }
    const errors = validate();
    setPaymentErrors(errors);
    if (Object.keys(errors).length > 0) {
      toast.error(errors.form || 'Please fix the highlighted payment fields');
      return;
    }
    if (!renewPayment) return;
    if (!effectiveRenewalCycleId) {
      toast.error(
        'Renewal cycle is not loaded. Refresh the page or ask admin to confirm the renewal fee was created for this cycle.'
      );
      return;
    }

    const trimmedReference = paymentReferenceNo.trim();
    try {
      const existing = await findExistingPaymentByReferenceNo(trimmedReference, urnNo);
      if (existing) {
        setPaymentErrors((prev) => ({ ...prev, referenceNo: PAYMENT_REFERENCE_ALREADY_EXISTS }));
        toast.error(PAYMENT_REFERENCE_ALREADY_EXISTS);
        return;
      }
    } catch {
      /* proceed — server remains source of truth */
    }

    try {
      setIsSubmitting(true);
      const payload: Record<string, unknown> = {
        urnNo,
        renewalCycleId: effectiveRenewalCycleId,
        quoteAmount: pickAmount(renewPaymentRow, ['quoteAmount', 'quotedAmount', 'quote_amount', 'quoted_amount']),
        quoteGstAmount: pickAmount(renewPaymentRow, ['quoteGstAmount', 'quote_gst_amount']),
        quoteTdsAmount: pickAmount(renewPaymentRow, ['quoteTdsAmount', 'quote_tds_amount']),
        quoteTotal: pickAmount(renewPaymentRow, ['quoteTotal', 'totalAmount', 'quote_total', 'total_amount']),
        paymentType: 'renew',
        paymentMode: paymentModeUI,
        paymentReferenceNo: trimmedReference,
        paymentStatus: 1,
        urnStatus: Math.max(Number(urnStatus), RENEW_URN_STATUS.PAYMENT_SUBMITTED),
      };
      if (paymentModeUI === 'cheque_or_dd' && paymentChequeDate) {
        payload.paymentChequeDate = new Date(paymentChequeDate).toISOString();
      }
      if (chequeOrDdImage) payload.cheque_or_dd_file = chequeOrDdImage;
      if (tdsFile) payload.tds_file = tdsFile;

      await paymentService.updatePayment(urnNo, payload as never);
      toast.success('Renewal payment details submitted successfully');
      await refetchAll();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } }; message?: string };
      const message = err.response?.data?.message || err.message || 'Failed to submit renewal payment';
      if (isDuplicatePaymentReferenceMessage(message)) {
        setPaymentErrors((prev) => ({ ...prev, referenceNo: PAYMENT_REFERENCE_ALREADY_EXISTS }));
      }
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (paymentLoading || isSubmitting) {
    return (
      <PaymentLoadingCard
        message={isSubmitting ? 'Submitting payment details…' : 'Loading renewal payment…'}
      />
    );
  }

  if (!renewPayment) {
    return (
      <div className={`${paymentCardClassName} border-amber-200 bg-amber-50/80 text-sm text-amber-900`}>
        <h3 className="text-lg font-semibold text-gray-900">Renewal Fee</h3>
        <p className="mt-2 max-w-2xl leading-6">
          Admin will create the renewal fee on the Payment tab; you can then submit payment proof here.
        </p>
      </div>
    );
  }

  if (paymentStatus === 1 || paymentStatus === 2) {
    return (
      <div className="space-y-4">
        <div className={paymentCardClassName}>
          <h3 className="text-lg font-semibold text-gray-900">Renewal Fee</h3>
          <p className="mt-1 text-sm text-gray-600">
            Your renewal payment details have been submitted. Review the summary below.
          </p>
          <div className="mt-5 space-y-3 border-t border-gray-100 pt-5">
            {feeRows.map((row) => (
              <PaymentDetailRow key={row.label} label={row.label} value={row.value} />
            ))}
            <PaymentDetailRow
              label="Payment Mode"
              value={paymentModeLabel(pickText(renewPaymentRow, ['paymentMode', 'payment_mode'], ''))}
            />
            <PaymentDetailRow
              label="Reference No"
              value={pickText(renewPaymentRow, ['paymentReferenceNo', 'payment_reference_no'], 'N/A')}
            />
            <PaymentDetailRow
              label="Status"
              value={
                <StatusBadge variant={paymentStatus === 2 ? 'success' : 'warning'}>
                  {getPaymentStatusLabel(paymentStatus)}
                </StatusBadge>
              }
            />
            <PaymentFileRow label="TDS File" filePath={tdsFilePath} uploadDate={fileUploadDate} />
            {proposalFilePath ? (
              <PaymentFileRow label="Proposal File" filePath={proposalFilePath} uploadDate={fileUploadDate} />
            ) : null}
            {chequeFilePath ? (
              <PaymentFileRow label="Cheque / DD File" filePath={chequeFilePath} uploadDate={fileUploadDate} />
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {paymentStatus === 3 ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <p className="font-semibold">Payment was rejected by admin. Please submit payment details again.</p>
          {adminRejectionRemarks ? (
            <p className="mt-2 text-xs leading-5">Admin remarks: {adminRejectionRemarks}</p>
          ) : null}
        </div>
      ) : null}

      <div className={`${paymentCardClassName} border-[#15803d]/10`}>
        <h3 className="text-lg font-semibold text-gray-900">Renewal Fee Summary</h3>
        <p className="mt-1 text-sm text-gray-600">Review the fee breakup before submitting payment proof.</p>
        <div className="mt-5 space-y-3 border-t border-gray-100 pt-5">
          {feeRows.map((row) => (
            <PaymentDetailRow key={row.label} label={row.label} value={row.value} />
          ))}
        </div>
      </div>

      <div className={paymentCardClassName}>
        <h3 className="text-lg font-semibold text-gray-900">Submit Payment Proof</h3>
        <p className="mt-1 text-sm text-gray-600">
          Enter payment details exactly as they appear on your bank reference or cheque/DD proof.
        </p>

        <div className="mt-5 space-y-4 border-t border-gray-100 pt-5">
          <FormField label="Payment Mode" required error={paymentErrors.mode}>
            <SingleSelectDropdown
              size="md"
              label=""
              value={paymentModeUI}
              onChange={(v) => {
                setPaymentModeUI(v as typeof paymentModeUI);
                setPaymentErrors((prev) => ({ ...prev, mode: undefined }));
              }}
              options={[
                { value: '', label: 'Select Option' },
                { value: 'cheque_or_dd', label: 'Cheque Or DD' },
                { value: 'neft_or_rtgs', label: 'NEFT Or RTGS' },
              ]}
              className={`w-full [&>button]:h-11 [&>button]:rounded-lg [&>button]:px-4 [&>button]:text-sm ${
                paymentErrors.mode ? '[&>button]:border-red-500' : '[&>button]:border-gray-200'
              }`}
            />
          </FormField>

          {(paymentModeUI === 'cheque_or_dd' || paymentModeUI === 'neft_or_rtgs') && (
            <FormField label="Payment Reference Number" required error={paymentErrors.referenceNo}>
              <input
                type="text"
                value={paymentReferenceNo}
                placeholder="Enter your transaction no"
                onChange={(e) => {
                  const nextValue = e.target.value;
                  setPaymentReferenceNo(nextValue);
                  setPaymentErrors((prev) => ({
                    ...prev,
                    referenceNo: validatePaymentReferenceNumber(nextValue),
                  }));
                }}
                className={`${inputClassName} ${paymentErrors.referenceNo ? 'border-red-500' : 'border-gray-200'}`}
              />
            </FormField>
          )}

          {paymentModeUI === 'cheque_or_dd' ? (
            <>
              <FormField label="Payment Date" required error={paymentErrors.chequeDate}>
                <input
                  type="date"
                  value={paymentChequeDate}
                  onChange={(e) => {
                    setPaymentChequeDate(e.target.value);
                    setPaymentErrors((prev) => ({ ...prev, chequeDate: undefined }));
                  }}
                  className={`${inputClassName} ${paymentErrors.chequeDate ? 'border-red-500' : 'border-gray-200'}`}
                />
              </FormField>
              <FormField label="Cheque or DD Image" required>
                <SingleFileUploadZone
                  hint={`${STANDARD_DOCUMENT_UPLOAD_HINT} Max 5MB.`}
                  accept={STANDARD_DOCUMENT_ACCEPT_STRING}
                  value={chequeOrDdImage}
                  onChange={(file) => {
                    setChequeOrDdImage(file);
                    if (!file) {
                      setPaymentErrors((prev) => ({ ...prev, chequeImage: undefined }));
                      return;
                    }
                    const typeError = getStandardDocumentFileError(file);
                    const sizeError =
                      file.size > MAX_PAYMENT_FILE_SIZE_BYTES
                        ? 'Cheque or DD file must be less than 5MB'
                        : undefined;
                    setPaymentErrors((prev) => ({
                      ...prev,
                      chequeImage: typeError ?? sizeError,
                    }));
                  }}
                  error={paymentErrors.chequeImage}
                />
              </FormField>
            </>
          ) : null}

          <FormField label="TDS File" required>
            <SingleFileUploadZone
              hint={`${STANDARD_DOCUMENT_USER_MESSAGE} Max 5MB.`}
              accept={acceptedFileTypes}
              value={tdsFile}
              onChange={(file) => {
                setTdsFile(file);
                if (!file) {
                  setPaymentErrors((prev) => ({ ...prev, tdsFile: undefined }));
                  return;
                }
                const typeError = getStandardDocumentFileError(file);
                const sizeError =
                  file.size > MAX_PAYMENT_FILE_SIZE_BYTES ? 'TDS File must be less than 5MB' : undefined;
                setPaymentErrors((prev) => ({
                  ...prev,
                  tdsFile: typeError ?? sizeError,
                }));
              }}
              error={paymentErrors.tdsFile}
            />
          </FormField>

          <div className="flex flex-col gap-3 border-t border-gray-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-5 text-gray-500">
              Review all details before submitting. Payment proof will be sent for admin verification.
            </p>
            <button
              type="button"
              disabled={isSubmitting || !canSubmitDetails}
              onClick={() => void handleSubmitPayment()}
              className="inline-flex h-11 shrink-0 items-center justify-center rounded-lg bg-[#15803d] px-6 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#166534] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? 'Submitting…' : 'Submit payment proof'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
