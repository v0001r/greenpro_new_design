import axios, { type AxiosError } from "axios";

function looksLikeHtml(s: string) {
  const t = s.trimStart();
  return t.startsWith("<!DOCTYPE") || t.startsWith("<html") || t.startsWith("<HTML");
}

/** NestJS / common API shapes: { message }, { error }, validation arrays */
function messageFromPayload(data: unknown): string | null {
  if (data == null) return null;

  if (typeof data === "string") {
    const s = data.trim();
    if (!s || looksLikeHtml(s)) return null;
    return s.length > 400 ? `${s.slice(0, 400)}…` : s;
  }

  if (typeof data !== "object") return null;

  const o = data as Record<string, unknown>;

  if ("message" in o) {
    const m = o.message;
    if (typeof m === "string" && m.trim()) return m.trim();
    if (Array.isArray(m)) {
      const parts = m.map((x) => String(x)).filter(Boolean);
      if (parts.length) return parts.join(", ");
    }
  }

  if ("error" in o && typeof o.error === "string" && o.error.trim()) {
    return o.error.trim();
  }

  return null;
}

/** Raw message from API error body (for field-specific handling). */
export function extractApiMessageFromBody(data: unknown): string {
  return messageFromPayload(data) ?? "";
}

/** True when backend (or proxy) returned a route/path instead of a user-facing message. */
export function isApiPathLikeMessage(message: string): boolean {
  const s = message.trim();
  if (!s) return false;
  if (/^\/api\//i.test(s)) return true;
  if (/^Cannot (GET|POST|PUT|PATCH|DELETE)\s+\/api\//i.test(s)) return true;
  return false;
}

/** Prefer a readable toast string; never surface raw API paths to users. */
export function sanitizeApiUserMessage(message: string | undefined | null, fallback: string): string {
  const s = (message ?? "").trim();
  if (!s || isApiPathLikeMessage(s)) return fallback;
  return s;
}

/**
 * Turns axios errors into a short user-facing string.
 * Avoids dumping full HTML (e.g. Next.js 404 when the request hits the wrong server).
 */
export function formatApiError(err: AxiosError): string {
  if (err.code === "ERR_SESSION_EXPIRED") {
    return "Session expired. Please login again.";
  }
  const status = err.response?.status;
  const headers = err.response?.headers;
  const contentType =
    typeof headers?.["content-type"] === "string"
      ? headers["content-type"]
      : typeof headers?.["Content-Type"] === "string"
        ? headers["Content-Type"]
        : "";

  const data = err.response?.data;

  const isHtmlResponse =
    contentType.includes("text/html") ||
    (typeof data === "string" && looksLikeHtml(String(data)));

  if (isHtmlResponse) {
    // User-facing message should stay generic; detailed troubleshooting belongs in logs.
    // eslint-disable-next-line no-console
    console.warn("[api] Received HTML response", {
      status,
      url: err.config?.url,
      baseURL: err.config?.baseURL,
    });
    return "Unexpected server response. Please try again later.";
  }

  if (err.response) {
    const fromBody = messageFromPayload(data);

    if (status === 500) {
      return fromBody ?? "Internal server error";
    }

    if (status === 401 || status === 403) {
      return fromBody ?? "Invalid credentials";
    }

    if (fromBody) {
      if (isApiPathLikeMessage(fromBody)) {
        if (status === 404) return "The requested action is not available. Please try again or contact support.";
        if (status === 403) return "You do not have permission to perform this action.";
        return "Something went wrong. Please try again later.";
      }
      return fromBody;
    }

    if (status != null) {
      return `Request failed (${status})`;
    }
  }

  // Axios uses `ECONNABORTED` for **timeouts** as well as some aborts — treat timeout first.
  const lowerMsg = typeof err.message === "string" ? err.message.toLowerCase() : "";
  if (err.code === "ECONNABORTED" && lowerMsg.includes("timeout")) {
    return "The server took too long to respond. Please check your connection and try again.";
  }

  // Aborted by navigation, route change, duplicate in-flight request, or Fast Refresh in dev.
  if (
    err.code === "ERR_CANCELED" ||
    err.code === "ECONNABORTED" ||
    lowerMsg.includes("canceled") ||
    lowerMsg.includes("cancelled")
  ) {
    return "The request was interrupted, often after a page refresh or navigation. Please try again.";
  }

  // No response: wrong URL/port, backend down, or CORS blocking the browser
  const isNetwork =
    err.code === "ERR_NETWORK" ||
    err.message === "Network Error" ||
    err.code === "ECONNREFUSED";

  if (isNetwork) {
    // eslint-disable-next-line no-console
    console.warn("[api] Network error (no response)", {
      code: err.code,
      message: err.message,
      url: err.config?.url,
      baseURL: err.config?.baseURL,
    });
    return "Could not connect to the server. Please try again later.";
  }

  // eslint-disable-next-line no-console
  console.warn("[api] Unknown request failure", {
    code: err.code,
    message: err.message,
    status,
    url: err.config?.url,
    baseURL: err.config?.baseURL,
  });

  return "Something went wrong. Please try again later.";
}

/** Shown when delete is blocked because categories still use this sector. */
export const SECTOR_DELETE_ALLOCATED_TO_CATEGORIES_MSG =
  "Can't delete as it is associated with categories.";

export function isSectorDeleteBlockedByCategoriesMessage(message: string): boolean {
  const lower = message.toLowerCase();
  if (!lower.includes("categor")) return false;
  return (
    lower.includes("cannot be deleted") ||
    lower.includes("can't be deleted") ||
    lower.includes("cant be deleted") ||
    lower.includes("cannot delete") ||
    lower.includes("can't delete") ||
    lower.includes("cant delete") ||
    lower.includes("not allowed to delete") ||
    lower.includes("not allowed to be deleted") ||
    lower.includes("assigned to") ||
    lower.includes("allocated") ||
    lower.includes("associated with") ||
    lower.includes("linked to") ||
    lower.includes("in use") ||
    lower.includes("referenced by") ||
    lower.includes("one or more categor")
  );
}

/** User-facing delete error for sectors (replaces long backend category lists). */
export function formatSectorDeleteError(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const fromApi = formatApiError(err);
    if (isSectorDeleteBlockedByCategoriesMessage(fromApi)) {
      return SECTOR_DELETE_ALLOCATED_TO_CATEGORIES_MSG;
    }
    if (err.response?.status === 409 && fromApi.toLowerCase().includes("categor")) {
      return SECTOR_DELETE_ALLOCATED_TO_CATEGORIES_MSG;
    }
    return fromApi;
  }
  if (err instanceof Error) {
    if (isSectorDeleteBlockedByCategoriesMessage(err.message)) {
      return SECTOR_DELETE_ALLOCATED_TO_CATEGORIES_MSG;
    }
    return err.message;
  }
  return "Delete failed";
}
