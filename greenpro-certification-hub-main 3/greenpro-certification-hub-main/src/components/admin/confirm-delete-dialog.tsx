import { AlertTriangle, Loader2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { portalIos } from "@/lib/portal-ui-classes";
import { cn } from "@/lib/utils";

export interface ConfirmDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: React.ReactNode;
  confirmLabel?: string;
  loading?: boolean;
  error?: string | null;
  onConfirm: () => void;
}

export function ConfirmDeleteDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Delete",
  loading = false,
  error,
  onConfirm,
}: ConfirmDeleteDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={(next) => !loading && onOpenChange(next)}>
      <AlertDialogContent className="max-w-[400px] rounded-[20px] border-black/[0.06] p-0 shadow-2xl">
        <AlertDialogHeader className="space-y-3 px-5 pt-5 text-left">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#FFEBEE]">
            <AlertTriangle className="h-5 w-5 text-[#FF3B30]" />
          </div>
          <AlertDialogTitle className="text-[17px] font-semibold text-[#1C1C1E]">
            {title}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-[14px] leading-snug text-[#8E8E93]">
            {description}
          </AlertDialogDescription>
          {error && (
            <p
              role="alert"
              className="rounded-xl border border-[#FF3B30]/20 bg-[#FFEBEE] px-3 py-2.5 text-[13px] font-medium text-[#FF3B30]"
            >
              {error}
            </p>
          )}
        </AlertDialogHeader>
        <AlertDialogFooter className="flex-row gap-2 border-t border-black/[0.06] px-5 py-4 sm:justify-end">
          <AlertDialogCancel
            disabled={loading}
            className={cn(portalIos.btnSecondary, "mt-0 h-10 rounded-xl")}
          >
            Cancel
          </AlertDialogCancel>
          <Button
            type="button"
            disabled={loading}
            onClick={(e) => {
              e.preventDefault();
              onConfirm();
            }}
            className={cn(
              portalIos.btnPrimary,
              "h-10 rounded-xl bg-[#FF3B30] hover:bg-[#E53935] text-white hover:text-white"
            )}
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Deleting…
              </>
            ) : (
              confirmLabel
            )}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
