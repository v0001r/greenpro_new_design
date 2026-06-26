"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import axios from "axios";
import { toast } from "@/lib/toast";
import { api } from "@/lib/api";
import { ConfirmActionModal, type ConfirmActionModalConfirmVariant } from "@/components/ui/ConfirmActionModal";
import { useRenewalContext } from "@/context/RenewalContext";
import { requireRenewalCycleId } from "@/lib/renew/renewCycleContext";
import { renewCommentFieldForTabKey } from "@/lib/renew/renewAdminTabKeys";
import { RENEW_URN_STATUS } from "@/lib/renew/urnStatus";
import {
  buildReviewStatusMap,
  canShowRenewAdminTabReviewActions,
  deriveQuickViewActions,
  fetchUrnTabReviews,
  formatUrnTabReviewToastMessage,
  getTabReviewStatus,
  resolveTabReviewButtonLoading,
  reviewLookupKey,
  submitUrnTabReview,
  type TabReviewStatusCode,
  type TabReviewSubmittingState,
  type UrnTabReviewQuickActions,
  type UrnTabReviewResponse,
} from "@/lib/urnTabReview";
import {
  buildSectionCommentPayload,
  parseSectionComment,
  stripHtmlToPlainText,
} from "@/lib/processSectionComments";
import {
  renewAdminProcessCommentsGetByUrnPath,
  renewAdminProcessCommentsPostUrl,
} from "@/lib/renew/renewProcessComments.service";

function extractProcessCommentsPayload(data: unknown): Record<string, unknown> | null {
  if (!data || typeof data !== "object") return null;
  const root = data as Record<string, unknown>;
  if (root.data && typeof root.data === "object" && !Array.isArray(root.data)) {
    return root.data as Record<string, unknown>;
  }
  return root;
}

type ConfirmRequest = {
  title: string;
  description: ReactNode;
  confirmLabel: string;
  confirmVariant: ConfirmActionModalConfirmVariant;
};

export type RenewAdminProcessReviewContextValue = {
  readOnly: boolean;
  canReviewTabs: boolean;
  tabReviewData: UrnTabReviewResponse | null;
  tabReviewLoading: boolean;
  tabReviewQuickActions: UrnTabReviewQuickActions;
  processCommentsLoading: boolean;
  processCommentsSubmittingTab: string | null;
  getReviewStatus: (tabKey: string) => TabReviewStatusCode;
  resolveReviewButtons: (tabKey: string) => ReturnType<typeof resolveTabReviewButtonLoading>;
  handleTabReviewDecision: (tabKey: string, decision: "approved" | "rejected") => Promise<void>;
  getInitialComment: (tabKey: string) => { commentHtml: string; technicalHtml: string };
  submitProcessComment: (tabKey: string, commentHtml: string, technicalHtml: string) => Promise<void>;
  requestConfirm: (req: ConfirmRequest) => Promise<boolean>;
  loadTabReviews: () => Promise<void>;
};

const RenewAdminReviewCtx = createContext<RenewAdminProcessReviewContextValue | null>(null);

function optionalRenewalCycleId(cycleId: string | null | undefined): string | null {
  return cycleId?.trim() || null;
}

export function RenewAdminProcessReviewProvider({ children }: { children: ReactNode }) {
  const {
    urnNo,
    urnStatus,
    renewalCycleId,
    refetchAll,
    tabReviews: embeddedTabReviews,
    processComments: embeddedProcessComments,
    detailsLoading,
  } = useRenewalContext();
  const [tabReviewData, setTabReviewData] = useState<UrnTabReviewResponse | null>(null);
  const [tabReviewLoading, setTabReviewLoading] = useState(false);
  const [tabReviewSubmitting, setTabReviewSubmitting] = useState<TabReviewSubmittingState>(null);
  const [processComments, setProcessComments] = useState<Record<string, unknown> | null>(null);
  const [processCommentsLoading, setProcessCommentsLoading] = useState(false);
  const [processCommentsSubmittingTab, setProcessCommentsSubmittingTab] = useState<string | null>(null);
  const [confirmRequest, setConfirmRequest] = useState<ConfirmRequest | null>(null);
  const confirmResolveRef = useRef<((value: boolean) => void) | null>(null);

  const readOnly = Number(urnStatus) === RENEW_URN_STATUS.VERIFICATION_COMPLETED;
  const canReviewTabs = canShowRenewAdminTabReviewActions(
    urnStatus,
    tabReviewData?.canReview,
    readOnly
  );

  const tabReviewStatusMap = useMemo(
    () => buildReviewStatusMap(tabReviewData?.reviews ?? []),
    [tabReviewData?.reviews]
  );

  const tabReviewQuickActions = useMemo(
    () => deriveQuickViewActions(tabReviewData?.summary),
    [tabReviewData?.summary]
  );

  const loadTabReviews = useCallback(async () => {
    if (!urnNo.trim()) return;
    setTabReviewLoading(true);
    try {
      setTabReviewData(
        await fetchUrnTabReviews(urnNo, { renewalCycleId: optionalRenewalCycleId(renewalCycleId) })
      );
    } catch {
      setTabReviewData(null);
    } finally {
      setTabReviewLoading(false);
    }
  }, [urnNo, renewalCycleId]);

  const loadProcessComments = useCallback(async () => {
    if (!urnNo.trim()) return;
    setProcessCommentsLoading(true);
    try {
      const cycleId = optionalRenewalCycleId(renewalCycleId);
      const { data } = await api.get(renewAdminProcessCommentsGetByUrnPath(urnNo), {
        params: cycleId ? { renewalCycleId: cycleId } : undefined,
      });
      setProcessComments(extractProcessCommentsPayload(data));
    } catch {
      setProcessComments(null);
    } finally {
      setProcessCommentsLoading(false);
    }
  }, [urnNo, renewalCycleId]);

  useEffect(() => {
    if (embeddedTabReviews) {
      setTabReviewData(embeddedTabReviews);
      setTabReviewLoading(false);
      return;
    }
    if (!detailsLoading) void loadTabReviews();
  }, [embeddedTabReviews, detailsLoading, loadTabReviews]);

  useEffect(() => {
    if (embeddedProcessComments) {
      setProcessComments(embeddedProcessComments);
      setProcessCommentsLoading(false);
      return;
    }
    if (!detailsLoading) void loadProcessComments();
  }, [embeddedProcessComments, detailsLoading, loadProcessComments]);

  const requestConfirm = useCallback(
    (req: ConfirmRequest): Promise<boolean> =>
      new Promise((resolve) => {
        confirmResolveRef.current = resolve;
        setConfirmRequest(req);
      }),
    []
  );

  const closeConfirm = useCallback((confirmed: boolean) => {
    confirmResolveRef.current?.(confirmed);
    confirmResolveRef.current = null;
    setConfirmRequest(null);
  }, []);

  const getCommentPlainText = useCallback(
    (tabKey: string): string => {
      const source = processComments ?? {};
      const fieldKey = renewCommentFieldForTabKey(tabKey);
      const rawExisting =
        fieldKey && source[fieldKey] != null
          ? source[fieldKey]
          : tabKey === "manufacturing-process"
            ? source.manufacturingProcess ?? source.manfacturingProcess
            : "";
      return stripHtmlToPlainText(parseSectionComment(rawExisting).commentHtml);
    },
    [processComments]
  );

  const getInitialComment = useCallback(
    (tabKey: string) => {
      const source = processComments ?? {};
      const fieldKey = renewCommentFieldForTabKey(tabKey);
      const rawExisting =
        fieldKey && source[fieldKey] != null
          ? source[fieldKey]
          : tabKey === "manufacturing-process"
            ? source.manufacturingProcess ?? source.manfacturingProcess
            : "";
      return parseSectionComment(rawExisting);
    },
    [processComments]
  );

  const submitProcessComment = useCallback(
    async (tabKey: string, commentHtml: string, technicalHtml: string) => {
      const fieldKey = renewCommentFieldForTabKey(tabKey);
      if (!urnNo.trim() || !fieldKey) {
        toast.error("Missing URN or section mapping.");
        return;
      }
      let cycleId: string;
      try {
        cycleId = requireRenewalCycleId(renewalCycleId, "submitting a comment");
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Renewal cycle is not loaded.");
        return;
      }
      setProcessCommentsSubmittingTab(tabKey);
      try {
        await api.post(renewAdminProcessCommentsPostUrl(), {
          urnNo,
          renewalCycleId: cycleId,
          [fieldKey]: buildSectionCommentPayload(commentHtml, technicalHtml),
        });
        toast.success("Comment submitted.");
        await loadProcessComments();
      } catch (e) {
        if (axios.isAxiosError(e)) {
          const status = e.response?.status;
          const msg = (e.response?.data as { message?: string })?.message;
          if (status === 404 || String(msg ?? "").includes("Cannot POST")) {
            toast.error(
              "Admin renew comments API is not available on the server yet. Backend must add POST /renew/admin/process-comments (see admin/docs/BACKEND-RENEW-ADMIN-PROCESS-COMMENTS.md)."
            );
          } else {
            toast.error(msg || e.message || "Failed to submit comment.");
          }
        } else {
          toast.error("Failed to submit comment.");
        }
      } finally {
        setProcessCommentsSubmittingTab(null);
      }
    },
    [urnNo, renewalCycleId, loadProcessComments]
  );

  const handleTabReviewDecision = useCallback(
    async (tabKey: string, decision: "approved" | "rejected") => {
      if (!urnNo.trim()) {
        toast.error("Missing URN in the URL.");
        return;
      }
      let rejectionRemarks: string | null = null;
      if (decision === "rejected") {
        const commentText = getCommentPlainText(tabKey);
        if (!commentText) {
          toast.error("Add and submit an admin comment below before rejecting.");
          return;
        }
        const confirmed = await requestConfirm({
          title: "Reject submission",
          description: (
            <>
              Reject this section only? You won&apos;t be able to revert this.
            </>
          ),
          confirmLabel: "Reject",
          confirmVariant: "danger",
        });
        if (!confirmed) return;
        rejectionRemarks = commentText;
      }

      const submittingKey = reviewLookupKey(tabKey, null);
      setTabReviewSubmitting({ lookupKey: submittingKey, decision });
      try {
        const cycleId = requireRenewalCycleId(renewalCycleId, "updating section review");
        const updated = await submitUrnTabReview({
          urnNo,
          tabKey,
          decision,
          rejectionRemarks,
          renewalCycleId: cycleId,
        });
        if (updated) setTabReviewData(updated);
        else await loadTabReviews();
        await refetchAll();
        if (decision === "approved") {
          toast.success(
            formatUrnTabReviewToastMessage(tabKey, "approved", {
              requiredTabs: tabReviewData?.requiredTabs,
            })
          );
        } else {
          toast.error(
            formatUrnTabReviewToastMessage(tabKey, "rejected", {
              requiredTabs: tabReviewData?.requiredTabs,
            })
          );
        }
      } catch (e) {
        if (axios.isAxiosError(e)) {
          const msg = (e.response?.data as { message?: string })?.message;
          toast.error(msg || e.message || "Failed to update section review.");
        } else {
          toast.error("Failed to update section review.");
        }
      } finally {
        setTabReviewSubmitting(null);
      }
    },
    [urnNo, renewalCycleId, getCommentPlainText, requestConfirm, loadTabReviews, refetchAll, tabReviewData]
  );

  const getReviewStatus = useCallback(
    (tabKey: string) => getTabReviewStatus(tabReviewStatusMap, tabKey, null),
    [tabReviewStatusMap]
  );

  const resolveReviewButtons = useCallback(
    (tabKey: string) => resolveTabReviewButtonLoading(tabReviewSubmitting, tabKey, null),
    [tabReviewSubmitting]
  );

  const value = useMemo<RenewAdminProcessReviewContextValue>(
    () => ({
      readOnly,
      canReviewTabs,
      tabReviewData,
      tabReviewLoading,
      tabReviewQuickActions,
      processCommentsLoading,
      processCommentsSubmittingTab,
      getReviewStatus,
      resolveReviewButtons,
      handleTabReviewDecision,
      getInitialComment,
      submitProcessComment,
      requestConfirm,
      loadTabReviews,
    }),
    [
      readOnly,
      canReviewTabs,
      tabReviewData,
      tabReviewLoading,
      tabReviewQuickActions,
      processCommentsLoading,
      processCommentsSubmittingTab,
      getReviewStatus,
      resolveReviewButtons,
      handleTabReviewDecision,
      getInitialComment,
      submitProcessComment,
      requestConfirm,
      loadTabReviews,
    ]
  );

  return (
    <RenewAdminReviewCtx.Provider value={value}>
      {children}
      <ConfirmActionModal
        open={confirmRequest != null}
        title={confirmRequest?.title ?? ""}
        description={confirmRequest?.description ?? ""}
        confirmLabel={confirmRequest?.confirmLabel ?? "Confirm"}
        confirmVariant={confirmRequest?.confirmVariant === "danger" ? "danger" : "primary"}
        onCancel={() => closeConfirm(false)}
        onConfirm={() => closeConfirm(true)}
      />
    </RenewAdminReviewCtx.Provider>
  );
}

export function useRenewAdminProcessReview(): RenewAdminProcessReviewContextValue {
  const ctx = useContext(RenewAdminReviewCtx);
  if (!ctx) {
    throw new Error("useRenewAdminProcessReview must be used within RenewAdminProcessReviewProvider");
  }
  return ctx;
}
