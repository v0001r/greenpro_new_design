import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api", () => ({
  api: {
    get: vi.fn(),
  },
}));

import {
  auditLogChangeEntries,
  auditLogComparisonEntries,
  auditLogCreatedAt,
  auditLogDeletedValueEntries,
  auditLogDescription,
  auditLogHasDetailValues,
  auditLogModuleLabel,
  auditLogNewValueEntries,
  auditLogOldValueEntries,
  auditLogValueEntries,
  buildAuditLogModuleOptions,
  consolidateAuditLogEntries,
  fetchAuditLogEntries,
  fetchCompleteAuditLogTimeline,
  isAuditDeleteAction,
  normalizeAuditValues,
  safeAuditText,
  sortAuditLogEntriesDescending,
  type AuditLogEntry,
} from "@/lib/auditLogApi";
import { api } from "@/lib/api";

describe("auditLogApi", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("sorts audit records by created_at descending without removing repeated ids", () => {
    const rows: AuditLogEntry[] = [
      { _id: "same", created_at: "2026-06-09T08:00:00.000Z", action_type: "create" },
      { _id: "same", created_at: "2026-06-09T09:00:00.000Z", action_type: "update" },
      { _id: "other", occurred_at: "2026-06-09T07:00:00.000Z", action_type: "approve" },
    ];

    const sorted = sortAuditLogEntriesDescending(rows);

    expect(sorted.map((row) => row.action_type)).toEqual(["update", "create", "approve"]);
    expect(sorted).toHaveLength(3);
  });

  it("consolidates related audit records by request correlation id", () => {
    const rows: AuditLogEntry[] = [
      {
        _id: "older-related",
        created_at: "2026-06-09T08:00:00.000Z",
        action_type: "create",
        request: { correlation_id: "req-1" },
      },
      {
        _id: "standalone",
        created_at: "2026-06-09T09:00:00.000Z",
        action_type: "approve",
      },
      {
        _id: "newer-related",
        created_at: "2026-06-09T10:00:00.000Z",
        action_type: "update",
        request: { correlation_id: "req-1" },
      },
    ];

    const consolidated = consolidateAuditLogEntries(rows);

    expect(consolidated.map((row) => row._id)).toEqual(["newer-related", "standalone"]);
    expect(consolidated[0]?.related_count).toBe(2);
    expect(consolidated[0]?.related_entries?.map((row) => row._id)).toEqual([
      "newer-related",
      "older-related",
    ]);
  });

  it("keeps uncorrelated audit records as separate timeline rows", () => {
    const rows: AuditLogEntry[] = [
      { _id: "a", created_at: "2026-06-09T08:00:00.000Z", action_type: "update" },
      { _id: "b", created_at: "2026-06-09T09:00:00.000Z", action_type: "update" },
    ];

    expect(consolidateAuditLogEntries(rows).map((row) => row._id)).toEqual(["b", "a"]);
  });

  it("preserves grouped event values in consolidated details", () => {
    const [grouped] = consolidateAuditLogEntries([
      {
        _id: "create",
        created_at: "2026-06-09T08:00:00.000Z",
        action_type: "create",
        request: { correlation_id: "req-2" },
        new_values: { productName: "Green Tile" },
      },
      {
        _id: "update",
        created_at: "2026-06-09T09:00:00.000Z",
        action_type: "update",
        request: { correlation_id: "req-2" },
        new_values: { status: "submitted" },
      },
    ]);

    expect(auditLogNewValueEntries(grouped!)).toEqual([
      ["Update 1 - status", "submitted"],
      ["Create 2 - productName", "Green Tile"],
    ]);
  });

  it("falls back to createdAt and occurred_at for timeline timestamps", () => {
    expect(auditLogCreatedAt({ _id: "a", createdAt: "2026-06-09T10:00:00.000Z" })).toBe(
      "2026-06-09T10:00:00.000Z"
    );
    expect(auditLogCreatedAt({ _id: "b", occurred_at: "2026-06-09T09:00:00.000Z" })).toBe(
      "2026-06-09T09:00:00.000Z"
    );
  });

  it("uses API module_name before the generic module fallback", () => {
    expect(auditLogModuleLabel({ _id: "proposal", module: "other", module_name: "Proposal" })).toBe(
      "Proposal"
    );
  });

  it("formats a meaningful module value instead of hiding it as Other", () => {
    expect(auditLogModuleLabel({ _id: "proposal", module: "registration_proposal" })).toBe(
      "Registration Proposal"
    );
  });

  it("uses API-provided module label variants", () => {
    expect(auditLogModuleLabel({ _id: "category-label", module: "categories", module_label: "Category" })).toBe(
      "Category"
    );
    expect(auditLogModuleLabel({ _id: "sector-label", module: "manage-sectors", moduleDisplay: "Sector" })).toBe(
      "Sector"
    );
    expect(auditLogModuleLabel({ _id: "standard-label", module: "manage-standards", moduleLabel: "Standard" })).toBe(
      "Standard"
    );
  });

  it("falls back to Category, Sector, and Standard names for known module keys", () => {
    expect(auditLogModuleLabel({ _id: "category", module: "categories" })).toBe("Category");
    expect(auditLogModuleLabel({ _id: "sector", module: "manage-sectors" })).toBe("Sector");
    expect(auditLogModuleLabel({ _id: "standard", module: "manage-standards" })).toBe("Standard");
  });

  it("falls back to Other only when no meaningful module label exists", () => {
    expect(auditLogModuleLabel({ _id: "unknown", module: "other" })).toBe("Other");
    expect(auditLogModuleLabel({ _id: "missing" })).toBe("Other");
  });

  it("builds module filter options from audit API rows", () => {
    expect(
      buildAuditLogModuleOptions([
        { _id: "product", module: "product", module_name: "Product" },
        { _id: "proposal", module: "proposal", module_name: "Proposal" },
        { _id: "category", module: "categories", module_label: "Category" },
        { _id: "sector", module: "manage-sectors", moduleDisplay: "Sector" },
        { _id: "standard", module: "manage-standards", moduleLabel: "Standard" },
        { _id: "product-2", module: "product", module_name: "Product Management" },
      ])
    ).toEqual([
      { value: "categories", label: "Category" },
      { value: "product", label: "Product" },
      { value: "proposal", label: "Proposal" },
      { value: "manage-sectors", label: "Sector" },
      { value: "manage-standards", label: "Standard" },
    ]);
  });

  it("includes related entries when building module filter options", () => {
    const [grouped] = consolidateAuditLogEntries([
      {
        _id: "product",
        module: "product",
        module_name: "Product",
        created_at: "2026-06-09T08:00:00.000Z",
        request: { correlation_id: "req-modules" },
      },
      {
        _id: "proposal",
        module: "proposal",
        module_name: "Proposal",
        created_at: "2026-06-09T09:00:00.000Z",
        request: { correlation_id: "req-modules" },
      },
    ]);

    expect(buildAuditLogModuleOptions([grouped!])).toEqual([
      { value: "product", label: "Product" },
      { value: "proposal", label: "Proposal" },
    ]);
  });

  it("handles null and missing audit value payloads without crashing", () => {
    expect(normalizeAuditValues(null)).toBeNull();
    expect(normalizeAuditValues(undefined)).toBeNull();
    expect(auditLogValueEntries(null)).toEqual([]);
    expect(auditLogValueEntries(undefined)).toEqual([]);
    expect(auditLogHasDetailValues({ _id: "create", old_values: null, new_values: null })).toBe(false);
  });

  it("parses JSON string audit values and renders product create payloads safely", () => {
    const entries = auditLogValueEntries('{"productName":"Green Tile","status":"draft"}');
    expect(entries).toEqual([
      ["productName", "Green Tile"],
      ["status", "draft"],
    ]);
    expect(
      auditLogHasDetailValues({
        _id: "product-create",
        module: "product",
        action_type: "create",
        old_values: null,
        new_values: '{"productName":"Green Tile"}',
      })
    ).toBe(true);
  });

  it("uses transformed audit values before raw id values", () => {
    const row: AuditLogEntry = {
      _id: "transformed",
      old_values: {
        category_id: "665f1bb27c9d0d4473b6f111",
      },
      new_values: {
        category_id: "665f1bb27c9d0d4473b6f222",
      },
      transformed_old_values: {
        category: "Old Category",
      },
      transformed_new_values: {
        category: "New Category",
      },
    };

    expect(auditLogOldValueEntries(row)).toEqual([["category", "Old Category"]]);
    expect(auditLogNewValueEntries(row)).toEqual([["category", "New Category"]]);
  });

  it("accepts alternate transformed value shapes from the API", () => {
    const row: AuditLogEntry = {
      _id: "display-values",
      old_values: { vendor_id: "665f1bb27c9d0d4473b6f111" },
      new_values: { vendor_id: "665f1bb27c9d0d4473b6f222" },
      changes: { vendor_id: ["665f1bb27c9d0d4473b6f111", "665f1bb27c9d0d4473b6f222"] },
      display_values: {
        old_values: { vendor: "Old Vendor" },
        new_values: { vendor: "New Vendor" },
        changes: { vendor: "Old Vendor -> New Vendor" },
      },
    };

    expect(auditLogOldValueEntries(row)).toEqual([["vendor", "Old Vendor"]]);
    expect(auditLogNewValueEntries(row)).toEqual([["vendor", "New Vendor"]]);
    expect(auditLogChangeEntries(row)).toEqual([["vendor", "Old Vendor -> New Vendor"]]);
  });

  it("does not show raw id fields when transformed labels are unavailable", () => {
    const row: AuditLogEntry = {
      _id: "raw-ids",
      old_values: {
        _id: "665f1bb27c9d0d4473b6f111",
        vendor_id: "665f1bb27c9d0d4473b6f222",
        categoryId: "665f1bb27c9d0d4473b6f333",
      },
    };

    expect(auditLogOldValueEntries(row)).toEqual([]);
  });

  it("keeps human-readable raw fallback fields when transformed labels are unavailable", () => {
    const row: AuditLogEntry = {
      _id: "raw-labels",
      new_values: {
        productName: "Green Tile",
        valid: true,
        status: "draft",
      },
    };

    expect(auditLogNewValueEntries(row)).toEqual([
      ["productName", "Green Tile"],
      ["valid", "true"],
      ["status", "draft"],
    ]);
  });

  it("hides system-calculated fields returned by the API", () => {
    const row: AuditLogEntry = {
      _id: "system-fields",
      transformed_new_values: {
        productName: "Green Tile",
        createdAt: "2026-06-09T05:30:00.000Z",
        updated_at: "2026-06-09T06:30:00.000Z",
        __v: 2,
        updatedBy: "665f1bb27c9d0d4473b6f333",
      },
    };

    expect(auditLogNewValueEntries(row)).toEqual([["productName", "Green Tile"]]);
  });

  it("shows only changed user-facing fields in old/new comparisons", () => {
    const row: AuditLogEntry = {
      _id: "meaningful-change",
      old_values: {
        productName: "Old Tile",
        status: "draft",
        category: "Flooring",
      },
      new_values: {
        productName: "New Tile",
        status: "draft",
        category: "Flooring",
      },
    };

    expect(auditLogComparisonEntries(row)).toEqual({
      oldEntries: [["productName", "Old Tile"]],
      newEntries: [["productName", "New Tile"]],
    });
  });

  it("uses status labels returned by the API instead of numeric status values", () => {
    const row: AuditLogEntry = {
      _id: "status-labels",
      new_values: {
        status: 2,
        status_label: "Approved",
        vendor_status: 1,
        vendor_status_label: "Active",
      },
    };

    expect(auditLogNewValueEntries(row)).toEqual([
      ["status", "Approved"],
      ["vendor_status", "Active"],
    ]);
  });

  it("uses camelCase status labels and suppresses duplicate label fields", () => {
    const row: AuditLogEntry = {
      _id: "camel-status-labels",
      transformed_new_values: {
        productStatus: 3,
        productStatusLabel: "Rejected",
        manufacturerStatus: { value: 1, label: "Verified" },
      },
    };

    expect(auditLogNewValueEntries(row)).toEqual([
      ["productStatus", "Rejected"],
      ["manufacturerStatus", "Verified"],
    ]);
  });

  it("does not render numeric status values when no label is available", () => {
    const row: AuditLogEntry = {
      _id: "numeric-status",
      new_values: {
        status: 1,
        productName: "Green Tile",
      },
    };

    expect(auditLogNewValueEntries(row)).toEqual([["productName", "Green Tile"]]);
  });

  it("ignores empty status transitions", () => {
    const row: AuditLogEntry = {
      _id: "empty-status",
      old_values: {
        status: "",
        productName: "Green Tile",
      },
      new_values: {
        status: null,
        productName: "Green Tile",
      },
    };

    expect(auditLogOldValueEntries(row)).toEqual([["productName", "Green Tile"]]);
    expect(auditLogNewValueEntries(row)).toEqual([["productName", "Green Tile"]]);
    expect(auditLogComparisonEntries(row)).toEqual({
      oldEntries: [],
      newEntries: [],
    });
  });

  it("displays status changes only when a status label is returned", () => {
    const row: AuditLogEntry = {
      _id: "status-label-change",
      old_values: {
        status: "",
      },
      new_values: {
        status: 2,
        status_label: "Approved",
      },
    };

    expect(auditLogComparisonEntries(row)).toEqual({
      oldEntries: [],
      newEntries: [["status", "Approved"]],
    });
  });

  it("displays product name returned by the audit API", () => {
    expect(
      auditLogDescription({
        _id: "root-product-name",
        module: "product",
        product_name: "GreenPro Roof Tile",
        description: "Product updated",
      })
    ).toBe("GreenPro Roof Tile");
  });

  it("uses resource or metadata product names when root product name is absent", () => {
    expect(
      auditLogDescription({
        _id: "resource-product-name",
        module: "product",
        resource: { type: "product", id: "p1", productName: "Resource Product" },
      })
    ).toBe("Resource Product");
    expect(
      auditLogDescription({
        _id: "metadata-product-name",
        module: "product",
        metadata: { product_name: "Metadata Product" },
      })
    ).toBe("Metadata Product");
  });

  it("handles missing product names gracefully", () => {
    expect(
      auditLogDescription({
        _id: "missing-product-name",
        module: "product",
        resource: { type: "product", id: "p1" },
      })
    ).toBe("Product name unavailable");
  });

  it("uses historical old_values and new_values from the audit response snapshot", () => {
    const row: AuditLogEntry = {
      _id: "historical-comparison",
      resource: { id: "current-product-id" },
      old_values: {
        productName: "Historical Old Name",
        status: "draft",
      },
      new_values: {
        productName: "Historical New Name",
        status: "submitted",
      },
    };

    expect(auditLogOldValueEntries(row)).toEqual([
      ["productName", "Historical Old Name"],
      ["status", "draft"],
    ]);
    expect(auditLogNewValueEntries(row)).toEqual([
      ["productName", "Historical New Name"],
      ["status", "submitted"],
    ]);
  });

  it("detects delete audit actions", () => {
    expect(isAuditDeleteAction({ _id: "delete", action_type: "delete" })).toBe(true);
    expect(isAuditDeleteAction({ _id: "delete-display", action_display: "Product Deleted" })).toBe(true);
    expect(isAuditDeleteAction({ _id: "update", action_type: "update" })).toBe(false);
  });

  it("shows deleted values from explicit transformed delete payloads", () => {
    const row: AuditLogEntry = {
      _id: "delete-transformed",
      action_type: "delete",
      old_values: { productName: "Raw Deleted Product" },
      transformed_deleted_values: {
        productName: "Deleted Product",
        status: "Archived",
      },
    };

    expect(auditLogDeletedValueEntries(row)).toEqual([
      ["productName", "Deleted Product"],
      ["status", "Archived"],
    ]);
  });

  it("falls back to old_values as the deleted snapshot for delete events", () => {
    const row: AuditLogEntry = {
      _id: "delete-old-values",
      action_type: "delete",
      old_values: {
        productName: "Historical Deleted Product",
        status: "draft",
      },
      new_values: null,
    };

    expect(auditLogDeletedValueEntries(row)).toEqual([
      ["productName", "Historical Deleted Product"],
      ["status", "draft"],
    ]);
    expect(auditLogHasDetailValues(row)).toBe(true);
  });

  it("displays a file payload as one filename instead of duplicate metadata", () => {
    const entries = auditLogValueEntries({
      document: {
        fileName: "green-certificate.pdf",
        fileUrl: "https://cdn.example.com/uploads/green-certificate.pdf",
        mimeType: "application/pdf",
      },
    });

    expect(entries).toEqual([["document", "green-certificate.pdf"]]);
  });

  it("collapses top-level file metadata to a single filename", () => {
    const entries = auditLogValueEntries({
      fileName: "product-passport.pdf",
      url: "https://cdn.example.com/uploads/product-passport.pdf",
      size: 12345,
    });

    expect(entries).toEqual([["file", "product-passport.pdf"]]);
  });

  it("deduplicates file arrays and handles missing file metadata safely", () => {
    expect(
      auditLogValueEntries({
        documents: [
          { fileName: "test-report.pdf", url: "https://cdn.example.com/test-report.pdf" },
          { fileUrl: "https://cdn.example.com/test-report.pdf" },
        ],
        attachment: null,
      })
    ).toEqual([
      ["documents", "test-report.pdf"],
      ["attachment", "File unavailable"],
    ]);
  });

  it("coerces non-string audit text fields for safe rendering", () => {
    expect(safeAuditText({ name: "Green Tile" })).toBe("Green Tile");
    expect(safeAuditText(null)).toBe("-");
    expect(safeAuditText("")).toBe("-");
  });

  it("renders nested audit objects using meaningful labels", () => {
    expect(
      auditLogValueEntries({
        category: {
          _id: "665f1bb27c9d0d4473b6f111",
          name: "Flooring",
          createdAt: "2026-06-09T05:30:00.000Z",
        },
      })
    ).toEqual([["category", "Flooring"]]);
  });

  it("flattens nested objects when no direct label is available", () => {
    expect(
      auditLogValueEntries({
        vendor: {
          company: "Green Vendor",
          address: {
            city: "Pune",
            state: "Maharashtra",
          },
        },
      })
    ).toEqual([["vendor", "Company: Green Vendor, Address: City: Pune, State: Maharashtra"]]);
  });

  it("renders arrays of nested objects without object stringification", () => {
    expect(
      auditLogValueEntries({
        products: [
          { productName: "Tile A", _id: "665f1bb27c9d0d4473b6f111" },
          { productName: "Tile B", _id: "665f1bb27c9d0d4473b6f222" },
        ],
      })
    ).toEqual([["products", "Tile A, Tile B"]]);
  });

  it("handles stringified object placeholders safely", () => {
    expect(auditLogValueEntries({ product: "[object Object]" })).toEqual([
      ["product", "No displayable details"],
    ]);
  });

  it("fetchAuditLogEntries requests one page and consolidates grouped rows", async () => {
    vi.mocked(api.get).mockResolvedValueOnce({
      data: {
        data: [
          {
            _id: "newer",
            created_at: "2026-06-09T10:00:00.000Z",
            request: { correlation_id: "batch-1" },
          },
          {
            _id: "older",
            created_at: "2026-06-09T09:00:00.000Z",
            request: { correlation_id: "batch-1" },
          },
        ],
        meta: { total: 100, page: 2, limit: 20, pages: 5 },
      },
    });

    const result = await fetchAuditLogEntries({ page: 2, limit: 20 });

    expect(api.get).toHaveBeenCalledTimes(1);
    expect(api.get).toHaveBeenCalledWith("/admin/audit-log", {
      params: { page: 2, limit: 20 },
    });
    expect(result.data).toHaveLength(1);
    expect(result.data[0]?.related_count).toBe(2);
    expect(result.meta.total).toBe(100);
    expect(result.meta.pages).toBe(5);
  });

  it("loads every audit page and returns one complete chronological timeline", async () => {
    vi.mocked(api.get)
      .mockResolvedValueOnce({
        data: {
          data: [{ _id: "old", created_at: "2026-06-09T08:00:00.000Z" }],
          meta: { total: 3, page: 1, limit: 1, pages: 3 },
        },
      })
      .mockResolvedValueOnce({
        data: {
          data: [{ _id: "new", created_at: "2026-06-09T10:00:00.000Z" }],
          meta: { total: 3, page: 2, limit: 1, pages: 3 },
        },
      })
      .mockResolvedValueOnce({
        data: {
          data: [{ _id: "middle", created_at: "2026-06-09T09:00:00.000Z" }],
          meta: { total: 3, page: 3, limit: 1, pages: 3 },
        },
      });

    const result = await fetchCompleteAuditLogTimeline({ module: "product" });

    expect(result.data.map((row) => row._id)).toEqual(["new", "middle", "old"]);
    expect(api.get).toHaveBeenCalledTimes(3);
    expect(vi.mocked(api.get).mock.calls[0][1]).toEqual({
      params: { module: "product", page: 1, limit: 100 },
    });
  });
});
