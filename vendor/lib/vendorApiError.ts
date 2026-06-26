/** Normalize axios / API errors into a message string and HTTP status. */
export function extractVendorApiError(error: unknown): { message: string; status?: number } {
  if (error && typeof error === "object") {
    const err = error as {
      message?: string;
      response?: { status?: number; data?: unknown };
    };
    const status = err.response?.status;
    const data = err.response?.data;
    const fromBody = readMessageFromApiBody(data);
    if (fromBody) return { message: fromBody, status };
    if (typeof err.message === "string" && err.message.trim()) {
      return { message: err.message.trim(), status };
    }
  }
  if (error instanceof Error && error.message.trim()) {
    return { message: error.message.trim() };
  }
  return { message: "Request failed" };
}

function readMessageFromApiBody(data: unknown): string {
  if (data == null) return "";
  if (typeof data === "string") return data.trim();
  if (typeof data !== "object") return "";
  const o = data as Record<string, unknown>;
  const parts: string[] = [];
  if (typeof o.message === "string") parts.push(o.message);
  else if (Array.isArray(o.message)) {
    for (const item of o.message) {
      if (typeof item === "string" && item.trim()) parts.push(item.trim());
    }
  }
  if (typeof o.error === "string") parts.push(o.error);
  if (o.data && typeof o.data === "object") {
    const nested = readMessageFromApiBody(o.data);
    if (nested) parts.push(nested);
  }
  return parts.join(" ").trim();
}
