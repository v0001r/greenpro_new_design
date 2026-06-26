import { cn } from "@/lib/cn";
import { portalIos } from "@/lib/portalUiClasses";

export function PortalDataCard({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn(portalIos.card, "overflow-hidden dark:bg-gray-900 dark:ring-gray-800", className)}>
      {children}
    </div>
  );
}
