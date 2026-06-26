'use client';

import type { ReactNode } from 'react';
import { Button } from '@/components/ds';
import { StatusPill } from '@/components/portal-shell';
import { cn } from '@/lib/cn';
import type { VendorProposalApprovalStatus } from '@/lib/paymentProposalApproval';

type VendorQuickViewActionPanelProps = {
  flowStatusLabel: string;
  urnStatus: number;
  proposalApprovalStatus: VendorProposalApprovalStatus;
  registrationPaymentStatus: number | null;
  onOpenPaymentTab: () => void;
  showSubmitForReview?: boolean;
  canSubmitForReview?: boolean;
  isSubmittingReview?: boolean;
  onSubmitForReview?: () => void;
};

type AlertConfig = {
  title: string;
  description: ReactNode;
  tone: 'warning' | 'info';
  action: ReactNode;
} | null;

export default function VendorQuickViewActionPanel({
  flowStatusLabel,
  urnStatus,
  proposalApprovalStatus,
  registrationPaymentStatus,
  onOpenPaymentTab,
  showSubmitForReview = false,
  canSubmitForReview = false,
  isSubmittingReview = false,
  onSubmitForReview,
}: VendorQuickViewActionPanelProps) {
  const proposalRejected = proposalApprovalStatus === 'rejected';
  const proposalPending = proposalApprovalStatus === 'pending';
  const paymentAwaitingAdmin = registrationPaymentStatus === 1;
  const paymentRejectedByAdmin = registrationPaymentStatus === 3;

  let alert: AlertConfig = null;

  if (proposalRejected) {
    alert = {
      title: 'Proposal document rejected',
      tone: 'info',
      description: (
        <>
          You rejected the registration fee proposal document. An admin will upload a revised proposal.
          You will review it again on the <strong>Payment</strong> tab when it is ready.
        </>
      ),
      action: (
        <Button type="button" variant="primary" size="sm" onClick={onOpenPaymentTab}>
          Open Payment tab
        </Button>
      ),
    };
  } else if (proposalPending && urnStatus <= 1) {
    alert = {
      title: 'Review proposal document',
      tone: 'warning',
      description: (
        <>
          A registration fee proposal is ready for your review. Open the <strong>Payment</strong> tab
          to approve or reject the proposal document before submitting payment proof.
        </>
      ),
      action: (
        <Button type="button" variant="primary" size="sm" onClick={onOpenPaymentTab}>
          Review proposal document
        </Button>
      ),
    };
  } else if (paymentRejectedByAdmin) {
    alert = {
      title: 'Payment proof rejected',
      tone: 'warning',
      description: (
        <>
          Admin rejected your registration payment proof. Open the <strong>Payment</strong> tab to see
          remarks and submit updated payment details.
        </>
      ),
      action: (
        <Button type="button" variant="primary" size="sm" onClick={onOpenPaymentTab}>
          Resubmit payment proof
        </Button>
      ),
    };
  } else if (showSubmitForReview) {
    alert = {
      title: 'Submit process for review',
      tone: 'warning',
      description: canSubmitForReview ? (
        <>All process tabs through Innovation are saved. Submit this URN for admin review when you are ready.</>
      ) : (
        <>
          Save every process tab through <strong>Innovation</strong> before you can submit for review.
        </>
      ),
      action: (
        <Button
          type="button"
          variant="primary"
          size="sm"
          disabled={!canSubmitForReview || isSubmittingReview}
          onClick={onSubmitForReview}
        >
          {isSubmittingReview ? 'Submitting...' : 'Submit for review'}
        </Button>
      ),
    };
  } else if (urnStatus === 1 && proposalApprovalStatus === 'approved') {
    alert = {
      title: 'Registration payment pending',
      tone: 'warning',
      description: (
        <>
          Submit payment mode, reference number, and supporting files to continue.
        </>
      ),
      action: (
        <Button type="button" variant="primary" size="sm" onClick={onOpenPaymentTab}>
          Make payment
        </Button>
      ),
    };
  } else if (paymentAwaitingAdmin || urnStatus === 2) {
    alert = {
      title: 'Payment verification pending',
      tone: 'info',
      description: (
        <>
          Your registration payment proof was submitted. Admin will verify it; check the{' '}
          <strong>Payment</strong> tab for status updates.
        </>
      ),
      action: (
        <Button type="button" variant="outline" size="sm" onClick={onOpenPaymentTab}>
          View Payment tab
        </Button>
      ),
    };
  } else if (urnStatus === 0) {
    alert = {
      title: flowStatusLabel,
      tone: 'warning',
      description: (
        <>
          Current certification step: <strong>{flowStatusLabel}</strong>. Use the sections to continue
          your application.
        </>
      ),
      action: (
        <Button type="button" variant="outline" size="sm" onClick={onOpenPaymentTab}>
          Open Payment tab
        </Button>
      ),
    };
  }

  if (!alert) return null;

  return (
    <div
      className={cn(
        'flex flex-wrap items-start justify-between gap-3 rounded-lg border p-4',
        alert.tone === 'warning' && 'border-warning/30 bg-warning-soft/30',
        alert.tone === 'info' && 'border-primary/20 bg-primary-soft/20'
      )}
    >
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-foreground">{alert.title}</p>
        {alert.tone === 'warning' ? (
          <StatusPill tone="pending" className="mt-2">
            Action required
          </StatusPill>
        ) : null}
        <p className="mt-2 max-w-xl text-sm text-muted-foreground">{alert.description}</p>
      </div>
      <div className="shrink-0">{alert.action}</div>
    </div>
  );
}
