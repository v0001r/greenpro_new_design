import { PortalStatsGrid, PortalStatCard } from "@/components/portal";
import { portalIos } from "@/lib/portal-ui-classes";
import { cn } from "@/lib/utils";
import type { KpiMetric } from "./dashboard-types";
import { KPI_CATEGORY_LABELS } from "./dashboard-types";

interface DashboardKpiSectionProps {
  title: string;
  description?: string;
  metrics: KpiMetric[];
  className?: string;
}

export function DashboardKpiSection({
  title,
  description,
  metrics,
  className,
}: DashboardKpiSectionProps) {
  if (metrics.length === 0) return null;

  return (
    <section className={cn("space-y-3", className)}>
      <div>
        <h2 className="text-[15px] font-semibold text-[#1C1C1E]">{title}</h2>
        {description && (
          <p className={cn(portalIos.footnote, "mt-0.5")}>{description}</p>
        )}
      </div>
      <PortalStatsGrid className="sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((m) => (
          <PortalStatCard
            key={m.id}
            label={m.label}
            value={m.value}
            change={m.change}
            changePositive={m.positive}
            icon={m.icon}
            iconWrapperClassName={m.iconBg}
            iconClassName={m.iconColor}
          />
        ))}
      </PortalStatsGrid>
    </section>
  );
}

export function DashboardCategoryHeading({ category }: { category: keyof typeof KPI_CATEGORY_LABELS }) {
  return (
    <h2 className="text-[15px] font-semibold text-[#1C1C1E]">
      {KPI_CATEGORY_LABELS[category]}
    </h2>
  );
}
