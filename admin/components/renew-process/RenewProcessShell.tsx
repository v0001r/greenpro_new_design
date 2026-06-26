"use client";

import { useEffect, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Award,
  CheckCircle,
  CreditCard,
  Download,
  Loader2,
} from "lucide-react";
import { formatInrCompact } from "@/lib/formatInrCompact";
import { cn } from "@/lib/cn";
import { UrnDetailsPageHeader } from "@/components/products/urn-details/UrnDetailsPageHeader";
import { UrnDetailsTabHeader } from "@/components/products/urn-details/UrnDetailsTabHeader";
import { urnDetailsTheme } from "@/components/products/urn-details/urnDetailsTheme";
import type { UrnDetailsStatItem } from "@/components/products/urn-details/UrnDetailsStatBar";
import {
  RenewAdminProcessReviewProvider,
  useRenewAdminProcessReview,
} from "@/context/RenewAdminProcessReviewContext";
import { useRenewalContext } from "@/context/RenewalContext";
import { nextAdminRoute } from "@/lib/adminBasePath";
import { RENEW_PROCESS_TABS, renewTabHref, type RenewTabId } from "@/lib/renew/constants";
import { buildRenewUrnDetailsView } from "@/lib/renew/renewUrnDetailsView";
import { pickRenewPayment, readRenewPaymentAmount } from "@/lib/renew/payments";
import { milestoneIndexForRenewUrnStatus, renewWorkflowLabels } from "@/lib/renew/renewWorkflowSteps";
import { canAdminAccessRenewProcessTabs } from "@/lib/renew/urnStatus";
import { RenewProcessSidebar, type RenewSidebarTabMeta } from "./RenewProcessSidebar";
import { getRenewProcessTabMeta } from "./renewProcessTabs";
import { renewProcessTabReviewVisual } from "./renewProcessTabVisual";

function activeTabFromPathname(pathname: string, urnNo: string): RenewTabId {
  const normalizedBase = pathname.replace(/^\/admin(?=\/)/, "");
  const prefix = `/dashboard/products/renew/urn/${encodeURIComponent(urnNo)}/`;
  const normalized = normalizedBase.replace(/\/+$/, "");
  if (!normalized.startsWith(prefix)) return "quick-view";
  const segment = normalized.slice(prefix.length).split("/")[0] || "quick-view";
  const match = RENEW_PROCESS_TABS.find((t) => t.segment === segment);
  return match?.id ?? "quick-view";
}

function RenewProcessShellBody({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    urnNo,
    urnStatus,
    renewalCycleId,
    urnDetails,
    quickView,
    loading,
    loadError,
    detailsLoadError,
  } = useRenewalContext();
  const { tabReviewData, getReviewStatus } = useRenewAdminProcessReview();

  const activeTab = activeTabFromPathname(pathname, urnNo);
  const tabsUnlocked = canAdminAccessRenewProcessTabs(urnStatus);
  const paymentTab = RENEW_PROCESS_TABS.find((t) => t.id === "payment");

  useEffect(() => {
    if (loading || !urnNo) return;
    const isAlwaysOpen = activeTab === "quick-view" || activeTab === "payment";
    if (!isAlwaysOpen && !tabsUnlocked && paymentTab) {
      const href = renewTabHref(urnNo, paymentTab);
      const cycle = renewalCycleId?.trim();
      const url = cycle ? `${href}?renewalCycleId=${encodeURIComponent(cycle)}` : href;
      router.replace(nextAdminRoute(url));
    }
  }, [activeTab, tabsUnlocked, loading, urnNo, router, paymentTab, renewalCycleId]);

  const detailsView = useMemo(
    () => buildRenewUrnDetailsView(urnDetails, renewalCycleId),
    [urnDetails, renewalCycleId]
  );

  const categoryName = useMemo(() => {
    const fromDetails = detailsView?.categoryName;
    if (fromDetails && fromDetails !== "—") return fromDetails;
    return String(
      (quickView?.category as Record<string, unknown> | undefined)?.categoryName ??
        (quickView?.category as Record<string, unknown> | undefined)?.name ??
        ""
    ).trim();
  }, [detailsView, quickView]);

  const manufacturerName = detailsView?.manufacturerName ?? "—";

  const documentCount = useMemo(() => {
    if (detailsView?.documents.length) return detailsView.documents.length;
    const raw = quickView?.all_renew_product_documents ?? quickView?.documents ?? [];
    return Array.isArray(raw) ? raw.length : 0;
  }, [detailsView, quickView]);

  const payments = (detailsView?.payments ?? quickView?.payments) as unknown[] | undefined;
  const renewPayment = useMemo(
    () => pickRenewPayment(quickView, renewalCycleId) ?? pickRenewPayment({ payments }, renewalCycleId),
    [quickView, payments, renewalCycleId]
  );

  const workflowIndex = milestoneIndexForRenewUrnStatus(urnStatus);
  const summary = tabReviewData?.summary;

  const renewStats = useMemo((): UrnDetailsStatItem[] => {
    const progressPct = summary?.totalRequired
      ? Math.round(
          (((summary.approved ?? 0) + (summary.rejected ?? 0)) / summary.totalRequired) * 100
        )
      : Math.round((workflowIndex / Math.max(renewWorkflowLabels.length - 1, 1)) * 100);

    const renewFeeNum = readRenewPaymentAmount(renewPayment);

    return [
      {
        label: "Progress",
        value: `${progressPct}%`,
        sub: summary?.totalRequired
          ? `${(summary.approved ?? 0) + (summary.rejected ?? 0)}/${summary.totalRequired} sections`
          : `Workflow step ${workflowIndex + 1} of ${renewWorkflowLabels.length}`,
        icon: CheckCircle,
        iconClassName: "text-[#15803d]",
        iconBgClassName: "bg-emerald-50 dark:bg-emerald-950/50",
      },
      {
        label: "Approved",
        value: String(summary?.approved ?? 0),
        sub: "Sections signed off",
        icon: Award,
        iconClassName: "text-[#15803d]",
        iconBgClassName: "bg-emerald-50 dark:bg-emerald-950/50",
      },
      {
        label: "Downloads",
        value: String(documentCount),
        sub: documentCount === 1 ? "Document available" : "Documents available",
        icon: Download,
        iconClassName: "text-blue-600 dark:text-blue-400",
        iconBgClassName: "bg-blue-50 dark:bg-blue-950/40",
      },
      {
        label: "Total Payment",
        value: renewFeeNum > 0 ? formatInrCompact(renewFeeNum) : "—",
        sub: manufacturerName !== "—" ? manufacturerName : categoryName || "Renewal cycle",
        icon: CreditCard,
        iconClassName: "text-amber-600 dark:text-amber-400",
        iconBgClassName: "bg-amber-50 dark:bg-amber-950/40",
      },
    ];
  }, [summary, workflowIndex, documentCount, renewPayment, manufacturerName, categoryName]);

  const sidebarTabs = useMemo((): RenewSidebarTabMeta[] => {
    const cycle = renewalCycleId?.trim();
    return RENEW_PROCESS_TABS.map((tab) => {
      const meta = getRenewProcessTabMeta(tab.id);
      const isAlwaysOpen = tab.id === "quick-view" || tab.id === "payment";
      const isLocked = !isAlwaysOpen && !tabsUnlocked;
      const hrefBase = nextAdminRoute(renewTabHref(urnNo, tab));
      const href = cycle ? `${hrefBase}?renewalCycleId=${encodeURIComponent(cycle)}` : hrefBase;

      return {
        ...meta,
        href,
        reviewVisual: renewProcessTabReviewVisual(tab.id, urnStatus, tabsUnlocked, getReviewStatus),
        disabled: isLocked,
        lockReason: isLocked
          ? "Unlocks when vendor submits renewal forms for admin review (URN status 15)."
          : null,
      };
    });
  }, [urnNo, urnStatus, tabsUnlocked, renewalCycleId, getReviewStatus]);

  const activeTabMeta = useMemo(() => getRenewProcessTabMeta(activeTab), [activeTab]);
  const activeTabReviewVisual = useMemo(
    () => renewProcessTabReviewVisual(activeTab, urnStatus, tabsUnlocked, getReviewStatus),
    [activeTab, urnStatus, tabsUnlocked, getReviewStatus]
  );

  useEffect(() => {
    for (const tab of sidebarTabs) {
      if (tab.disabled || tab.id === activeTab) continue;
      router.prefetch(tab.href);
    }
  }, [sidebarTabs, activeTab, router]);

  return (
    <div className={urnDetailsTheme.pageShell}>
      <UrnDetailsPageHeader
        title="Renewal Review"
        urn={urnNo}
        subtitle={
          manufacturerName && manufacturerName !== "—"
            ? `${manufacturerName}${categoryName ? ` · ${categoryName}` : ""}`
            : categoryName || undefined
        }
        listBreadcrumbLabel="Renew Products"
        listBreadcrumbHref={nextAdminRoute("/dashboard/products/renew")}
        statusLabel={tabsUnlocked ? "Under review" : "Awaiting vendor"}
        statusTone={tabsUnlocked ? "pending" : "pending"}
        stats={renewStats}
        onBack={() => router.push(nextAdminRoute("/dashboard/products/renew"))}
      />

      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden lg:grid lg:min-h-0 lg:grid-cols-[232px_minmax(0,1fr)]">
        <RenewProcessSidebar tabs={sidebarTabs} activeTab={activeTab} />

        <section className={urnDetailsTheme.contentSection}>
          <UrnDetailsTabHeader
            label={activeTabMeta.label}
            icon={activeTabMeta.icon}
            reviewVisual={activeTabReviewVisual}
            showReviewBadge={activeTab !== "payment"}
          />

          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
            {loading ? (
              <div className={cn(urnDetailsTheme.panel, "py-16 text-center text-sm text-muted-foreground")}>
                <Loader2 className="mx-auto mb-3 h-6 w-6 animate-spin text-primary" />
                Loading renewal details...
              </div>
            ) : loadError ? (
              <div className="rounded-lg border border-warning/30 bg-warning-soft/30 px-4 py-3 text-sm text-foreground">
                {loadError}
              </div>
            ) : (
              <>
                {detailsLoadError ? (
                  <div className="mb-4 rounded-lg border border-warning/30 bg-warning-soft/30 px-4 py-3 text-sm text-foreground">
                    {detailsLoadError}
                  </div>
                ) : null}
                {children}
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

function RenewProcessCycleSync() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { renewalCycleId, loading } = useRenewalContext();

  useEffect(() => {
    const cycle = renewalCycleId?.trim();
    if (loading || !cycle || searchParams.get("renewalCycleId")?.trim() === cycle) return;
    const params = new URLSearchParams(searchParams.toString());
    params.set("renewalCycleId", cycle);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }, [renewalCycleId, pathname, router, searchParams, loading]);

  return null;
}

export default function RenewProcessShell({ children }: { children: React.ReactNode }) {
  return (
    <RenewAdminProcessReviewProvider>
      <RenewProcessCycleSync />
      <RenewProcessShellBody>{children}</RenewProcessShellBody>
    </RenewAdminProcessReviewProvider>
  );
}
