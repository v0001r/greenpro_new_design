import { cn } from "@/lib/cn";
import { portalIos } from "@/lib/portalUiClasses";

export function PortalDataCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn(portalIos.card, "overflow-hidden", className)}>{children}</div>
  );
}
