"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { isAxiosError } from "axios";
import { AdminDashboardAnalytics } from "@/components/dashboard/AdminDashboardAnalytics";
import { CertificationFunnelSection } from "@/components/dashboard/CertificationFunnelSection";
import { CertificationTimeMetricsSection } from "@/components/dashboard/CertificationTimeMetricsSection";
import { RevenueChartsSection } from "@/components/dashboard/RevenueChartsSection";
import { DashboardFiltersBar } from "@/components/dashboard/DashboardFiltersBar";
import { DashboardV2Header } from "@/components/dashboard/DashboardV2Header";
import { DashboardKpiGrid } from "@/components/dashboard/DashboardKpiGrid";
import { DashboardDetailsRow } from "@/components/dashboard/DashboardDetailsRow";
import { DashboardKpiChartsRow } from "@/components/dashboard/DashboardKpiChartsRow";
import { DashboardPaymentInsightsRow } from "@/components/dashboard/DashboardPaymentInsightsRow";
import { DashboardAlertsSection } from "@/components/dashboard/DashboardAlertsSection";
import { FadeIn } from "@/components/dashboard/hub/FadeIn";
import {
  dashboardOverviewErrorMessage,
  fetchDashboardOverview,
  isDashboardOverviewPermissionError,
  type DashboardOverview,
} from "@/lib/adminDashboardOverviewApi";
import { EMPTY_CERTIFICATION_TIMING } from "@/lib/certificationTimingApi";
import { EMPTY_REJECTION_TREND } from "@/lib/rejectionTrendApi";
import { EMPTY_SUSTAINABILITY_CONTRIBUTIONS } from "@/lib/sustainabilityContributionsApi";
import { EMPTY_VISITOR_ANALYTICS } from "@/lib/visitorAnalyticsApi";
import { SustainabilityContributionsCard } from "@/components/dashboard/SustainabilityContributionsCard";
import { VisitorAnalyticsSection } from "@/components/dashboard/VisitorAnalyticsSection";
import {
  DEFAULT_DASHBOARD_FILTER_UI,
  dashboardFilterUiToApi,
  dashboardFilterUiToScope,
  type DashboardFilterUiState,
} from "@/lib/dashboardFilterState";
import {
  fetchDashboardFiltersCatalog,
  mergeFiltersCatalog,
  type DashboardFiltersCatalog,
} from "@/lib/dashboardFiltersApi";
import { DASHBOARD_CANVAS_CLASS, DASHBOARD_PERIOD_TABS } from "@/lib/adminDashboardUi";
import { useRevenueAnalyticsAccess } from "@/hooks/useRevenueAnalyticsAccess";
import { cn } from "@/lib/cn";

export default function AdminDashboard() {
  const { canView: canViewRevenue, resolving: revenueAccessResolving } =
    useRevenueAnalyticsAccess();

  const [filterCatalog, setFilterCatalog] = useState<DashboardFiltersCatalog | null>(null);
  const [filterUi, setFilterUi] = useState<DashboardFilterUiState>(DEFAULT_DASHBOARD_FILTER_UI);
  const [debouncedFilterUi, setDebouncedFilterUi] =
    useState<DashboardFilterUiState>(DEFAULT_DASHBOARD_FILTER_UI);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [activePeriodTab, setActivePeriodTab] = useState<string>("Week");

  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const catalog = useMemo(() => mergeFiltersCatalog(filterCatalog), [filterCatalog]);

  const scopeFilters = useMemo(
    () => dashboardFilterUiToScope(debouncedFilterUi),
    [debouncedFilterUi]
  );

  const overviewParams = useMemo(
    () => dashboardFilterUiToApi(debouncedFilterUi),
    [debouncedFilterUi]
  );

  const headerSummary = useMemo(() => {
    const applied = overview?.appliedFilters?.countsScope;
    if (applied) return String(applied);
    const cards = overview?.kpiCards;
    if (!cards) return undefined;
    const pending = cards.pendingApplications.value;
    const certified = cards.certifiedProducts.value;
    return `${pending.toLocaleString("en-IN")} pending · ${certified.toLocaleString("en-IN")} certified`;
  }, [overview]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const raw = await fetchDashboardFiltersCatalog();
      if (!cancelled) setFilterCatalog(raw);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedFilterUi(filterUi), 300);
    return () => window.clearTimeout(t);
  }, [filterUi]);

  const loadOverview = useCallback(async () => {
    if (revenueAccessResolving) return;

    setLoading(true);
    setError(null);
    setPermissionDenied(false);
    try {
      const data = await fetchDashboardOverview(overviewParams);
      setOverview(data);
    } catch (err) {
      if (isAxiosError(err) && err.response?.status === 401) {
        return;
      }
      if (isDashboardOverviewPermissionError(err)) {
        setPermissionDenied(true);
        setOverview(null);
        return;
      }
      setError(dashboardOverviewErrorMessage(err));
      setOverview(null);
    } finally {
      setLoading(false);
    }
  }, [overviewParams, revenueAccessResolving]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const onPeriodTab = useCallback((tab: (typeof DASHBOARD_PERIOD_TABS)[number]) => {
    setActivePeriodTab(tab.label);
    if (tab.period === "custom") {
      setFiltersOpen(true);
      return;
    }
    setFilterUi((prev) => ({ ...prev, period: tab.period }));
  }, []);

  return (
    <div className={cn(DASHBOARD_CANVAS_CLASS)}>
      <div className="w-full space-y-5">
        <FadeIn>
          <DashboardV2Header
            filterUi={filterUi}
            activeTab={activePeriodTab}
            onPeriodTab={onPeriodTab}
            onToggleFilters={() => setFiltersOpen((o) => !o)}
            filtersOpen={filtersOpen}
            summaryLine={headerSummary}
          />
        </FadeIn>

        {filtersOpen ? (
          <FadeIn delay={0.03}>
            <DashboardFiltersBar
              catalog={catalog}
              value={filterUi}
              onChange={setFilterUi}
              onClose={() => setFiltersOpen(false)}
            />
          </FadeIn>
        ) : null}

        <FadeIn delay={0.05}>
          <DashboardKpiGrid
            cards={overview?.kpiCards ?? null}
            loading={loading}
            permissionDenied={permissionDenied}
            error={error}
            onRetry={() => void loadOverview()}
          />
        </FadeIn>

        <FadeIn delay={0.06}>
          <DashboardPaymentInsightsRow
            paymentStatus={overview?.paymentStatus ?? null}
            overviewLoading={loading}
            scopeFilters={scopeFilters}
            canViewRevenue={canViewRevenue}
          />
        </FadeIn>

        <FadeIn delay={0.07}>
          <DashboardDetailsRow
            recentPayments={overview?.recentPayments ?? []}
            recentApplications={overview?.recentApplications ?? []}
            loading={loading}
          />
        </FadeIn>

        <FadeIn delay={0.08}>
          <DashboardKpiChartsRow
            charts={overview?.charts ?? null}
            loading={loading}
            scopeFilters={scopeFilters}
            canViewRevenue={canViewRevenue}
          />
        </FadeIn>

        <FadeIn delay={0.085}>
          <CertificationFunnelSection
            funnel={overview?.charts.products.certificationFunnel ?? { stages: [], metrics: { conversion: 0, avgDays: null } }}
            loading={loading}
          />
        </FadeIn>

        <FadeIn delay={0.087}>
          <CertificationTimeMetricsSection
            timing={overview?.certificationTiming ?? EMPTY_CERTIFICATION_TIMING}
            loading={loading}
          />
        </FadeIn>

        {canViewRevenue ? (
          <FadeIn delay={0.09}>
            <RevenueChartsSection scopeFilters={scopeFilters} />
          </FadeIn>
        ) : null}

        <FadeIn delay={0.095}>
          <AdminDashboardAnalytics
            scopeFilters={scopeFilters}
            apiFilters={overviewParams}
            rejectionTrendFromOverview={overview?.charts.rejectionTrend ?? EMPTY_REJECTION_TREND}
            loading={loading}
            showVerifiedManufacturers={!canViewRevenue}
          />
        </FadeIn>

        <FadeIn delay={0.098}>
          <SustainabilityContributionsCard
            data={overview?.sustainabilityContributions ?? EMPTY_SUSTAINABILITY_CONTRIBUTIONS}
            loading={loading}
          />
        </FadeIn>

        <FadeIn delay={0.1}>
          <DashboardAlertsSection alerts={overview?.alerts ?? []} loading={loading} />
        </FadeIn>

        <FadeIn delay={0.102}>
          <VisitorAnalyticsSection
            apiFilters={overviewParams}
            overviewData={overview?.visitorAnalytics ?? EMPTY_VISITOR_ANALYTICS}
            overviewLoading={loading}
          />
        </FadeIn>
      </div>
    </div>
  );
}
