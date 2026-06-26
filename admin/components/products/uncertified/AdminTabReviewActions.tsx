"use client";

import { CheckCircle2, Loader2, ShieldCheck, XCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import {
  urnDetailsTheme,
  urnTabReviewStyles,
} from "@/components/products/urn-details/urnDetailsTheme";
import { reviewStatusLabel, type TabReviewStatusCode } from "@/lib/urnTabReview";

function reviewStatusToVisual(status: TabReviewStatusCode): keyof typeof urnTabReviewStyles {
  if (status === 1) return "approved";
  if (status === 2) return "rejected";
  return "pending";
}

function ReviewStatusBadge({ status }: { status: TabReviewStatusCode }) {
  const visual = reviewStatusToVisual(status);
  const st = urnTabReviewStyles[visual];
  return (
    <span className={cn("shrink-0 rounded-full px-3 py-1 text-xs font-medium", st.badge)}>
      {reviewStatusLabel(status)}
    </span>
  );
}

export function AdminTabReviewActions({
  reviewStatus,
  canReview,
  lockedHint = "Admin review (status 4)",
  submittingApprove = false,
  submittingReject = false,
  className,
  onApprove,
  onReject,
}: {
  reviewStatus: TabReviewStatusCode;
  canReview: boolean;
  /** Shown when approve/reject actions are not available yet. */
  lockedHint?: string;
  submittingApprove?: boolean;
  submittingReject?: boolean;
  className?: string;
  onApprove: () => void;
  onReject: () => void;
}) {
  const busy = submittingApprove || submittingReject;
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border-subtle bg-surface px-4 py-3 shadow-[var(--shadow-xs)]",
        className
      )}
      role="toolbar"
      aria-label="Section review"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <span className={urnDetailsTheme.sectionHeaderIcon}>
          <ShieldCheck className="h-4 w-4" strokeWidth={1.75} aria-hidden />
        </span>
        <span className={urnDetailsTheme.sectionHeaderTitle}>Section review</span>
        <ReviewStatusBadge status={reviewStatus} />
      </div>

      {canReview ? (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="primary"
            className="h-9 gap-1.5 px-3 text-sm"
            disabled={busy}
            onClick={onApprove}
          >
            {submittingApprove ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
            Approve
          </Button>
          <Button
            type="button"
            size="sm"
            className="h-9 gap-1.5 border-red-200 bg-red-600 px-3 text-sm text-white hover:bg-red-700 dark:border-red-800"
            disabled={busy}
            onClick={onReject}
            title="Expand admin comments below, add a comment, then reject"
          >
            {submittingReject ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />}
            Reject
          </Button>
        </div>
      ) : (
        <span className="text-sm text-muted-foreground">{lockedHint}</span>
      )}
    </div>
  );
}
