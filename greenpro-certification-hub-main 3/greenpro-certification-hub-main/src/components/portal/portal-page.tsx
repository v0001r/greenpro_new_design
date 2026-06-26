import { cn } from "@/lib/utils";
import { portalIos } from "@/lib/portal-ui-classes";

export function PortalPage({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("portal-page space-y-5", className)}>{children}</div>;
}

export function PortalStatsGrid({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("grid gap-3 sm:grid-cols-2 xl:grid-cols-4", className)}>{children}</div>
  );
}

export { portalIos };
