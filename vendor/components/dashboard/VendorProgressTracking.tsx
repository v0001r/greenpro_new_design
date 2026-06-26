"use client";

import { useEffect, useRef } from "react";
import { Check } from "lucide-react";
import {
  formatProgressResponsibility,
  type ProgressActionRow,
  type ProgressStepRow,
  type ProgressTracking,
} from "@/lib/vendorDashboardProgress";

function StatusBadge({ status }: { status: ProgressActionRow["status"] }) {
  const isDone = status === "Done";
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        isDone ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
      }`}
    >
      {status}
    </span>
  );
}

function ProgressCard({
  title,
  highlight = false,
  children,
}: {
  title: string;
  highlight?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`overflow-hidden rounded-xl border shadow-sm ${
        highlight ? "border-amber-300 bg-amber-50/80" : "border-gray-200 bg-white"
      }`}
    >
      <h3 className="border-b border-gray-100 px-4 py-2.5 text-sm font-semibold text-[#15803D]">
        {title}
      </h3>
      {children}
    </div>
  );
}

function ActionTable({ row, highlight }: { row: ProgressActionRow; highlight?: boolean }) {
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b border-gray-200 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
          <th className="px-4 py-2.5">Activity</th>
          <th className="px-4 py-2.5">Status</th>
          <th className="px-4 py-2.5">Responsibility</th>
        </tr>
      </thead>
      <tbody>
        <tr className={highlight ? "bg-amber-100/60" : undefined}>
          <td className="px-4 py-2.5 font-medium text-gray-900">{row.activity}</td>
          <td className="px-4 py-2.5">
            <StatusBadge status={row.status} />
          </td>
          <td className="px-4 py-2.5 text-gray-800">
            {formatProgressResponsibility(row.responsibility)}
          </td>
        </tr>
      </tbody>
    </table>
  );
}

/** Fixed height for the certification progress card (vendor dashboard). */
const CERT_PROGRESS_CARD_HEIGHT = "h-[586px]";

function ProgressSkeleton() {
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div
        className={`animate-pulse rounded-xl border border-gray-200 bg-white p-4 shadow-sm ${CERT_PROGRESS_CARD_HEIGHT} flex flex-col`}
      >
        <div className="mb-3 h-4 w-48 rounded bg-gray-200" />
        <div className="flex-1 space-y-3 overflow-hidden">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex gap-2">
              <div className="h-6 w-6 shrink-0 rounded-full bg-gray-200" />
              <div className="flex-1 space-y-1">
                <div className="h-3 w-full rounded bg-gray-200" />
                <div className="h-2 w-16 rounded bg-gray-100" />
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="space-y-4">
        <div className="animate-pulse rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="mb-3 h-4 w-40 rounded bg-gray-200" />
          <div className="h-16 rounded bg-gray-100" />
        </div>
        <div className="animate-pulse rounded-xl border border-amber-200 bg-amber-50/50 p-4 shadow-sm">
          <div className="mb-3 h-4 w-24 rounded bg-gray-200" />
          <div className="h-16 rounded bg-gray-100" />
        </div>
      </div>
    </div>
  );
}

function CertificationStepper({
  steps,
  activeStepIndex,
}: {
  steps: ProgressStepRow[];
  activeStepIndex: number;
}) {
  const activeRef = useRef<HTMLLIElement | null>(null);

  useEffect(() => {
    if (activeRef.current) {
      activeRef.current.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [activeStepIndex, steps.length]);

  if (!steps.length) {
    return (
      <p className="text-sm text-gray-600">
        No certification in progress. Register a product to start.
      </p>
    );
  }

  return (
    <ol className="relative m-0 h-full list-none overflow-y-auto py-0 pl-2 pr-1">
      {steps.map((step, index) => {
        const isLast = index === steps.length - 1;
        const isCompleted = step.status === "completed";
        const isActive = step.status === "active";
        const isPending = step.status === "pending";
        const scrollTarget = index === activeStepIndex && isActive;

        const dotClass = isCompleted
          ? "border-[#15803D] bg-[#15803D] text-white"
          : isActive
            ? "border-orange-500 bg-orange-500 text-white ring-2 ring-orange-200 ring-offset-2 ring-offset-white"
            : "border-gray-300 bg-white text-gray-400";

        const labelClass = isCompleted
          ? "font-semibold text-[#15803D]"
          : isActive
            ? "font-semibold text-orange-600"
            : "text-gray-500";

        const lineSolid = isCompleted;
        const lineClass = lineSolid ? "bg-[#15803D]" : "border-l-2 border-dashed border-gray-300 bg-transparent w-0";

        return (
          <li
            key={`${step.id}-${index}`}
            ref={scrollTarget ? activeRef : undefined}
            className="relative flex gap-2.5 pb-2.5 last:pb-0"
          >
            {!isLast ? (
              <span
                className={`absolute left-4 top-8 bottom-0 ${
                  lineSolid ? `w-0.5 ${lineClass}` : `${lineClass} -translate-x-px`
                }`}
                aria-hidden
              />
            ) : null}
            <div className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center">
              <div
                className={`flex h-6 w-6 items-center justify-center rounded-full border-2 ${dotClass}`}
              >
              {isCompleted ? (
                <Check className="h-3 w-3" strokeWidth={3} aria-hidden />
              ) : isActive ? (
                <span className="h-2 w-2 rounded-full bg-white" aria-hidden />
              ) : (
                <span className="h-1.5 w-1.5 rounded-full bg-gray-300" aria-hidden />
              )}
              </div>
            </div>
            <div className="min-w-0 py-0.5 leading-tight">
              <p className={`text-xs leading-tight ${labelClass}`}>{step.label}</p>
              {step.responsibility ? (
                <p className="mt-0 text-[10px] text-gray-500">
                  {formatProgressResponsibility(step.responsibility)}
                </p>
              ) : isPending ? (
                <p className="mt-0 text-[10px] text-gray-400">Pending</p>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function VendorProgressTracking({
  tracking,
  loading = false,
  statusBreakdown,
}: {
  tracking: ProgressTracking | null;
  loading?: boolean;
  statusBreakdown?: React.ReactNode;
}) {
  if (loading && !tracking) {
    return <ProgressSkeleton />;
  }

  if (!tracking) {
    return (
      <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50 p-6 text-center text-sm text-gray-500">
        No certification in progress. Register a product to start.
      </div>
    );
  }

  const { progressSteps, urnNo, urnStatus, activeStepIndex } = tracking;
  const showEmptyStepper = progressSteps.length === 0 && !urnNo;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div
        className={`flex flex-col rounded-xl border border-gray-200 bg-white p-4 shadow-sm ${CERT_PROGRESS_CARD_HEIGHT}`}
      >
        <div className="mb-2 shrink-0">
          <h2 className="text-sm font-bold text-[#15803D]">Certification progress</h2>
          <p className="mt-0.5 text-[11px] text-gray-500">
            {urnNo ? (
              <>
                <span className="font-mono font-medium text-gray-700">{urnNo}</span>
                {urnStatus != null ? (
                  <span className="text-gray-400"> · URN status {urnStatus}</span>
                ) : null}
              </>
            ) : (
              "Select a product URN to view progress"
            )}
          </p>
          {tracking.percentComplete > 0 ? (
            <div className="mt-2">
              <div className="mb-1 flex justify-between text-[10px] text-gray-500">
                <span>Progress</span>
                <span>{tracking.percentComplete}%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-gray-100">
                <div
                  className="h-full rounded-full bg-[#15803D] transition-all"
                  style={{ width: `${tracking.percentComplete}%` }}
                />
              </div>
            </div>
          ) : null}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto pl-1">
          {showEmptyStepper ? (
            <p className="text-sm text-gray-600">
              No certification in progress. Register a product to start.
            </p>
          ) : (
            <CertificationStepper steps={progressSteps} activeStepIndex={activeStepIndex} />
          )}
        </div>
      </div>

        <div className="space-y-4">
          {tracking.latestStepCompleted ? (
            <ProgressCard title="Latest step completed">
              <ActionTable row={tracking.latestStepCompleted} />
            </ProgressCard>
          ) : null}

          {tracking.nextStep ? (
            <ProgressCard title="Next step" highlight>
              <ActionTable row={tracking.nextStep} highlight />
            </ProgressCard>
          ) : null}

          {statusBreakdown}
        </div>
    </div>
  );
}
