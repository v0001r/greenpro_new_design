import { describe, expect, it } from 'vitest';
import {
  canVendorReviewProposal,
  canVendorSubmitPaymentDetails,
  hasVendorSubmittedPaymentProof,
  resolveVendorProposalApprovalStatus,
  shouldShowVendorPaymentHistory,
  shouldShowVendorPaymentSubmissionForm,
  VENDOR_PROPOSAL_APPROVAL,
} from './paymentProposalApproval';

describe('paymentProposalApproval', () => {
  it('returns pending for new admin proposal when status is created', () => {
    expect(
      resolveVendorProposalApprovalStatus({
        paymentStatus: 0,
        proposalFile: '/uploads/proposal.pdf',
        vendorProposalApprovalStatus: VENDOR_PROPOSAL_APPROVAL.PENDING,
      })
    ).toBe('pending');
  });

  it('defaults to pending when field missing and proposal exists', () => {
    expect(
      resolveVendorProposalApprovalStatus({
        paymentStatus: 0,
        proposalFile: 'file.docx',
      })
    ).toBe('pending');
  });

  it('treats submitted payments as approved when field missing', () => {
    expect(
      resolveVendorProposalApprovalStatus({
        paymentStatus: 1,
        proposalFile: 'file.docx',
      })
    ).toBe('approved');
  });

  it('blocks submit until approved', () => {
    expect(
      canVendorSubmitPaymentDetails({
        paymentStatus: 0,
        proposalFile: 'x.pdf',
        vendor_proposal_approval_status: VENDOR_PROPOSAL_APPROVAL.PENDING,
      })
    ).toBe(false);
    expect(
      canVendorSubmitPaymentDetails({
        paymentStatus: 0,
        proposalFile: 'x.pdf',
        vendor_proposal_approval_status: VENDOR_PROPOSAL_APPROVAL.APPROVED,
      })
    ).toBe(true);
  });

  it('hides payment history when proposal is pending even if payment status is submitted', () => {
    expect(
      shouldShowVendorPaymentHistory({
        paymentStatus: 1,
        proposalFile: 'new.pdf',
        vendorProposalApprovalStatus: VENDOR_PROPOSAL_APPROVAL.PENDING,
      })
    ).toBe(false);
  });

  it('hides payment history when proposal was rejected by vendor', () => {
    expect(
      shouldShowVendorPaymentHistory({
        paymentStatus: 1,
        proposalFile: 'old.pdf',
        vendorProposalApprovalStatus: VENDOR_PROPOSAL_APPROVAL.REJECTED,
      })
    ).toBe(false);
  });

  it('shows payment history only when proposal approved and payment submitted', () => {
    expect(
      shouldShowVendorPaymentHistory({
        paymentStatus: 2,
        proposalFile: 'file.pdf',
        vendorProposalApprovalStatus: VENDOR_PROPOSAL_APPROVAL.APPROVED,
      })
    ).toBe(true);
  });

  it('shows submission form only when proposal approved and payment not yet verified', () => {
    expect(
      shouldShowVendorPaymentSubmissionForm({
        paymentStatus: 0,
        proposalFile: 'file.pdf',
        vendorProposalApprovalStatus: VENDOR_PROPOSAL_APPROVAL.APPROVED,
      })
    ).toBe(true);
    expect(
      shouldShowVendorPaymentSubmissionForm({
        paymentStatus: 0,
        proposalFile: 'file.pdf',
        vendorProposalApprovalStatus: VENDOR_PROPOSAL_APPROVAL.PENDING,
      })
    ).toBe(false);
    expect(
      shouldShowVendorPaymentSubmissionForm({
        paymentStatus: 1,
        proposalFile: 'file.pdf',
        vendorProposalApprovalStatus: VENDOR_PROPOSAL_APPROVAL.APPROVED,
      })
    ).toBe(false);
    expect(
      shouldShowVendorPaymentSubmissionForm({
        paymentStatus: 3,
        proposalFile: 'file.pdf',
        vendorProposalApprovalStatus: VENDOR_PROPOSAL_APPROVAL.APPROVED,
        paymentMode: 'neft_or_rtgs',
        paymentReferenceNo: 'TXN123',
      })
    ).toBe(true);
  });

  it('treats persisted payment proof as submitted even when status is still created', () => {
    expect(
      hasVendorSubmittedPaymentProof({
        paymentStatus: 0,
        paymentMode: 'neft_or_rtgs',
        paymentReferenceNo: 'REF001',
      })
    ).toBe(true);
    expect(
      shouldShowVendorPaymentHistory({
        paymentStatus: 0,
        paymentMode: 'neft_or_rtgs',
        paymentReferenceNo: 'REF001',
        vendorProposalApprovalStatus: VENDOR_PROPOSAL_APPROVAL.APPROVED,
      })
    ).toBe(true);
  });

  it('allows proposal review only while pending', () => {
    expect(
      canVendorReviewProposal({
        paymentStatus: 0,
        proposalFile: 'file.pdf',
        vendorProposalApprovalStatus: VENDOR_PROPOSAL_APPROVAL.PENDING,
      })
    ).toBe(true);
    expect(
      canVendorReviewProposal({
        paymentStatus: 0,
        proposalFile: 'file.pdf',
        vendorProposalApprovalStatus: VENDOR_PROPOSAL_APPROVAL.APPROVED,
      })
    ).toBe(false);
  });
});
