/** Max upload size for standard documents (add & edit). Binary 5 MiB. */
export const STANDARD_PDF_MAX_BYTES = 5 * 1024 * 1024;

export const STANDARD_PDF_MAX_SIZE_MSG = "File must be 5MB or smaller.";

export const STANDARD_PDF_USER_MESSAGE = "Only PDF files are allowed";

export const STANDARD_PDF_ACCEPT_STRING = ".pdf,application/pdf";

function fileExtensionLower(name: string): string {
  const n = name.trim().toLowerCase();
  const dot = n.lastIndexOf(".");
  if (dot < 0) return "";
  return n.slice(dot);
}

export function isPdfFile(file: File): boolean {
  return isStandardPdfFile(file);
}

export function isStandardPdfFile(file: File): boolean {
  if (!file?.name?.trim()) return false;
  if (file.name.endsWith("/") || file.name.endsWith("\\")) return false;

  const ext = fileExtensionLower(file.name);
  if (ext !== ".pdf") return false;

  const mt = (file.type || "").toLowerCase().trim();
  if (!mt || mt === "application/octet-stream") return true;
  return mt.includes("pdf");
}

/** Returns an error message, or empty string when valid. */
export function validateStandardPdfFile(file: File): string {
  if (!isStandardPdfFile(file)) return STANDARD_PDF_USER_MESSAGE;

  const size = file.size;
  if (!Number.isFinite(size) || size <= 0) {
    return "Invalid or empty file.";
  }
  if (size > STANDARD_PDF_MAX_BYTES) {
    return STANDARD_PDF_MAX_SIZE_MSG;
  }
  return "";
}
