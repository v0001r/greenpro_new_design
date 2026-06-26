/** Workflow milestone labels — aligned with admin `urnWorkflowSteps`. */

export const urnWorkflowMilestones = [0, 3, 4, 6, 7, 11] as const;

const workflowLabels = [
  'EOI Submitted',
  'Registration Payment Done',
  'Process Form In Progress',
  'Form Verification Done',
  'Certification Fee Pending',
  'Certified',
] as const;

export type WorkflowStepState = 'completed' | 'current' | 'upcoming';

export function workflowCurrentIndexForUrnStatus(urnStatus: number | null | undefined): number {
  const s = urnStatus == null || !Number.isFinite(Number(urnStatus)) ? 0 : Number(urnStatus);

  if (s >= 12 && s <= 17) {
    if (s >= 17) return 5;
    if (s >= 15) return 3;
    if (s >= 14) return 2;
    if (s >= 13) return 1;
    return 1;
  }

  if (s >= 11) return 5;
  if (s >= 6) return 4;
  if (s >= 4) return 3;
  if (s >= 3) return 2;
  if (s >= 1) return 1;
  return 0;
}

export function milestoneIndexForUrnStatus(urnStatus: number | null | undefined): number {
  return workflowCurrentIndexForUrnStatus(urnStatus);
}

export function getWorkflowStepsByUrnStatus(urnStatus: number | null | undefined): Array<{
  label: (typeof workflowLabels)[number];
  status: WorkflowStepState;
}> {
  const currentIdx = workflowCurrentIndexForUrnStatus(urnStatus);
  return workflowLabels.map((label, idx) => {
    let status: WorkflowStepState = 'upcoming';
    if (idx < currentIdx) status = 'completed';
    if (idx === currentIdx) status = 'current';
    return { label, status };
  });
}
