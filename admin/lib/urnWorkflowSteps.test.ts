import { describe, expect, it } from "vitest";
import {
  getWorkflowStepsByUrnStatus,
  milestoneIndexForUrnStatus,
  workflowCurrentIndexForUrnStatus,
} from "./urnWorkflowSteps";

describe("urnWorkflowSteps", () => {
  it("keeps Process Form In Progress current until vendor submit-for-review (status 4)", () => {
    expect(workflowCurrentIndexForUrnStatus(3)).toBe(2);
    expect(getWorkflowStepsByUrnStatus(3)[2]?.status).toBe("current");
    expect(getWorkflowStepsByUrnStatus(3)[1]?.status).toBe("completed");

    expect(workflowCurrentIndexForUrnStatus(4)).toBe(3);
    expect(getWorkflowStepsByUrnStatus(4)[2]?.status).toBe("completed");
    expect(getWorkflowStepsByUrnStatus(4)[3]?.status).toBe("current");
  });

  it("marks Form Verification Done only after admin final review stage (status 6+)", () => {
    expect(getWorkflowStepsByUrnStatus(5)[3]?.status).toBe("current");
    expect(getWorkflowStepsByUrnStatus(6)[3]?.status).toBe("completed");
    expect(getWorkflowStepsByUrnStatus(6)[4]?.status).toBe("current");
  });

  it("uses milestone index aligned with current workflow column", () => {
    expect(milestoneIndexForUrnStatus(7)).toBe(4);
    expect(milestoneIndexForUrnStatus(6)).toBe(4);
    expect(milestoneIndexForUrnStatus(11)).toBe(5);
  });

  it("marks every workflow step completed when URN is certified (status 11+)", () => {
    const certifiedSteps = getWorkflowStepsByUrnStatus(11);
    expect(certifiedSteps.every((step) => step.status === "completed")).toBe(true);
    expect(certifiedSteps[certifiedSteps.length - 1]?.label).toBe("Certified");
  });
});
