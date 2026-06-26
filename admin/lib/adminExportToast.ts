import { toast } from "@/lib/toast";
import { isAdminProductsExportNoDataMessage } from "@/lib/adminProductsEmptyExport";

export const ADMIN_NO_DATA_TO_EXPORT_MESSAGE = "No data to export.";

export function notifyAdminNoDataToExport(): void {
  toast.error(ADMIN_NO_DATA_TO_EXPORT_MESSAGE);
}

/** Returns false and shows a toast when there is nothing to export. */
export function ensureAdminExportHasData(rowCount: number): boolean {
  if (rowCount > 0) return true;
  notifyAdminNoDataToExport();
  return false;
}

export function isAdminNoDataToExportMessage(message: unknown): boolean {
  const text = String(message ?? "").trim();
  if (!text) return false;
  if (text === ADMIN_NO_DATA_TO_EXPORT_MESSAGE) return true;
  return isAdminProductsExportNoDataMessage(text);
}
