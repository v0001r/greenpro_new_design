"use client";

import { useMemo } from "react";
import {
  Award,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Factory,
  FileStack,
  ShieldCheck,
  UserCheck,
  UserX,
  Users,
} from "lucide-react";
import type {
  AdminDashboardMetrics,
  DashboardVisibleSections,
} from "@/lib/adminDashboardMetrics";
import { hasAnyVisibleDashboardSection } from "@/lib/adminDashboardMetrics";
import { DashboardStatCard } from "./DashboardStatCard";

function formatCount(n: number) {
  return new Intl.NumberFormat("en-IN").format(n);
}

function dashValue(loading: boolean, n: number) {
  return loading ? "—" : formatCount(n);
}

function trendForCount(n: number, positiveWhenNonZero = true) {
  if (n <= 0) return { trend: 0, positive: true };
  return { trend: 1.4, positive: positiveWhenNonZero };
}

export function DashboardStatsSection({
  heading,
  children,
}: {
  heading: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-4">
      <h2 className="text-[13px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
        {heading}
      </h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-stretch xl:grid-cols-4 [&>*]:h-full">
        {children}
      </div>
    </section>
  );
}

const EMPTY_VISIBLE_SECTIONS: DashboardVisibleSections = {
  manufacturers: false,
  products: false,
  certification: false,
};

export function AdminDashboardStatsPanels({
  metrics,
  loading,
  visibleSections: visibleSectionsProp,
}: {
  metrics: AdminDashboardMetrics | null;
  loading: boolean;
  /** When omitted, uses metrics.visibleSections from the API (single source of truth). */
  visibleSections?: DashboardVisibleSections;
}) {
  const visibleSections =
    visibleSectionsProp ?? metrics?.visibleSections ?? EMPTY_VISIBLE_SECTIONS;
  const showAnySection = hasAnyVisibleDashboardSection(visibleSections);

  const m = metrics;
  const mf = m?.manufacturers;
  const ps = m?.productSubmissions;
  const bp = m?.certificationProgress.byProductStatus;
  const summary = m?.certificationProgress.summary;

  const manufacturerCards = useMemo(() => {
    const verified = mf?.verified ?? 0;
    const unverified = mf?.unverified ?? 0;
    const verifiedActive = mf?.verifiedActive ?? 0;
    const verifiedInactive = mf?.verifiedInactive ?? 0;
    return [
      {
        title: "Verified manufacturers",
        value: dashValue(loading, verified),
        subtitle: `${formatCount(verifiedActive)} active · ${formatCount(verifiedInactive)} inactive`,
        icon: UserCheck,
        sparkColor: "hsl(142, 72%, 29%)",
        sparkBase: verified,
        ...trendForCount(verified),
      },
      {
        title: "Unverified manufacturers",
        value: dashValue(loading, unverified),
        subtitle: "Awaiting admin verification",
        icon: UserX,
        sparkColor: "hsl(217, 91%, 60%)",
        sparkBase: unverified,
        ...trendForCount(unverified),
      },
      {
        title: "Verified active",
        value: dashValue(loading, verifiedActive),
        subtitle: "Verified with active vendor status",
        icon: ShieldCheck,
        sparkColor: "hsl(38, 92%, 50%)",
        sparkBase: verifiedActive,
        ...trendForCount(verifiedActive),
      },
      {
        title: "Verified inactive",
        value: dashValue(loading, verifiedInactive),
        subtitle: "Verified with inactive vendor status",
        icon: Users,
        sparkColor: "hsl(280, 60%, 50%)",
        sparkBase: verifiedInactive,
        ...trendForCount(verifiedInactive, false),
      },
    ];
  }, [loading, mf]);

  const productCards = useMemo(() => {
    const total = ps?.total ?? 0;
    const urns = ps?.totalUrns ?? 0;
    const pending = bp?.pending ?? 0;
    const approved = bp?.approved ?? 0;
    const certified = bp?.certified ?? 0;
    const rejected = bp?.rejected ?? 0;
    return [
      {
        title: "Product submissions",
        value: dashValue(loading, total),
        subtitle: `${formatCount(urns)} distinct URNs`,
        icon: FileStack,
        sparkColor: "hsl(217, 91%, 60%)",
        sparkBase: total,
        ...trendForCount(total),
      },
      {
        title: "Pending products",
        value: dashValue(loading, pending),
        subtitle: `${formatCount(approved)} approved · ${formatCount(rejected)} rejected`,
        icon: Clock,
        sparkColor: "hsl(45, 80%, 55%)",
        sparkBase: pending,
        ...trendForCount(pending),
      },
      {
        title: "Approved products",
        value: dashValue(loading, approved),
        subtitle: "Approved, not yet certified",
        icon: ClipboardCheck,
        sparkColor: "hsl(38, 92%, 50%)",
        sparkBase: approved,
        ...trendForCount(approved),
      },
      {
        title: "Certified products",
        value: dashValue(loading, certified),
        subtitle: `${formatCount(bp?.expired ?? 0)} expired`,
        icon: CheckCircle2,
        sparkColor: "hsl(142, 72%, 29%)",
        sparkBase: certified,
        ...trendForCount(certified),
      },
    ];
  }, [loading, ps, bp]);

  const certificationCards = useMemo(() => {
    const certified = summary?.certifiedProducts ?? 0;
    const pipeline = summary?.inCertificationPipeline ?? 0;
    const proposal = summary?.proposalPending ?? 0;
    const published = summary?.certificatePublished ?? 0;
    return [
      {
        title: "Certified products",
        value: dashValue(loading, certified),
        subtitle: "Products with certification complete",
        icon: Award,
        sparkColor: "hsl(142, 72%, 29%)",
        sparkBase: certified,
        ...trendForCount(certified),
      },
      {
        title: "In certification pipeline",
        value: dashValue(loading, pipeline),
        subtitle: "Active certification workflows",
        icon: Factory,
        sparkColor: "hsl(217, 91%, 60%)",
        sparkBase: pipeline,
        ...trendForCount(pipeline),
      },
      {
        title: "Proposal pending",
        value: dashValue(loading, proposal),
        subtitle: "URN at proposal stage",
        icon: Clock,
        sparkColor: "hsl(45, 80%, 55%)",
        sparkBase: proposal,
        ...trendForCount(proposal),
      },
      {
        title: "Certificates published",
        value: dashValue(loading, published),
        subtitle: "Certificates issued to manufacturers",
        icon: ShieldCheck,
        sparkColor: "hsl(280, 60%, 50%)",
        sparkBase: published,
        ...trendForCount(published),
      },
    ];
  }, [loading, summary]);

  if (!loading && !showAnySection) {
    return (
      <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 px-6 py-10 text-center dark:border-gray-700 dark:bg-gray-900/40">
        <p className="text-sm text-gray-600 dark:text-gray-400">
          You do not have permission to view dashboard statistics.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {visibleSections.manufacturers ? (
        <DashboardStatsSection heading="Manufacturers">
          {manufacturerCards.map((card) => (
            <DashboardStatCard key={card.title} {...card} loading={loading} />
          ))}
        </DashboardStatsSection>
      ) : null}

      {visibleSections.products ? (
        <DashboardStatsSection heading="Products">
          {productCards.map((card) => (
            <DashboardStatCard key={card.title} {...card} loading={loading} />
          ))}
        </DashboardStatsSection>
      ) : null}

      {visibleSections.certification ? (
        <DashboardStatsSection heading="Certification">
          {certificationCards.map((card) => (
            <DashboardStatCard key={card.title} {...card} loading={loading} />
          ))}
        </DashboardStatsSection>
      ) : null}
    </div>
  );
}
