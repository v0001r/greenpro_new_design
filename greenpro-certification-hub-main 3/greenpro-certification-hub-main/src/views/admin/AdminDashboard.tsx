"use client";

import { PortalPage } from "@/components/portal";
import { DashboardV2Header } from "@/components/admin/dashboard/v2/dashboard-header";
import { DashboardOverviewStrip } from "@/components/admin/dashboard/v2/dashboard-overview-strip";
import { DashboardKpiGrid } from "@/components/admin/dashboard/v2/kpi-grid";
import { KpiChartsRow } from "@/components/admin/dashboard/v2/kpi-charts-row";
import { DashboardDetailsRow } from "@/components/admin/dashboard/v2/dashboard-details-row";
import { DashboardPaymentInsights } from "@/components/admin/dashboard/v2/dashboard-payment-insights";
import { FadeIn } from "@/components/admin/dashboard/v2/fade-in";
import { FunnelSection } from "@/components/admin/dashboard/v2/funnel-section";
import { SustainabilitySection } from "@/components/admin/dashboard/v2/sustainability-section";
import { AlertsSection } from "@/components/admin/dashboard/v2/alerts-section";
import { TimeMetricSection } from "@/components/admin/dashboard/v2/time-metric-section";
import {
  RevenueTrendChart,
  RevenueGrowthChart,
  VendorDonutChart,
  OnlineOfflineChart,
  CategoryHorizontalChart,
  TimeAtStageChart,
  RejectionTrendChart,
  RejectionReasonsChart,
  VisitorAnalyticsChart,
} from "@/components/admin/dashboard/v2/charts";
import { DashboardDataProvider } from "@/components/admin/dashboard/v2/dashboard-data-provider";
import { equalHeightGridClass } from "@/components/admin/dashboard/v2/dashboard-layout";
import { cn } from "@/lib/utils";

const AdminDashboard = () => {
  return (
    <DashboardDataProvider>
    <PortalPage className={cn("w-full bg-[#F4F5F7] -m-5 min-h-[calc(100vh-3.25rem)] p-5 pb-16")}>
      <div className="w-full space-y-5">
        <FadeIn>
          <DashboardV2Header />
        </FadeIn>

        <FadeIn delay={0.04}>
          <DashboardOverviewStrip />
        </FadeIn>

        <FadeIn delay={0.05}>
          <DashboardKpiGrid />
        </FadeIn>

        <FadeIn delay={0.06}>
          <DashboardDetailsRow />
        </FadeIn>

        <FadeIn delay={0.07}>
          <KpiChartsRow />
        </FadeIn>

        <FadeIn delay={0.075}>
          <DashboardPaymentInsights />
        </FadeIn>

        <FadeIn delay={0.09}>
          <RevenueTrendChart />
        </FadeIn>

        <div className={equalHeightGridClass}>
          <FadeIn delay={0.1}>
            <RevenueGrowthChart />
          </FadeIn>
          <FadeIn delay={0.12}>
            <VendorDonutChart />
          </FadeIn>
        </div>

        <div className={equalHeightGridClass}>
          <FadeIn delay={0.14}>
            <OnlineOfflineChart />
          </FadeIn>
          <FadeIn delay={0.16}>
            <CategoryHorizontalChart />
          </FadeIn>
        </div>

        <FadeIn delay={0.18}>
          <FunnelSection />
        </FadeIn>

        <div className={equalHeightGridClass}>
          <FadeIn delay={0.2}>
            <TimeAtStageChart />
          </FadeIn>
          <FadeIn delay={0.22}>
            <TimeMetricSection />
          </FadeIn>
        </div>

        <div className={equalHeightGridClass}>
          <FadeIn delay={0.24}>
            <RejectionTrendChart />
          </FadeIn>
          <FadeIn delay={0.26}>
            <RejectionReasonsChart />
          </FadeIn>
        </div>

        <FadeIn delay={0.28}>
          <SustainabilitySection />
        </FadeIn>

        <FadeIn delay={0.3}>
          <AlertsSection />
        </FadeIn>

        <FadeIn delay={0.32}>
          <VisitorAnalyticsChart />
        </FadeIn>
      </div>
    </PortalPage>
    </DashboardDataProvider>
  );
};

export default AdminDashboard;
