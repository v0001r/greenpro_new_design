'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import { PageLayout } from '@/components/ds';
import { DashboardPageBanner } from '@/components/dashboard/dashboard-page-banner';
import { DashboardGlobalUrnSelector } from '@/components/dashboard/dashboard-global-urn-selector';
import { DashboardKpiStrip } from '@/components/dashboard/dashboard-kpi-strip';
import { DashboardCompactJourney } from '@/components/dashboard/dashboard-compact-journey';
import { DashboardPaymentSnapshotCard } from '@/components/dashboard/dashboard-payment-snapshot';
import { DashboardApplicationsPanel } from '@/components/dashboard/dashboard-applications-panel';
import { DashboardPaymentsPanel } from '@/components/dashboard/dashboard-payments-panel';
import { fetchVendorDashboard } from '@/lib/fetchVendorDashboard';
import {
  fetchVendorDashboardApplications,
  type ApplicationRow,
} from '@/lib/vendorDashboardApplications';
import type { VendorDashboardOverview } from '@/lib/vendorDashboardOverviewApi';
import {
  collectUrnOptions,
  computeBreakdownFromOverview,
  computeJourneyActiveStep,
  computeJourneyProgressPercent,
  computePaymentSnapshot,
  computeStatusBreakdown,
  computeUrnBatchSummary,
  exportApplicationsCsv,
  mapProgressToJourneySteps,
  urnStatusFromRows,
} from '@/lib/vendorDashboardBatch';
import type { ProgressTracking } from '@/lib/vendorDashboardProgress';
import { EMPTY_PROGRESS_TRACKING, formatProgressResponsibility } from '@/lib/vendorDashboardProgress';
import { paymentService, type Payment } from '@/services/payment.service';
import { vendorRoute } from '@/lib/publicPath';

export function VendorDashboardBatch({
  overview,
  vendorName,
  loading: overviewLoading,
}: {
  overview: VendorDashboardOverview;
  vendorName?: string;
  loading?: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeUrn = searchParams.get('urn')?.trim() ?? '';

  const [progress, setProgress] = useState<ProgressTracking>(EMPTY_PROGRESS_TRACKING);
  const [applications, setApplications] = useState<ApplicationRow[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [batchLoading, setBatchLoading] = useState(true);
  const fetchSeq = useRef(0);

  const setActiveUrn = useCallback(
    (urn: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (urn) params.set('urn', urn);
      else params.delete('urn');
      const qs = params.toString();
      router.replace(qs ? `${vendorRoute('/dashboard')}?${qs}` : vendorRoute('/dashboard'), {
        scroll: false,
      });
    },
    [router, searchParams]
  );

  const loadBatchData = useCallback(async (urn: string) => {
    const seq = ++fetchSeq.current;
    setBatchLoading(true);
    try {
      const [dash, apps, payResult] = await Promise.all([
        fetchVendorDashboard(urn || undefined),
        fetchVendorDashboardApplications({ urn: urn || undefined, limit: 100 }),
        paymentService.getPayments(1, 50, {
          search: urn || undefined,
          sort: 'desc',
        }),
      ]);
      if (seq !== fetchSeq.current) return;
      setProgress(dash.progressTracking ?? EMPTY_PROGRESS_TRACKING);
      setApplications(apps.rows);
      setPayments(payResult.payments ?? []);
    } catch (error: unknown) {
      if (seq !== fetchSeq.current) return;
      console.error('Dashboard batch load failed:', error);
      toast.error('Failed to load dashboard details');
    } finally {
      if (seq === fetchSeq.current) setBatchLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBatchData(activeUrn);
  }, [activeUrn, loadBatchData]);

  const urnOptions = useMemo(
    () =>
      collectUrnOptions(
        overview,
        progress,
        applications.map((r) => r.urn_no ?? '').filter(Boolean)
      ),
    [overview, progress, applications]
  );

  const urnBatchCount =
    overview.kpiCards.find((c) => c.key === 'urnsGenerated')?.value ?? urnOptions.length;

  const breakdown = useMemo(() => {
    if (activeUrn && applications.length) return computeStatusBreakdown(applications);
    return computeBreakdownFromOverview(overview);
  }, [activeUrn, applications, overview]);

  const urnSummary = useMemo(() => {
    if (!activeUrn || !applications.length) return null;
    return computeUrnBatchSummary(applications);
  }, [activeUrn, applications]);

  const paymentSnapshot = useMemo(() => computePaymentSnapshot(payments), [payments]);

  const journeySteps = useMemo(() => mapProgressToJourneySteps(progress), [progress]);
  const activeStep = computeJourneyActiveStep(journeySteps);
  const totalSteps = journeySteps.length || progress.progressSteps.length || 6;
  const progressPercent = computeJourneyProgressPercent(journeySteps, progress.percentComplete);

  const urnStatus = urnStatusFromRows(activeUrn, applications);
  const nextStep = progress.nextStep;

  const handleExport = () => {
    exportApplicationsCsv(applications);
    toast.success('Applications exported');
  };

  const loading = overviewLoading || batchLoading;

  return (
    <PageLayout>
      <DashboardPageBanner
        vendorName={vendorName}
        breakdown={breakdown}
        progressPercent={progressPercent}
        activeStep={activeStep}
        totalSteps={totalSteps}
      />

      <div className="sticky top-0 z-10 -mx-1 bg-background/95 px-1 pb-3 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <DashboardGlobalUrnSelector
          urn={activeUrn}
          urnOptions={urnOptions}
          statusLabel={urnStatus.label}
          statusTone={urnStatus.tone}
          onUrnChange={setActiveUrn}
        />
      </div>

      <DashboardKpiStrip
        activeUrn={activeUrn}
        breakdown={breakdown}
        urnSummary={urnSummary}
        paymentSnapshot={paymentSnapshot}
        urnBatchCount={urnBatchCount}
      />

      <div className="grid min-w-0 gap-4 lg:grid-cols-2 lg:items-stretch">
        <DashboardCompactJourney
          steps={journeySteps}
          activeStep={activeStep}
          totalSteps={totalSteps}
          progressPercent={progressPercent}
          nextAction={nextStep?.activity ?? 'All steps complete'}
          nextActionDetail={
            nextStep
              ? `${formatProgressResponsibility(nextStep.responsibility)} needs to complete this step for the active URN batch.`
              : 'Your certification workflow is fully complete for the current selection.'
          }
          activeUrn={activeUrn || progress.urnNo || ''}
        />
        <DashboardPaymentSnapshotCard snapshot={paymentSnapshot} activeUrn={activeUrn} />
      </div>

      <div className="grid min-w-0 grid-cols-1 items-stretch gap-6 xl:grid-cols-2">
        <div className="flex min-w-0 max-w-full flex-col overflow-hidden">
          <DashboardApplicationsPanel
            rows={applications}
            activeUrn={activeUrn}
            loading={loading}
            onExport={handleExport}
          />
        </div>
        <div className="flex min-w-0 max-w-full flex-col overflow-hidden">
          <DashboardPaymentsPanel payments={payments} activeUrn={activeUrn} loading={loading} />
        </div>
      </div>
    </PageLayout>
  );
}
