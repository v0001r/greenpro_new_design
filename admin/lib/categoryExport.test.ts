import { describe, expect, it } from "vitest";
import { buildCategoriesExportCsv } from "./categoryExport";
import type { CategoryRow } from "@/components/category/CategoriesTable";

const sample: CategoryRow[] = [
  {
    id: "1",
    categoryId: 1,
    name: "Green Products",
    rawMaterialForms: ["Solid", "Liquid"],
    status: true,
  },
  {
    id: "2",
    categoryId: 2,
    name: "Inactive Cat",
    rawMaterialForms: [],
    status: false,
  },
];

describe("buildCategoriesExportCsv", () => {
  it("exports only category name, raw materials, and status columns", () => {
    const csv = buildCategoriesExportCsv(sample);
    const lines = csv.split(/\r?\n/);
    expect(lines[0]).toBe("Category name,Raw material form(s),Status");
    expect(lines[1]).toBe("Green Products,\"Solid, Liquid\",Active");
    expect(lines[2]).toBe("Inactive Cat,,Inactive");
    expect(lines).toHaveLength(3);
  });
});
