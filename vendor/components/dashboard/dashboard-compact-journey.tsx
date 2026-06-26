'use client';

import Link from 'next/link';
import { ArrowRight, Check } from 'lucide-react';
import type { JourneyStep } from '@/lib/vendorDashboardBatch';
import { vendorRoute } from '@/lib/publicPath';
import { cn } from '@/lib/cn';

export function DashboardCompactJourney({
  steps,
  activeStep,
  totalSteps,
  progressPercent,
  nextAction,
  nextActionDetail,
  activeUrn,
}: {
  steps: JourneyStep[];
  activeStep: number;
  totalSteps: number;
  progressPercent: number;
  nextAction: string;
  nextActionDetail: string;
  activeUrn: string;
}) {
  const active = steps.find((step) => step.state === 'active');
  const doneCount = steps.filter((step) => step.state === 'done').length;

  return (
    <section className="flex h-full min-w-0 flex-col rounded-lg border border-border-subtle bg-surface p-4 shadow-ds-card">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-foreground">Certification journey</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Step {activeStep} of {totalSteps || 1} · {doneCount} completed
          </p>
        </div>
        <span className="shrink-0 text-sm font-semibold tabular-nums text-primary">{progressPercent}%</span>
      </div>

      <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-muted">
        <div
          className="h-full rounded-full bg-primary transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {steps.length > 0 ? (
        <ol className="mt-4 grid gap-1.5 sm:grid-cols-2">
          {steps.map((step) => (
            <li
              key={step.label}
              className={cn(
                'flex items-center gap-2 rounded-md border px-2.5 py-2 text-xs',
                step.state === 'active' && 'border-[#e8b84a]/50 bg-[#fef3c7]/60',
                step.state === 'done' && 'border-success/20 bg-success/5',
                step.state === 'todo' && 'border-border-subtle bg-surface-muted/30'
              )}
            >
              <StepIcon state={step.state} />
              <div className="min-w-0">
                <p
                  className={cn(
                    'truncate font-medium',
                    step.state === 'todo' ? 'text-muted-foreground' : 'text-foreground'
                  )}
                >
                  {step.label}
                </p>
                <p className="truncate text-[10px] text-muted-foreground">{step.role}</p>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-4 text-sm text-muted-foreground">Progress will appear when a URN batch is active.</p>
      )}

      <div className="mt-4 rounded-lg border border-amber-200/80 bg-amber-50/50 p-3">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-800/80">Next action</p>
        <p className="mt-1 text-sm font-semibold text-foreground">{active?.label ?? nextAction}</p>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{nextActionDetail}</p>
        {activeUrn ? (
          <Link
            href={vendorRoute(`/urn-details/${encodeURIComponent(activeUrn)}`)}
            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            Open URN details
            <ArrowRight className="h-3 w-3" />
          </Link>
        ) : (
          <Link
            href={vendorRoute('/eoi-list')}
            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            Select a URN batch
            <ArrowRight className="h-3 w-3" />
          </Link>
        )}
      </div>
    </section>
  );
}

function StepIcon({ state }: { state: JourneyStep['state'] }) {
  if (state === 'done') {
    return (
      <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-success text-white">
        <Check className="h-3 w-3" strokeWidth={3} />
      </span>
    );
  }
  if (state === 'active') {
    return <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#e8b84a]" />;
  }
  return <span className="h-2 w-2 shrink-0 rounded-full bg-border" />;
}
