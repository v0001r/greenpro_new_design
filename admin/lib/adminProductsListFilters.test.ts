import { describe, expect, it } from "vitest";
import { mirrorAdminProductsFilterKeysForApi } from "./adminProductsListFilters";

describe("mirrorAdminProductsFilterKeysForApi", () => {
  it("does not add snake_case keys that fail list DTO validation", () => {
    const payload: Record<string, unknown> = {
      categoryId: "507f1f77bcf86cd799439012",
      sectorId: "507f1f77bcf86cd799439099",
      urnStatusLabels: ["Pending"],
      state: "Karnataka",
      city: "Bengaluru",
    };

    mirrorAdminProductsFilterKeysForApi(payload);

    expect(payload).not.toHaveProperty("category_id");
    expect(payload).not.toHaveProperty("sector_id");
    expect(payload).not.toHaveProperty("urn_status_labels");
    expect(payload).not.toHaveProperty("state_name");
    expect(payload).not.toHaveProperty("city_name");
    expect(payload.categoryId).toBe("507f1f77bcf86cd799439012");
  });
});
