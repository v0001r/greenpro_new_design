import { cn } from "@/lib/utils";
import { portalIos } from "@/lib/portal-ui-classes";
import { motionClass } from "@/lib/motion-presets";
import { dashboardUi, SECTION_META } from "./dashboard-ui";

interface DashboardSectionProps {
  id: string;
  title: string;
  subtitle?: string;
  filters?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function DashboardSection({
  id,
  title,
  subtitle,
  filters,
  children,
  className,
}: DashboardSectionProps) {
  const meta = SECTION_META[id];

  return (
    <section
      id={id}
      className={cn(
        motionClass.fadeIn,
        dashboardUi.sectionCard,
        "scroll-mt-6 overflow-hidden",
        className
      )}
    >
      <div
        className="h-1 w-full"
        style={{ backgroundColor: meta?.accent ?? "#15803D" }}
        aria-hidden
      />

      <div className="p-5 md:p-6">
        <div className="mb-5 flex flex-col gap-4">
          <div className="flex items-start gap-3">
            {meta && meta.number > 0 && (
              <span
                className={dashboardUi.sectionNumber}
                style={{ backgroundColor: `${meta.accent}14`, color: meta.accent }}
              >
                {meta.number}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <h2 className="text-[18px] font-semibold tracking-tight text-[#1C1C1E]">{title}</h2>
              {subtitle && (
                <p className={cn(portalIos.footnote, "mt-1 max-w-2xl leading-relaxed")}>
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          {filters && (
            <div className={dashboardUi.filterTray}>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
                Filters
              </span>
              <div className="flex flex-wrap items-center gap-2">{filters}</div>
            </div>
          )}
        </div>

        <div className="space-y-4">{children}</div>
      </div>
    </section>
  );
}
