export type StandardExportRow = {
  name: string;
  description?: string;
  resourceStandardType: string;
  status: boolean;
};

function escapeCsvCell(value: string): string {
  const s = String(value ?? "");
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/** CSV with only: standard name, description, standard type, status. */
export function buildStandardsExportCsv(rows: StandardExportRow[]): string {
  const header = ["Standard name", "Description", "Standard type", "Status"];
  const lines = [
    header.map(escapeCsvCell).join(","),
    ...rows.map((row) =>
      [
        row.name,
        String(row.description ?? "").trim(),
        row.resourceStandardType,
        row.status ? "Active" : "Inactive",
      ]
        .map(escapeCsvCell)
        .join(",")
    ),
  ];
  return lines.join("\r\n");
}

export function downloadStandardsCsv(
  rows: StandardExportRow[],
  filename = `standards-${new Date().toISOString().slice(0, 10)}.csv`
): void {
  const csv = buildStandardsExportCsv(rows);
  const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
