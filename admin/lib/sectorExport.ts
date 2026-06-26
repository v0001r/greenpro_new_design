export type SectorExportRow = {
  name: string;
  description: string;
  status: boolean;
};

import { formatDateDdMmYyyy } from "./formatDateDdMmYyyy";

export { formatDateDdMmYyyy };

function escapeCsvCell(value: string): string {
  const s = String(value ?? "");
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/** CSV columns: name, description, status (active / inactive). */
export function buildSectorsExportCsv(rows: SectorExportRow[]): string {
  const header = ["name", "description", "status"];
  const lines = [
    header.map(escapeCsvCell).join(","),
    ...rows.map((row) =>
      [row.name, row.description, row.status ? "active" : "inactive"]
        .map(escapeCsvCell)
        .join(",")
    ),
  ];
  return lines.join("\r\n");
}

export function downloadSectorsCsv(
  rows: SectorExportRow[],
  filename = `sectors-${formatDateDdMmYyyy(new Date())}.csv`
): void {
  const csv = buildSectorsExportCsv(rows);
  const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
