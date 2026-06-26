"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { AdminTabReviewActions } from "@/components/products/uncertified/AdminTabReviewActions";
import { AdminRichReviewSection } from "@/components/products/uncertified/AdminRichReviewSection";
import { SectionHeader } from "@/components/products/uncertified/urn-process-blocks";
import { urnDetailsTheme } from "@/components/products/urn-details/urnDetailsTheme";
import { useRenewAdminProcessReview } from "@/context/RenewAdminProcessReviewContext";
import { useRenewalContext } from "@/context/RenewalContext";
import { cn } from "@/lib/cn";
import { RENEW_URN_STATUS } from "@/lib/renew/urnStatus";

export function RenewAdminProcessTabShell({
  tabKey,
  commentSuffix,
  scrollLongCommentPanels = false,
  children,
}: {
  tabKey: string;
  commentSuffix: string;
  scrollLongCommentPanels?: boolean;
  children: ReactNode;
}) {
  const { urnNo, urnStatus } = useRenewalContext();
  const {
    readOnly,
    canReviewTabs,
    processCommentsLoading,
    processCommentsSubmittingTab,
    getReviewStatus,
    resolveReviewButtons,
    handleTabReviewDecision,
    getInitialComment,
    submitProcessComment,
  } = useRenewAdminProcessReview();

  const commentsStorageKey = `renew-admin-comments-expanded:${urnNo}:${tabKey}`;
  const [commentsExpanded, setCommentsExpanded] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(commentsStorageKey) === "1") {
        setCommentsExpanded(true);
      }
    } catch {
      /* ignore */
    }
  }, [commentsStorageKey]);

  const toggleCommentsExpanded = useCallback(() => {
    setCommentsExpanded((prev) => {
      const next = !prev;
      try {
        if (next) sessionStorage.setItem(commentsStorageKey, "1");
        else sessionStorage.removeItem(commentsStorageKey);
      } catch {
        /* ignore storage errors */
      }
      return next;
    });
  }, [commentsStorageKey]);
  const commentsKey = `admin-comments-${tabKey}`;
  const { submittingApprove, submittingReject } = resolveReviewButtons(tabKey);
  const existing = getInitialComment(tabKey);
  const submitting = processCommentsLoading || processCommentsSubmittingTab === tabKey;
  const reviewLockedHint =
    readOnly
      ? "Renewal completed — view only"
      : Number(urnStatus) >= RENEW_URN_STATUS.FINAL_VERIFICATION_PENDING
        ? "Section review closed — final review in progress"
        : Number(urnStatus) < RENEW_URN_STATUS.CHECK_PROCESS_FORMS
          ? "Unlocks at Check Process Forms (status 15)"
          : Number(urnStatus) > RENEW_URN_STATUS.CHECK_PROCESS_FORMS
            ? "Section review closed — awaiting vendor or final review action"
            : "Approve/reject available during Check Process Forms (status 15)";

  return (
    <div className="relative isolate space-y-6">
      <div className={urnDetailsTheme.reviewBarShell}>
        <AdminTabReviewActions
          reviewStatus={getReviewStatus(tabKey)}
          canReview={canReviewTabs}
          lockedHint={reviewLockedHint}
          submittingApprove={submittingApprove}
          submittingReject={submittingReject}
          onApprove={() => void handleTabReviewDecision(tabKey, "approved")}
          onReject={() => void handleTabReviewDecision(tabKey, "rejected")}
        />
      </div>

      <div className={`${urnDetailsTheme.contentCard} overflow-hidden p-0`}>
        <SectionHeader
          title="Admin comments"
          expanded={commentsExpanded}
          onToggle={toggleCommentsExpanded}
        />
        {commentsExpanded ? (
          <div className="space-y-4 border-t border-border-subtle p-4">
            <AdminRichReviewSection
              embedded
              dataKey={`${urnNo}-${commentSuffix}`}
              initialCommentHtml={existing.commentHtml}
              initialTechnicalHtml={existing.technicalHtml}
              submitting={submitting}
              readOnly={readOnly}
              showTechnicalAdvisory={false}
              scrollLongCommentPanels={scrollLongCommentPanels}
              onSubmit={async ({ commentHtml, technicalHtml }) => {
                await submitProcessComment(tabKey, commentHtml, technicalHtml);
              }}
            />
          </div>
        ) : null}
      </div>

      <div className={cn("space-y-4")}>{children}</div>
    </div>
  );
}
