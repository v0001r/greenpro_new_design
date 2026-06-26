import { cn } from "@/lib/utils";
import { motionClass } from "@/lib/motion-presets";
import { portalIos } from "@/lib/portal-ui-classes";

interface PortalDataCardProps {
  children: React.ReactNode;
  className?: string;
  /** @deprecated No longer used — kept for API compatibility */
  delay?: number;
}

export function PortalDataCard({ children, className }: PortalDataCardProps) {
  return (
    <div className={cn(motionClass.fadeIn, portalIos.card, "overflow-hidden", className)}>
      {children}
    </div>
  );
}
