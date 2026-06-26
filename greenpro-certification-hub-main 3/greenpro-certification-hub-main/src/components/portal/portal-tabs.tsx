import { TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

export function PortalTabsList({ className, ...props }: React.ComponentProps<typeof TabsList>) {
  return (
    <TabsList
      className={cn(
        "h-auto gap-1 rounded-xl border border-black/[0.05] bg-white p-1 shadow-sm",
        className
      )}
      {...props}
    />
  );
}

export function PortalTabsTrigger({ className, ...props }: React.ComponentProps<typeof TabsTrigger>) {
  return (
    <TabsTrigger
      className={cn(
        "rounded-lg px-4 py-2 text-sm font-medium text-[#6B7280] transition-all duration-200",
        "data-[state=active]:bg-[#DCFCE7] data-[state=active]:text-[#15803D] data-[state=active]:shadow-sm",
        "hover:text-[#111827]",
        className
      )}
      {...props}
    />
  );
}

/** Reference-style segmented pills (solid green active state) */
export function PortalPillTabsList({ className, ...props }: React.ComponentProps<typeof TabsList>) {
  return (
    <TabsList
      className={cn(
        "inline-flex h-auto gap-2 rounded-none border-0 bg-transparent p-0 shadow-none",
        className
      )}
      {...props}
    />
  );
}

export function PortalPillTabsTrigger({ className, ...props }: React.ComponentProps<typeof TabsTrigger>) {
  return (
    <TabsTrigger
      className={cn(
        "inline-flex items-center gap-2 rounded-full border-0 px-5 py-2.5 text-[14px] font-semibold shadow-none transition-all duration-200",
        "bg-transparent text-[#1C1C1E] hover:bg-black/[0.03]",
        "data-[state=active]:bg-[#15803D] data-[state=active]:text-white",
        "data-[state=active]:shadow-[0_2px_10px_rgba(21,128,61,0.28)]",
        "[&_svg]:text-[#8E8E93] data-[state=active]:[&_svg]:text-white",
        className
      )}
      {...props}
    />
  );
}
