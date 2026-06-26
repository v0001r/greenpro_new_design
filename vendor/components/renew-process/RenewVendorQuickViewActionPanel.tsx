'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { getRenewFlowStatusLabel } from '@/lib/renew/renewFlowStatus';

type RenewVendorQuickViewActionPanelProps = {
  urnStatus: number;
  paymentTabHref: string;
  showSubmitForReview?: boolean;
  canSubmitForReview?: boolean;
  isSubmittingReview?: boolean;
  onSubmitForReview?: () => void;
};

export default function RenewVendorQuickViewActionPanel({
  urnStatus,
  paymentTabHref,
  showSubmitForReview = false,
  canSubmitForReview = false,
  isSubmittingReview = false,
  onSubmitForReview,
}: RenewVendorQuickViewActionPanelProps) {
  let badge = getRenewFlowStatusLabel(urnStatus);
  let description: ReactNode = null;
  let primaryAction: ReactNode = null;

  if (showSubmitForReview) {
    badge = 'Submit process for review';
    description = canSubmitForReview ? (
      <>
        All renewal process tabs through <strong>Innovation</strong> are saved. Submit this URN for admin review when
        you are ready.
      </>
    ) : (
      <>
        Save every renewal process tab through <strong>Innovation</strong> before you can submit for review.
      </>
    );
    primaryAction = (
      <button
        type="button"
        disabled={!canSubmitForReview || isSubmittingReview}
        onClick={onSubmitForReview}
        className="inline-flex min-w-[200px] items-center justify-center rounded-lg bg-[#15803d] px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#166534] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isSubmittingReview ? 'Submitting...' : 'Submit for review'}
      </button>
    );
  } else if (urnStatus === 12) {
    badge = 'Submit renewal payment';
    description = (
      <>
        Open the <strong>Payment</strong> tab to submit renewal payment proof and supporting files.
      </>
    );
    primaryAction = (
      <Link
        href={paymentTabHref}
        className="inline-flex min-w-[200px] items-center justify-center rounded-lg bg-[#15803d] px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#166534]"
      >
        Submit payment proof
      </Link>
    );
  } else if (urnStatus === 13) {
    badge = 'Payment verification pending';
    description = (
      <>
        Your renewal payment proof was submitted. Admin will verify it; check the <strong>Payment</strong> tab for
        status updates.
      </>
    );
    primaryAction = (
      <Link
        href={paymentTabHref}
        className="inline-flex min-w-[160px] items-center justify-center rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-800 transition-colors hover:bg-gray-50"
      >
        View Payment tab
      </Link>
    );
  } else {
    description = (
      <>
        Current renewal step: <strong>{getRenewFlowStatusLabel(urnStatus)}</strong>. Use the sections sidebar to
        continue your renewal.
      </>
    );
  }

  return (
    <div>
      <div className="mb-3">
        <span className="inline-block rounded-full bg-amber-500/15 px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-amber-900">
          {badge}
        </span>
      </div>
      {description ? (
        <p className="mb-5 max-w-3xl text-sm leading-relaxed text-gray-800">{description}</p>
      ) : null}
      {primaryAction ? <div className="flex flex-wrap gap-3">{primaryAction}</div> : null}
    </div>
  );
}
