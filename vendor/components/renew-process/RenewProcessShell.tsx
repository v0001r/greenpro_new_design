'use client';

import Link from 'next/link';
import { useEffect, useMemo } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  ArrowRight,
  Award,
  CheckCircle,
  DollarSign,
  Files,
  Home,
  Loader2,
} from 'lucide-react';
import MainLayout from '@/components/layout/MainLayout';
import VendorUrnDetailsStatBar, {
  type VendorUrnDetailsStatItem,
} from '@/components/urn-details/VendorUrnDetailsStatBar';
import VendorUrnDetailsTabHeader from '@/components/urn-details/VendorUrnDetailsTabHeader';
import VendorUrnDetailsPageHeader from '@/components/urn-details/VendorUrnDetailsPageHeader';
import { urnDetailsTheme, type UrnTabReviewVisual } from '@/components/urn-details/urnDetailsTheme';
import { useRenewalContext } from '@/context/RenewalContext';
import { VendorTabResubmitContext } from '@/context/VendorTabResubmitContext';
import { RENEW_PROCESS_TABS, renewTabHref, type RenewTabId } from '@/lib/renew/constants';
import { buildRenewVendorQuickViewDocumentRows } from '@/lib/renew/renewQuickViewDocuments';
import { formatQuickViewAmount } from '@/lib/quickViewHelpers';
import {
  readRenewQuickViewFeeAmount,
  resolveRenewPayment,
} from '@/lib/renew/payments';
import { buildRenewUrnDetailsView } from '@/lib/renew/renewUrnDetailsView';
import {
  buildRenewSequentialTabFilledState,
  canVendorAccessRenewTab,
  firstAccessibleRenewTabId,
  getRenewTabLockReason,
  SEQUENTIAL_RENEW_PROCESS_TABS,
  shouldRedirectLockedRenewTab,
} from '@/lib/renew/renewSequentialTabAccess';
import { milestoneIndexForRenewUrnStatus, renewWorkflowLabels } from '@/lib/renew/renewWorkflowSteps';
import { stripVendorBasePath, vendorRoute } from '@/lib/publicPath';
import RenewProcessSidebar, { type RenewSidebarTabMeta } from './RenewProcessSidebar';
import { getRenewProcessTabMeta } from './renewProcessTabs';
import { getRenewTabResubmitUploadPolicy } from '@/lib/renew/renewTabResubmit';

function activeTabFromPathname(pathname: string, urnNo: string): RenewTabId {
  const prefix = `/renew-process/${encodeURIComponent(urnNo)}/`;
  const normalized = stripVendorBasePath(pathname).replace(/\/+$/, '');
  if (!normalized.startsWith(prefix)) return 'quick-view';
  const segment = normalized.slice(prefix.length).split('/')[0] || 'quick-view';
  const match = RENEW_PROCESS_TABS.find((t) => t.segment === segment);
  return match?.id ?? 'quick-view';
}

function renewTabReviewVisual(
  tabId: RenewTabId,
  urnStatus: number,
  filledState: Record<string, boolean>,
  isAccessible: boolean,
  renewPayment: ReturnType<typeof resolveRenewPayment>
): UrnTabReviewVisual {
  if (tabId === 'quick-view') return 'neutral';
  if (!isAccessible) return 'neutral';

  if (tabId === 'payment') {
    const ps = Number(renewPayment?.paymentStatus ?? renewPayment?.payment_status ?? -1);
    if (ps === 2) return 'approved';
    if (ps === 1) return 'pending';
    if (ps === 3) return 'rejected';
    return 'neutral';
  }

  if (SEQUENTIAL_RENEW_PROCESS_TABS.includes(tabId as (typeof SEQUENTIAL_RENEW_PROCESS_TABS)[number])) {
    return filledState[tabId] ? 'approved' : 'pending';
  }

  return 'neutral';
}

export default function RenewProcessShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    urnNo,
    urnStatus,
    urnDetails,
    quickView,
    renewalCycleId,
    loading,
    loadError,
    detailsLoadError,
    vendorTabReviewGuidance,
  } = useRenewalContext();

  const activeTab = activeTabFromPathname(pathname, urnNo);
  const sequentialFilledState = useMemo(
    () => buildRenewSequentialTabFilledState(urnDetails, quickView),
    [urnDetails, quickView]
  );

  const detailsView = useMemo(
    () => buildRenewUrnDetailsView(urnDetails, renewalCycleId),
    [urnDetails, renewalCycleId]
  );

  const categoryName = useMemo(() => {
    const fromDetails = detailsView?.categoryName;
    if (fromDetails && fromDetails !== '—') return fromDetails;
    return String(
      (quickView?.category as Record<string, unknown> | undefined)?.categoryName ??
        (quickView?.category as Record<string, unknown> | undefined)?.name ??
        ''
    ).trim();
  }, [detailsView, quickView]);

  const manufacturerName = detailsView?.manufacturerName ?? '—';

  const renewPayment = useMemo(
    () => resolveRenewPayment(urnDetails, quickView, renewalCycleId),
    [urnDetails, quickView, renewalCycleId]
  );

  const documentCount = useMemo(() => {
    const raw = detailsView?.documents.length
      ? detailsView.documents
      : (() => {
          const qv = quickView?.all_renew_product_documents ?? quickView?.documents ?? [];
          return Array.isArray(qv) ? qv : [];
        })();
    const payments: unknown[] = [];
    if (renewPayment) payments.push(renewPayment);
    if (Array.isArray(quickView?.payments)) payments.push(...quickView.payments);
    if (detailsView?.payments?.length) payments.push(...detailsView.payments);
    return buildRenewVendorQuickViewDocumentRows(raw, payments, renewalCycleId).length;
  }, [detailsView, quickView, renewPayment, renewalCycleId]);

  const renewalFee = useMemo(
    () => readRenewQuickViewFeeAmount(urnDetails, quickView, renewalCycleId),
    [urnDetails, quickView, renewalCycleId]
  );

  const savedSectionCount = useMemo(
    () => SEQUENTIAL_RENEW_PROCESS_TABS.filter((tabId) => sequentialFilledState[tabId]).length,
    [sequentialFilledState]
  );

  const workflowIndex = milestoneIndexForRenewUrnStatus(urnStatus);

  const renewStats = useMemo((): VendorUrnDetailsStatItem[] => {
    const totalSections = SEQUENTIAL_RENEW_PROCESS_TABS.length;
    const progressPct = totalSections
      ? Math.round((savedSectionCount / totalSections) * 100)
      : Math.round((workflowIndex / Math.max(renewWorkflowLabels.length - 1, 1)) * 100);

    return [
      {
        label: 'Progress',
        value: `${progressPct}%`,
        sub: `${savedSectionCount}/${totalSections} sections saved`,
        icon: CheckCircle,
        iconClassName: 'text-[#15803d]',
      },
      {
        label: 'Sections Saved',
        value: String(savedSectionCount),
        sub: totalSections > savedSectionCount ? `${totalSections - savedSectionCount} remaining` : 'All sections saved',
        icon: Award,
        iconClassName: 'text-[#15803d]',
      },
      {
        label: 'Documents',
        value: String(documentCount),
        sub: 'Uploaded across tabs',
        icon: Files,
        iconClassName: 'text-blue-600',
      },
      {
        label: 'Renewal Fee',
        value: formatQuickViewAmount(renewalFee),
        sub: manufacturerName !== '—' ? manufacturerName : categoryName || 'Renewal cycle',
        icon: DollarSign,
        iconClassName: 'text-amber-600',
      },
    ];
  }, [savedSectionCount, workflowIndex, documentCount, renewalFee, manufacturerName, categoryName]);

  const sidebarTabs = useMemo((): RenewSidebarTabMeta[] => {
    return RENEW_PROCESS_TABS.map((tab) => {
      const meta = getRenewProcessTabMeta(tab.id);
      const isAccessible = canVendorAccessRenewTab(urnStatus, tab.id, sequentialFilledState);
      return {
        ...meta,
        href: vendorRoute(renewTabHref(urnNo, tab)),
        reviewVisual: renewTabReviewVisual(tab.id, urnStatus, sequentialFilledState, isAccessible, renewPayment),
        disabled: !isAccessible,
        lockReason: getRenewTabLockReason(urnStatus, tab.id, sequentialFilledState),
      };
    });
  }, [urnNo, urnStatus, sequentialFilledState, renewPayment]);

  const activeTabMeta = useMemo(() => getRenewProcessTabMeta(activeTab), [activeTab]);
  const blockContentWithError = !urnDetails && !quickView;

  const activeTabReviewVisual = useMemo(
    () =>
      renewTabReviewVisual(
        activeTab,
        urnStatus,
        sequentialFilledState,
        canVendorAccessRenewTab(urnStatus, activeTab, sequentialFilledState),
        renewPayment
      ),
    [activeTab, urnStatus, sequentialFilledState, renewPayment]
  );

  const vendorTabResubmitContextValue = useMemo(
    () => getRenewTabResubmitUploadPolicy(urnStatus, vendorTabReviewGuidance, activeTab),
    [urnStatus, vendorTabReviewGuidance, activeTab]
  );

  useEffect(() => {
    for (const tab of sidebarTabs) {
      if (tab.disabled || tab.id === activeTab) continue;
      router.prefetch(tab.href);
    }
  }, [sidebarTabs, activeTab, router]);

  useEffect(() => {
    if (loading || loadError) return;
    if (!shouldRedirectLockedRenewTab(urnStatus, activeTab, sequentialFilledState)) return;

    const fallbackId = firstAccessibleRenewTabId(urnStatus, sequentialFilledState);
    const fallbackTab =
      RENEW_PROCESS_TABS.find((tab) => tab.id === fallbackId) ?? RENEW_PROCESS_TABS[0];

    if (fallbackTab.id !== activeTab) {
      router.replace(vendorRoute(renewTabHref(urnNo, fallbackTab)));
    }
  }, [loading, loadError, activeTab, urnStatus, sequentialFilledState, urnNo, router]);

  return (
    <MainLayout>
      <div className={`${urnDetailsTheme.pageShell} max-w-full`}>
        <nav className="flex flex-wrap items-center gap-2 text-sm text-gray-500">
          <Link href={vendorRoute('/dashboard')} className="inline-flex text-gray-400 hover:text-gray-600">
            <Home size={16} />
          </Link>
          <ArrowRight size={16} className="text-gray-400" />
          <Link href={vendorRoute('/renew-certification')} className="transition-colors hover:text-[#15803d]">
            Renew Certification
          </Link>
          <ArrowRight size={16} className="text-gray-400" />
          <span className="font-medium text-gray-900">{urnNo}</span>
        </nav>

        <VendorUrnDetailsPageHeader
          subtitle={`${urnNo}${
            manufacturerName && manufacturerName !== '—' ? ` · ${manufacturerName}` : ''
          }${categoryName ? ` · ${categoryName}` : ''}`}
          onBack={() => router.push(vendorRoute('/renew-certification'))}
        />

        <VendorUrnDetailsStatBar stats={renewStats} />

        <div className="flex flex-col items-start gap-6 lg:flex-row">
          <RenewProcessSidebar tabs={sidebarTabs} activeTab={activeTab} />

          <div className="min-w-0 flex-1 space-y-4">
            <VendorUrnDetailsTabHeader
              label={activeTabMeta.label}
              icon={activeTabMeta.icon}
              reviewVisual={activeTabReviewVisual}
              showReviewBadge={false}
            />

            <div className="min-w-0 space-y-6">
              {loading ? (
                <div className={`${urnDetailsTheme.contentCard} py-16 text-center text-sm text-gray-500`}>
                  <Loader2 className="mx-auto mb-3 h-6 w-6 animate-spin text-[#15803d]" />
                  Loading renewal details...
                </div>
              ) : (
                <>
                  {loadError ? (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                      {loadError}
                    </div>
                  ) : null}
                  {detailsLoadError ? (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                      {detailsLoadError}
                    </div>
                  ) : null}
                  {!blockContentWithError ? (
                    <VendorTabResubmitContext.Provider value={vendorTabResubmitContextValue}>
                      {children}
                    </VendorTabResubmitContext.Provider>
                  ) : null}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
