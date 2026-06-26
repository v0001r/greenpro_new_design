import { Link } from "@/components/Link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Info,
  Sparkles,
  XCircle,
} from "lucide-react";
import { portalIos } from "@/lib/portal-ui-classes";
import { cn } from "@/lib/utils";
import { motionClass } from "@/lib/motion-presets";
import type { DashboardAlert } from "./dashboard-types";

const alertStyles = {
  success: {
    icon: CheckCircle2,
    bg: "bg-[#DCFCE7]/60",
    border: "border-[#15803D]/20",
    iconColor: "text-[#15803D]",
    title: "text-[#166534]",
  },
  warning: {
    icon: AlertTriangle,
    bg: "bg-[#FFF4E5]/80",
    border: "border-[#FF9500]/25",
    iconColor: "text-[#FF9500]",
    title: "text-[#C2410C]",
  },
  danger: {
    icon: XCircle,
    bg: "bg-[#FFEBEE]/80",
    border: "border-[#FF3B30]/20",
    iconColor: "text-[#FF3B30]",
    title: "text-[#B91C1C]",
  },
  info: {
    icon: Info,
    bg: "bg-[#E8F4FF]/80",
    border: "border-[#007AFF]/20",
    iconColor: "text-[#007AFF]",
    title: "text-[#1D4ED8]",
  },
} as const;

interface DashboardAlertsProps {
  alerts: DashboardAlert[];
}

export function DashboardAlerts({ alerts }: DashboardAlertsProps) {
  return (
    <div className={cn(motionClass.fadeIn, portalIos.card, "p-5")}>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-[15px] font-semibold text-[#1C1C1E]">Automated insights</h3>
          <p className={cn(portalIos.footnote, "mt-0.5")}>
            Highlights based on current filters and KPI thresholds
          </p>
        </div>
        <Sparkles className="h-5 w-5 text-[#15803D]" />
      </div>

      <div className="space-y-2.5">
        {alerts.map((alert) => {
          const style = alertStyles[alert.type];
          const Icon = style.icon;
          const content = (
            <div
              className={cn(
                "flex items-start gap-3 rounded-[14px] border p-3.5 transition-colors",
                style.bg,
                style.border,
                alert.href && "hover:brightness-[0.98]"
              )}
            >
              <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", style.iconColor)} />
              <div className="min-w-0 flex-1">
                <p className={cn("text-[13px] font-semibold", style.title)}>{alert.title}</p>
                <p className="mt-0.5 text-[12px] text-[#6B7280]">{alert.message}</p>
              </div>
              {alert.href && (
                <ArrowRight className="h-4 w-4 shrink-0 text-[#C7C7CC]" />
              )}
            </div>
          );

          return alert.href ? (
            <Link key={alert.id} to={alert.href} className="block">
              {content}
            </Link>
          ) : (
            <div key={alert.id}>{content}</div>
          );
        })}
      </div>
    </div>
  );
}
