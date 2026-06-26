import type { CategoryRow } from "@/components/category/CategoriesTable";

function escapeCsvCell(value: string): string {
  const s = String(value ?? "");
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/** CSV with only: category name, raw materials, status. */
export function buildCategoriesExportCsv(rows: CategoryRow[]): string {
  const header = ["Category name", "Raw material form(s)", "Status"];
  const lines = [
    header.map(escapeCsvCell).join(","),
    ...rows.map((row) =>
      [
        row.name,
        row.rawMaterialForms.length ? row.rawMaterialForms.join(", ") : "",
        row.status ? "Active" : "Inactive",
      ]
        .map(escapeCsvCell)
        .join(",")
    ),
  ];
  return lines.join("\r\n");
}

export function downloadCategoriesCsv(
  rows: CategoryRow[],
  filename = `categories-${new Date().toISOString().slice(0, 10)}.csv`
): void {
  const csv = buildCategoriesExportCsv(rows);
  const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
