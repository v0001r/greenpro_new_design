import * as SheetPrimitive from "@radix-ui/react-dialog";
import { Sheet, SheetPortal } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

interface PortalSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
  /** Tailwind max-width class, e.g. max-w-[520px] */
  maxWidth?: string;
  className?: string;
}

/** Right slide-over with lighter overlay and smooth motion */
export function PortalSheet({
  open,
  onOpenChange,
  children,
  maxWidth = "max-w-[520px]",
  className,
}: PortalSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetPortal>
        <SheetPrimitive.Overlay
          className={cn(
            "fixed inset-0 z-50 bg-black/35",
            "data-[state=open]:animate-in data-[state=closed]:animate-out",
            "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
            "data-[state=open]:duration-300 data-[state=closed]:duration-200"
          )}
        />
        <SheetPrimitive.Content
          className={cn(
            "fixed inset-y-0 right-0 z-50 flex h-full w-full flex-col gap-0 border-l border-black/[0.06] bg-white p-0 shadow-2xl outline-none",
            "data-[state=open]:animate-in data-[state=closed]:animate-out",
            "data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right",
            "data-[state=open]:duration-300 data-[state=closed]:duration-250 ease-out",
            maxWidth,
            className
          )}
        >
          {children}
        </SheetPrimitive.Content>
      </SheetPortal>
    </Sheet>
  );
}
