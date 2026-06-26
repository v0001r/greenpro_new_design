import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { portalIos } from "@/lib/portal-ui-classes";
import { cn } from "@/lib/utils";

interface DashboardHeaderProps {
  onRefresh?: () => void;
}

export function DashboardHeader({ onRefresh }: DashboardHeaderProps) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="text-[13px] font-medium text-[#8E8E93]">Analytics</p>
        <h1 className={portalIos.largeTitle}>Dashboard</h1>
      </div>
      <Button
        type="button"
        variant="ghost"
        className={cn(portalIos.btnToolbar, "gap-2")}
        onClick={onRefresh}
      >
        <RefreshCw className="h-4 w-4" />
        <span className="hidden sm:inline">Refresh</span>
      </Button>
    </div>
  );
}
