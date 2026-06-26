export type WorkflowStepState = "completed" | "current" | "upcoming";

export const urnWorkflowMilestones = [0, 3, 4, 6, 7, 11] as const;

const workflowLabels = [
  "EOI Submitted",
  "Registration Payment Done",
  "Process Form In Progress",
  "Form Verification Done",
  "Certification Fee Pending",
  "Certified",
] as const;

/** Current workflow column — aligned with vendor submit (4) and admin final review (6). */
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
  const lastIdx = workflowLabels.length - 1;

  // Reached the Certified milestone — every step including the last shows complete.
  if (currentIdx >= lastIdx) {
    return workflowLabels.map((label) => ({ label, status: "completed" as const }));
  }

  return workflowLabels.map((label, idx) => {
    let status: WorkflowStepState = "upcoming";
    if (idx < currentIdx) status = "completed";
    if (idx === currentIdx) status = "current";
    return { label, status };
  });
}
