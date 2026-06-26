import type { WorkflowStepState } from '@/lib/urnWorkflowSteps';

export const renewWorkflowLabels = [
  'Renewal Fee Generated',
  'Payment Verification',
  'Forms Submission',
  'Admin Review',
  'Renewal Completed',
] as const;

/** Current milestone index for the renew certification stepper. */
export function milestoneIndexForRenewUrnStatus(urnStatus: number | null | undefined): number {
  if (urnStatus === null || urnStatus === undefined || !Number.isFinite(Number(urnStatus))) {
    return 0;
  }
  const u = Number(urnStatus);
  if (u === 11) return renewWorkflowLabels.length - 1;
  if (u <= 12) return 0;
  if (u === 13) return 1;
  if (u === 14) return 2;
  if (u === 15 || u === 16) return 3;
  if (u >= 17) return 4;
  return 0;
}

export function getRenewWorkflowStepsByUrnStatus(urnStatus: number | null | undefined): Array<{
  label: string;
  status: WorkflowStepState;
}> {
  const currentIdx = milestoneIndexForRenewUrnStatus(urnStatus);
  return renewWorkflowLabels.map((label, idx) => {
    let status: WorkflowStepState = 'upcoming';
    if (idx < currentIdx) status = 'completed';
    if (idx === currentIdx) status = 'current';
    return { label, status };
  });
}

export function getRenewWorkflowProgressWidth(urnStatus: number | null | undefined): string {
  const currentIdx = milestoneIndexForRenewUrnStatus(urnStatus);
  const totalSegments = Math.max(renewWorkflowLabels.length - 1, 1);
  return `${(currentIdx / totalSegments) * 100}%`;
}
