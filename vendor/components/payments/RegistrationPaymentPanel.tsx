'use client';

import type { ReactNode } from 'react';
import SingleSelectDropdown from '@/components/ui/SingleSelectDropdown';
import SingleFileUploadZone from '@/components/ui/SingleFileUploadZone';
import {
  canVendorReviewProposal,
  resolveVendorProposalApprovalStatus,
  shouldShowVendorPaymentHistory,
  shouldShowVendorPaymentSubmissionForm,
  vendorProposalApprovalLabel,
  type PaymentWithProposalApproval,
} from '@/lib/paymentProposalApproval';
import { getAdminPaymentRejectionRemarks } from '@/lib/paymentRejectionRemarks';
import {
  PAYMENT_CHEQUE_FILE_ACCEPT,
  PAYMENT_TDS_FILE_ACCEPT,
  paymentFileSizeHint,
  validateChequeFile,
  validateTdsFile,
} from '@/lib/paymentFileUpload';

function RequiredMark() {
  return <span className="ml-0.5 text-red-500">*</span>;
}

type RegistrationPaymentPanelProps = {
  registrationPayment: PaymentWithProposalApproval & Record<string, unknown>;
  formatAmount: (value?: number | string) => string;
  getPaymentFileUrl: (path?: string) => string;
  fileNameFromPath: (path?: string) => string;
  getPaymentStatusLabel: (status?: number) => string;
  getPaymentModeLabel: (mode?: string) => string;
  getPaymentTdsFilePath: (payment: Record<string, unknown>) => string | undefined;
  isSubmittingProposalApproval: boolean;
  isSubmittingPayment: boolean;
  onApproveProposal: () => void;
  onRejectProposal: () => void;
  paymentModeUI: '' | 'cheque_or_dd' | 'neft_or_rtgs';
  setPaymentModeUI: (v: '' | 'cheque_or_dd' | 'neft_or_rtgs') => void;
  paymentChequeDate: string;
  setPaymentChequeDate: (v: string) => void;
  paymentReferenceNo: string;
  setPaymentReferenceNo: (v: string) => void;
  chequeOrDdImage: File | null;
  setChequeOrDdImage: (f: File | null) => void;
  tdsFile: File | null;
  setTdsFile: (f: File | null) => void;
  onSubmitPayment: () => void;
  onChequeImageError: (message: string) => void;
  onTdsFileError: (message: string) => void;
  paymentErrors: {
    mode?: string;
    chequeDate?: string;
    referenceNo?: string;
    chequeImage?: string;
    tdsFile?: string;
  };
};

export default function RegistrationPaymentPanel({
  registrationPayment,
  formatAmount,
  getPaymentFileUrl,
  fileNameFromPath,
  getPaymentStatusLabel,
  getPaymentModeLabel,
  getPaymentTdsFilePath,
  isSubmittingProposalApproval,
  isSubmittingPayment,
  onApproveProposal,
  onRejectProposal,
  paymentModeUI,
  setPaymentModeUI,
  paymentChequeDate,
  setPaymentChequeDate,
  paymentReferenceNo,
  setPaymentReferenceNo,
  chequeOrDdImage,
  setChequeOrDdImage,
  tdsFile,
  setTdsFile,
  onSubmitPayment,
  onChequeImageError,
  onTdsFileError,
  paymentErrors,
}: RegistrationPaymentPanelProps) {
  const paymentStatus = Number(registrationPayment.paymentStatus ?? 0);
  const proposalApproval = resolveVendorProposalApprovalStatus(registrationPayment);
  const showPaymentHistory = shouldShowVendorPaymentHistory(registrationPayment);
  const showPaymentForm = shouldShowVendorPaymentSubmissionForm(registrationPayment);
  const canReviewProposal = canVendorReviewProposal(registrationPayment);
  const paymentFormLocked = isSubmittingPayment;
  const proposalActionsLocked = isSubmittingProposalApproval || !canReviewProposal;
  const proposalRejectionRemarks =
    registrationPayment.proposalRejectionRemarks ??
    registrationPayment.proposal_rejection_remarks;
  const adminPaymentRejectionRemarks = getAdminPaymentRejectionRemarks(registrationPayment);
  const isResubmitAfterAdminRejection = paymentStatus === 3 && proposalApproval === 'approved';

  const proposalLink = registrationPayment.proposalFile ? (
    <a
      className="inline-block max-w-full truncate text-sm text-primary-600 underline hover:text-primary-700"
      href={getPaymentFileUrl(String(registrationPayment.proposalFile))}
      target="_blank"
      rel="noreferrer"
      title={fileNameFromPath(String(registrationPayment.proposalFile))}
    >
      {fileNameFromPath(String(registrationPayment.proposalFile))}
    </a>
  ) : (
    <span className="text-sm">N/A</span>
  );

  const renderPaymentFileLink = (path?: string) => {
    const trimmed = String(path ?? '').trim();
    if (!trimmed) {
      return <span>No File Uploaded!</span>;
    }
    const href = getPaymentFileUrl(trimmed);
    const label = fileNameFromPath(trimmed);
    if (!href) {
      return <span className="break-all">{label}</span>;
    }
    return (
      <a
        className="inline-block max-w-full truncate text-primary-600 underline hover:text-primary-700"
        href={href}
        target="_blank"
        rel="noreferrer"
        title={label}
      >
        {label}
      </a>
    );
  };

  if (showPaymentHistory) {
    const paymentModeLabel = getPaymentModeLabel(String(registrationPayment.paymentMode ?? ''));
    const referenceNo = String(registrationPayment.paymentReferenceNo ?? '').trim();
    const tdsPath = getPaymentTdsFilePath(registrationPayment);

    return (
      <div>
        <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <p className="font-semibold">
            {paymentStatus === 2 ? 'Payment verified' : 'Payment proof submitted'}
          </p>
          <p className="mt-1 text-xs">
            {paymentStatus === 2
              ? 'Registration fee payment is approved. Details below are read-only.'
              : 'Your payment details were submitted and are awaiting admin verification. Fields are locked.'}
          </p>
        </div>
        <div className="text-base font-semibold text-gray-900 mb-4">Registration Fee</div>
        <div className="space-y-3 text-sm text-gray-700">
          {[
            {
              label: 'Proposal File Details',
              value: registrationPayment.proposalFile ? (
                <a
                  className="inline-block max-w-full truncate text-primary-600 underline hover:text-primary-700"
                  href={getPaymentFileUrl(String(registrationPayment.proposalFile))}
                  target="_blank"
                  rel="noreferrer"
                  title={fileNameFromPath(String(registrationPayment.proposalFile))}
                >
                  {fileNameFromPath(String(registrationPayment.proposalFile))}
                </a>
              ) : (
                'No File Uploaded!'
              ),
            },
            { label: 'Quoted Amount', value: formatAmount(registrationPayment.quoteAmount as number) },
            { label: 'GST Amount', value: formatAmount(registrationPayment.quoteGstAmount as number) },
            { label: 'TDS Amount', value: formatAmount(registrationPayment.quoteTdsAmount as number) },
            { label: 'Total Amount', value: formatAmount(registrationPayment.quoteTotal as number) },
            {
              label: 'Status',
              value: (
                <span
                  className={`inline-flex items-center px-3 py-1 rounded-full text-[11px] font-semibold ${
                    paymentStatus === 2 ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-800'
                  }`}
                >
                  {getPaymentStatusLabel(paymentStatus)}
                </span>
              ),
            },
            {
              label: 'Proposal review',
              value: vendorProposalApprovalLabel(proposalApproval),
            },
            ...(paymentModeLabel
              ? [{ label: 'Payment Mode', value: paymentModeLabel }]
              : []),
            ...(referenceNo ? [{ label: 'Reference No', value: referenceNo }] : []),
            ...(tdsPath
              ? [
                  {
                    label: 'TDS File',
                    value: renderPaymentFileLink(tdsPath),
                  },
                ]
              : []),
          ].map((row) => (
            <div key={row.label} className="grid grid-cols-[150px_16px_minmax(0,1fr)] gap-2 items-start sm:grid-cols-[180px_16px_minmax(0,1fr)]">
              <div className="text-sm font-semibold text-gray-700">{row.label}</div>
              <div className="text-sm text-gray-400">:</div>
              <div className="min-w-0 text-sm text-gray-700">
                {typeof row.value === 'string' ? (
                  <span className="block truncate" title={row.value}>
                    {row.value}
                  </span>
                ) : (
                  row.value as ReactNode
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      {isResubmitAfterAdminRejection ? (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <p className="font-semibold">Payment status: REJECTED by admin. Please submit payment details again.</p>
          {adminPaymentRejectionRemarks ? (
            <p className="mt-2 text-xs font-normal">
              <span className="font-semibold">Admin remarks:</span> {adminPaymentRejectionRemarks}
            </p>
          ) : null}
        </div>
      ) : null}

      {proposalApproval === 'pending' || proposalApproval === 'rejected' ? (
      <fieldset disabled={proposalActionsLocked} className="min-w-0 border-0 p-0 m-0">
      <div className="rounded-lg border border-gray-200 bg-gray-50/80 p-4">
        <div className="text-sm font-semibold text-gray-900">Review registration fee proposal</div>
        <p className="mt-1 text-xs text-gray-600">
          Approve the proposal document to view fee breakdown and submit your payment details.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-gray-600 uppercase">Proposal document:</span>
          {proposalLink}
        </div>
        <div className="mt-2 text-xs font-medium text-gray-500">
          Status: {vendorProposalApprovalLabel(proposalApproval)}
        </div>

        {proposalApproval === 'pending' ? (
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={proposalActionsLocked}
              onClick={onApproveProposal}
              className="inline-flex h-10 items-center justify-center rounded-lg border border-green-300 bg-white px-5 text-sm font-semibold text-green-700 hover:bg-green-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmittingProposalApproval ? 'Processing...' : 'Approve proposal'}
            </button>
            <button
              type="button"
              disabled={proposalActionsLocked}
              onClick={onRejectProposal}
              className="inline-flex h-10 items-center justify-center rounded-lg border border-red-300 bg-white px-5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Reject proposal
            </button>
          </div>
        ) : null}

        {proposalApproval === 'rejected' ? (
          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <p className="font-semibold">You rejected this proposal.</p>
            {proposalRejectionRemarks ? <p className="mt-1 text-xs">{String(proposalRejectionRemarks)}</p> : null}
            <p className="mt-2 text-xs">Admin will upload a revised proposal document. You will be notified to review again.</p>
          </div>
        ) : null}
      </div>
      </fieldset>
      ) : null}

      {showPaymentForm ? (
        <>
          {isResubmitAfterAdminRejection ? (
            <div className="mb-4">
              <div className="text-base font-semibold text-gray-900">Resubmit registration payment</div>
              <p className="mt-1 text-sm text-gray-600">
                Enter your updated payment details below. Previous rejected values are not shown.
              </p>
            </div>
          ) : (
            <div className="mt-6 rounded-lg border border-[#15803D]/20 bg-[#F0FDF4] px-4 py-3 text-sm text-[#166534]">
              <p className="font-semibold">Submit registration payment proof</p>
              <p className="mt-1 text-xs">Complete the fields below and click Submit. After submission, payment details are locked.</p>
            </div>
          )}
          <div className="mt-6 space-y-3 text-gray-700">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-2">
              <div className="flex justify-between gap-4">
                <span className="text-xs font-semibold text-gray-600 uppercase">QUOTED AMOUNT :</span>
                <span className="text-sm">{formatAmount(registrationPayment.quoteAmount as number)}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-xs font-semibold text-gray-600 uppercase">GST AMOUNT :</span>
                <span className="text-sm">{formatAmount(registrationPayment.quoteGstAmount as number)}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-xs font-semibold text-gray-600 uppercase">TDS AMOUNT :</span>
                <span className="text-sm">{formatAmount(registrationPayment.quoteTdsAmount as number)}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-xs font-semibold text-gray-600 uppercase">TOTAL AMOUNT :</span>
                <span className="text-sm">{formatAmount(registrationPayment.quoteTotal as number)}</span>
              </div>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            <fieldset disabled={paymentFormLocked} className="min-w-0 space-y-4 border-0 p-0 m-0">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
              <label className="text-xs font-semibold text-gray-600 uppercase">
                PAYMENT MODE
                <RequiredMark />
              </label>
              <div className="sm:col-span-2">
                <SingleSelectDropdown
                  size="md"
                  label=""
                  value={paymentModeUI}
                  onChange={(v) => setPaymentModeUI(v as '' | 'cheque_or_dd' | 'neft_or_rtgs')}
                  disabled={paymentFormLocked}
                  options={[
                    { value: '', label: 'Select Option' },
                    { value: 'cheque_or_dd', label: 'Cheque Or DD' },
                    { value: 'neft_or_rtgs', label: 'NEFT Or RTGS' },
                  ]}
                  className={`w-full min-w-0 [&>button]:h-11 [&>button]:rounded-lg [&>button]:px-4 [&>button]:text-sm [&>button]:text-gray-900 [&>button]:focus:ring-2 [&>button]:focus:ring-[#15803D]/20 [&>button]:focus:border-[#15803D] ${
                    paymentErrors.mode ? '[&>button]:border-red-500' : '[&>button]:border-gray-200'
                  }`}
                  dropdownMinWidth="min-w-0"
                />
                {paymentErrors.mode ? <p className="mt-1 text-xs text-red-500">{paymentErrors.mode}</p> : null}
              </div>
            </div>

            {paymentModeUI === 'cheque_or_dd' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                  <label className="text-xs font-semibold text-gray-600 uppercase">
                    PAYMENT DATE
                    <RequiredMark />
                  </label>
                  <div className="sm:col-span-2">
                    <input
                      type="date"
                      value={paymentChequeDate}
                      onChange={(e) => setPaymentChequeDate(e.target.value)}
                      className={`w-full h-11 rounded-lg border bg-white px-4 text-sm text-gray-900 transition-colors focus:outline-none focus:ring-2 focus:ring-[#15803D]/20 focus:border-[#15803D] ${
                        paymentErrors.chequeDate ? 'border-red-500' : 'border-gray-200'
                      }`}
                    />
                    {paymentErrors.chequeDate ? (
                      <p className="mt-1 text-xs text-red-500">{paymentErrors.chequeDate}</p>
                    ) : null}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                  <label className="text-xs font-semibold text-gray-600 uppercase">
                    PAYMENT REFERENCE NUMBER
                    <RequiredMark />
                  </label>
                  <div className="sm:col-span-2">
                    <input
                      type="text"
                      value={paymentReferenceNo}
                      onChange={(e) => setPaymentReferenceNo(e.target.value)}
                      placeholder="Enter your transaction no"
                      className={`w-full h-11 rounded-lg border bg-white px-4 text-sm text-gray-900 transition-colors focus:outline-none focus:ring-2 focus:ring-[#15803D]/20 focus:border-[#15803D] ${
                        paymentErrors.referenceNo ? 'border-red-500' : 'border-gray-200'
                      }`}
                    />
                    {paymentErrors.referenceNo ? (
                      <p className="mt-1 text-xs text-red-500">{paymentErrors.referenceNo}</p>
                    ) : null}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                  <label className="text-xs font-semibold text-gray-600 uppercase">
                    CHEQUE OR DD IMAGE
                    <RequiredMark />
                  </label>
                  <div className="sm:col-span-2">
                    <SingleFileUploadZone
                      hint={paymentFileSizeHint()}
                      accept={PAYMENT_CHEQUE_FILE_ACCEPT}
                      value={chequeOrDdImage}
                      onChange={(file) => {
                        if (!file) {
                          setChequeOrDdImage(null);
                          return;
                        }
                        setChequeOrDdImage(file);
                      }}
                      error={paymentErrors.chequeImage}
                      validateFile={(file) => {
                        const validationError = validateChequeFile(file);
                        if (validationError) onChequeImageError(validationError);
                        return validationError ?? null;
                      }}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                  <label className="text-xs font-semibold text-gray-600 uppercase">TDS FILE :</label>
                  <div className="sm:col-span-2">
                    <SingleFileUploadZone
                      hint={paymentFileSizeHint()}
                      accept={PAYMENT_TDS_FILE_ACCEPT}
                      value={tdsFile}
                      onChange={(file) => setTdsFile(file)}
                      error={paymentErrors.tdsFile}
                      validateFile={(file) => {
                        const validationError = validateTdsFile(file);
                        if (validationError) onTdsFileError(validationError);
                        return validationError ?? null;
                      }}
                    />
                  </div>
                </div>
              </>
            )}

            {paymentModeUI === 'neft_or_rtgs' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                  <label className="text-xs font-semibold text-gray-600 uppercase">
                    PAYMENT REFERENCE NUMBER
                    <RequiredMark />
                  </label>
                  <div className="sm:col-span-2">
                    <input
                      type="text"
                      value={paymentReferenceNo}
                      onChange={(e) => setPaymentReferenceNo(e.target.value)}
                      placeholder="Enter your transaction no"
                      className={`w-full h-11 rounded-lg border bg-white px-4 text-sm text-gray-900 transition-colors focus:outline-none focus:ring-2 focus:ring-[#15803D]/20 focus:border-[#15803D] ${
                        paymentErrors.referenceNo ? 'border-red-500' : 'border-gray-200'
                      }`}
                    />
                    {paymentErrors.referenceNo ? (
                      <p className="mt-1 text-xs text-red-500">{paymentErrors.referenceNo}</p>
                    ) : null}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                  <label className="text-xs font-semibold text-gray-600 uppercase">TDS FILE :</label>
                  <div className="sm:col-span-2">
                    <SingleFileUploadZone
                      hint={paymentFileSizeHint()}
                      accept={PAYMENT_TDS_FILE_ACCEPT}
                      value={tdsFile}
                      onChange={(file) => setTdsFile(file)}
                      error={paymentErrors.tdsFile}
                      validateFile={(file) => {
                        const validationError = validateTdsFile(file);
                        if (validationError) onTdsFileError(validationError);
                        return validationError ?? null;
                      }}
                    />
                  </div>
                </div>
              </>
            )}

            <div className="pt-2 flex justify-center">
              <button
                type="button"
                disabled={paymentFormLocked}
                onClick={onSubmitPayment}
                className="h-10 inline-flex items-center justify-center rounded-lg bg-[#15803D] px-8 text-sm font-medium text-white transition-colors hover:bg-[#166534] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmittingPayment ? 'Submitting...' : isResubmitAfterAdminRejection ? 'Resubmit payment' : 'Submit'}
              </button>
            </div>
            </fieldset>
          </div>
        </>
      ) : null}
    </div>
  );
}
