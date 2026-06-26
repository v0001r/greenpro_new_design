import { describe, expect, it, vi, beforeEach } from "vitest";
import {
  ADMIN_NO_DATA_TO_EXPORT_MESSAGE,
  ensureAdminExportHasData,
  isAdminNoDataToExportMessage,
} from "./adminExportToast";

vi.mock("@/lib/toast", () => ({
  toast: { error: vi.fn() },
}));

import { toast } from "@/lib/toast";

describe("adminExportToast", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("exports the standard no-data message", () => {
    expect(ADMIN_NO_DATA_TO_EXPORT_MESSAGE).toBe("No data to export.");
  });

  it("returns true when row count is positive", () => {
    expect(ensureAdminExportHasData(3)).toBe(true);
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("shows toast and returns false when row count is zero", () => {
    expect(ensureAdminExportHasData(0)).toBe(false);
    expect(toast.error).toHaveBeenCalledWith(ADMIN_NO_DATA_TO_EXPORT_MESSAGE);
  });

  it("detects no-data export messages", () => {
    expect(isAdminNoDataToExportMessage(ADMIN_NO_DATA_TO_EXPORT_MESSAGE)).toBe(true);
    expect(isAdminNoDataToExportMessage("No products found to export")).toBe(true);
    expect(isAdminNoDataToExportMessage("Network error")).toBe(false);
  });
});
