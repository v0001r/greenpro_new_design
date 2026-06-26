"use client";

import type { LucideIcon } from "lucide-react";
import { urnDetailsTheme, urnTabReviewStyles, type UrnTabReviewVisual } from "./urnDetailsTheme";

export function UrnDetailsTabHeader({
  label,
  description,
  icon: Icon,
  reviewVisual = "neutral",
  showReviewBadge = true,
}: {
  label: string;
  description?: string;
  icon: LucideIcon;
  reviewVisual?: UrnTabReviewVisual;
  /** @deprecated embedded layout is always used inside content section */
  embedded?: boolean;
  showReviewBadge?: boolean;
}) {
  const st = urnTabReviewStyles[reviewVisual];

  return (
    <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border-subtle px-4 py-2.5">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className={urnDetailsTheme.sectionHeaderIcon}>
          <Icon className="h-4 w-4" strokeWidth={1.75} />
        </span>
        <div className="min-w-0">
          <h2 className={urnDetailsTheme.tabTitle}>{label}</h2>
          {description ? <p className={urnDetailsTheme.tabDescription}>{description}</p> : null}
        </div>
      </div>
      {showReviewBadge && reviewVisual !== "neutral" ? (
        <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${st.badge}`}>
          {st.label}
        </span>
      ) : null}
    </div>
  );
}
