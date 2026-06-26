'use client';

import { CheckCircle } from 'lucide-react';
import type { WorkflowStepState } from '@/lib/urnWorkflowSteps';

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
  title = 'Certification Workflow Progress',
  className = '',
}: CertificationWorkflowProgressProps) {
  return (
    <div
      className={`min-w-0 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6 ${className}`.trim()}
    >
      <h3 className="mb-4 text-sm font-semibold text-gray-900">{title}</h3>
      <div className="-mx-1 overflow-x-auto pb-2">
        <div className="relative flex min-w-[640px] items-center justify-between px-1 md:min-w-0">
          <div className="absolute left-8 right-8 top-5 h-0.5 bg-gray-200" />
          <div
            className="absolute left-8 top-5 h-0.5 bg-[#15803D]"
            style={{ width: progressWidth }}
          />
          {steps.map((step) => (
            <div key={step.label} className="relative z-10 flex flex-col items-center gap-2">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-full border-2 ${
                  step.status === 'completed'
                    ? 'border-[#15803D] bg-[#15803D] text-white'
                    : step.status === 'current'
                      ? 'border-[#15803D] bg-white text-[#15803D] ring-4 ring-[#15803D]/25'
                      : 'border-gray-200 bg-white text-gray-400'
                }`}
              >
                {step.status === 'completed' ? (
                  <CheckCircle className="h-4 w-4" />
                ) : step.status === 'current' ? (
                  <span className="h-3 w-3 rounded-full bg-[#15803D]" aria-hidden />
                ) : (
                  <span className="h-3 w-3 rounded-full bg-gray-200" aria-hidden />
                )}
              </div>
              <span
                className={`max-w-[80px] text-center text-xs font-medium leading-snug ${
                  step.status === 'completed'
                    ? 'text-[#15803D]'
                    : step.status === 'current'
                      ? 'text-gray-900'
                      : 'text-gray-400'
                }`}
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
