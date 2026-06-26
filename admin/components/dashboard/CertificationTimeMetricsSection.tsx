"use client";

import { AvgTimeToCertificationCard } from "@/components/dashboard/AvgTimeToCertificationCard";
import { TimeAtStageCard } from "@/components/dashboard/TimeAtStageCard";
import type { CertificationTiming } from "@/lib/certificationTimingApi";
import { dashboardEqualHeightGridClass } from "@/lib/adminDashboardUi";
import { cn } from "@/lib/cn";

export function CertificationTimeMetricsSection({
  timing,
  loading,
  className,
}: {
  timing: CertificationTiming;
  loading?: boolean;
  className?: string;
}) {
  return (
    <div className={cn(dashboardEqualHeightGridClass, className)}>
      <TimeAtStageCard block={timing.timeAtStage} loading={loading} className="min-w-0" />
      <AvgTimeToCertificationCard
        block={timing.avgTimeToCertification}
        loading={loading}
        className="min-w-0"
      />
    </div>
  );
}
