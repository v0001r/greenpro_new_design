import { useCallback, useState } from "react";
import { useToast } from "@/hooks/use-toast";

export function useConfirmDelete<T>() {
  const { toast } = useToast();
  const [target, setTarget] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const requestDelete = useCallback((item: T) => {
    setError(null);
    setTarget(item);
  }, []);

  const cancelDelete = useCallback(() => {
    if (loading) return;
    setTarget(null);
    setError(null);
  }, [loading]);

  const executeDelete = useCallback(
    async (perform: () => void | Promise<void>, successMessage?: string) => {
      if (!target) return;
      try {
        setLoading(true);
        setError(null);
        await perform();
        toast({
          title: successMessage ?? "Deleted successfully",
          description: "The item has been removed.",
        });
        setTarget(null);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Unable to complete deletion. Please try again.";
        setError(message);
        toast({
          title: "Delete failed",
          description: message,
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    },
    [target, toast]
  );

  return {
    target,
    isOpen: target !== null,
    loading,
    error,
    requestDelete,
    cancelDelete,
    executeDelete,
    setOpen: (open: boolean) => {
      if (!open) cancelDelete();
    },
  };
}
