import { Fragment } from 'react';
import { Check, ClipboardCheck, Factory, Package } from 'lucide-react';
import type { FormStep } from '@/components/single-product/types';
import { cn } from '@/lib/cn';

const STEPS: {
  step: FormStep;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { step: 1, label: 'Product', icon: Package },
  { step: 2, label: 'Plants', icon: Factory },
  { step: 3, label: 'Review', icon: ClipboardCheck },
];

function StepConnector({ complete, active }: { complete: boolean; active?: boolean }) {
  return (
    <div className="h-1 w-full overflow-hidden rounded-full bg-border-subtle" aria-hidden>
      <div
        className={cn(
          'h-full rounded-full transition-all duration-500 ease-out',
          complete ? 'w-full bg-success' : active ? 'w-1/2 bg-warning' : 'w-0'
        )}
      />
    </div>
  );
}

export function RegistrationStepIndicator({
  currentStep,
  completedSteps,
  onStepClick,
}: {
  currentStep: FormStep;
  completedSteps: ReadonlySet<FormStep>;
  onStepClick?: (step: FormStep) => void;
}) {
  return (
    <nav
      aria-label="Registration progress"
      className="mb-4 w-full rounded-xl border border-border-subtle bg-surface-muted/30 p-4"
    >
      <ol className="flex w-full items-center justify-between gap-3 sm:justify-normal sm:gap-0">
        {STEPS.map(({ step, label, icon: Icon }, index) => {
          const isCurrent = step === currentStep;
          const isComplete = !isCurrent && completedSteps.has(step);
          const isUpcoming = !isCurrent && !isComplete;
          const connectorComplete = completedSteps.has(step);

          return (
            <Fragment key={step}>
              <li className="flex shrink-0">
                <button
                  type="button"
                  onClick={() => onStepClick?.(step)}
                  disabled={!onStepClick}
                  aria-current={isCurrent ? 'step' : undefined}
                  className={cn(
                    'group flex flex-col items-center gap-2 transition-transform duration-200 sm:flex-row sm:gap-3',
                    onStepClick && 'cursor-pointer hover:scale-[1.02] active:scale-[0.98]'
                  )}
                >
                  <span
                    className={cn(
                      'grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 transition-all duration-300 ease-out',
                      isCurrent &&
                        'reg-step-pulse scale-110 border-warning bg-warning-soft text-warning-foreground shadow-[0_0_0_4px_oklch(0.72_0.15_75/12%)]',
                      isComplete && 'border-success bg-success text-success-foreground',
                      isUpcoming &&
                        'border-border-subtle bg-surface text-muted-foreground group-hover:border-border'
                    )}
                  >
                    {isComplete ? (
                      <Check className="h-4 w-4 animate-in zoom-in-50 duration-300" strokeWidth={2.5} />
                    ) : (
                      <Icon className="h-4 w-4" strokeWidth={2} />
                    )}
                  </span>
                  <span
                    className={cn(
                      'text-[11px] font-semibold uppercase tracking-wider transition-colors duration-300 sm:text-xs',
                      isCurrent && 'text-warning-foreground',
                      isComplete && 'text-success',
                      isUpcoming && 'text-muted-foreground'
                    )}
                  >
                    {label}
                  </span>
                </button>
              </li>

              {index < STEPS.length - 1 ? (
                <li className="hidden min-w-[28px] flex-1 px-2 sm:block" aria-hidden>
                  <StepConnector
                    complete={connectorComplete}
                    active={currentStep === step && !completedSteps.has(step)}
                  />
                </li>
              ) : null}
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}
