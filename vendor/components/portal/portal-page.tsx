import { cn } from "@/lib/cn";

export function PortalPage({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("min-w-0 space-y-5", className)}>{children}</div>;
}
