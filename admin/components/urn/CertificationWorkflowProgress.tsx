"use client";

import { Check, Circle } from "lucide-react";
import { cn } from "@/lib/cn";
import type { WorkflowStepState } from "@/lib/urnWorkflowSteps";

export type CertificationWorkflowStep = {
  label: string;
  status: WorkflowStepState;
};

type CertificationWorkflowProgressProps = {
  steps: CertificationWorkflowStep[];
  progressWidth: string;
  title?: string;
  className?: string;
};

export function CertificationWorkflowProgress({
  steps,
  progressWidth,
  title = "Certification Workflow Progress",
  className = "",
}: CertificationWorkflowProgressProps) {
  return (
    <div
      className={cn(
        "min-w-0 rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-6",
        className
      )}
    >
      <h3 className="mb-4 text-sm font-semibold text-gray-900 dark:text-gray-100">{title}</h3>
      <div className="-mx-1 overflow-x-auto pb-2">
        <div className="relative flex min-w-[720px] items-center justify-between px-1 md:min-w-0">
          <div className="absolute left-8 right-8 top-5 h-0.5 bg-gray-200 dark:bg-gray-700" />
          <div className="absolute left-8 top-5 h-0.5 bg-[#28a745]" style={{ width: progressWidth }} />
          {steps.map((step) => (
            <div
              key={step.label}
              className="relative z-10 flex max-w-[120px] flex-col items-center gap-2"
              aria-label={step.label}
            >
              <div
                className={cn(
                  "flex h-10 w-10 items-center justify-center rounded-full border-2",
                  step.status === "completed" && "border-[#28a745] bg-[#28a745] text-white",
                  step.status === "current" &&
                    "border-[#28a745] bg-white text-[#28a745] ring-4 ring-[#28a745]/25 dark:bg-gray-900",
                  step.status === "upcoming" &&
                    "border-gray-200 bg-white text-gray-400 dark:border-gray-600 dark:bg-gray-900"
                )}
              >
                {step.status === "completed" ? (
                  <Check className="h-4 w-4" />
                ) : step.status === "current" ? (
                  <span className="h-3 w-3 rounded-full bg-[#28a745]" aria-hidden />
                ) : (
                  <Circle className="h-4 w-4" />
                )}
              </div>
              <span
                className={cn(
                  "max-w-[80px] text-center text-xs font-medium leading-snug",
                  step.status === "completed" && "text-[#28a745]",
                  step.status === "current" && "text-gray-900 dark:text-gray-100",
                  step.status === "upcoming" && "text-gray-400"
                )}
              >
                {step.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
