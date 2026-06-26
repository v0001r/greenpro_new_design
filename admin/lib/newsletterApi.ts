import { api } from "@/lib/api";

export type NewsletterSubscriberRowLike = {
  id: string;
  email: string;
  subscribeFor: string;
  createdDate: string;
  status: "active" | "inactive";
};

function firstArray(...candidates: unknown[]): unknown[] | null {
  for (const c of candidates) {
    if (Array.isArray(c)) return c;
  }
  return null;
}

function extractNewsletterRows(root: Record<string, unknown>): unknown[] {
  const data = root.data;
  const nested =
    data && typeof data === "object"
      ? (data as Record<string, unknown>)
      : null;

  const fromNested = nested
    ? firstArray(
        nested.data,
        nested.subscribers,
        nested.rows,
        nested.list,
        nested.newsletters,
        nested.items
      )
    : null;
  if (fromNested) return fromNested;

  return (
    firstArray(
      root.data,
      root.items,
      root.result,
      root.results,
      root.subscribers,
      root.rows,
      root.list,
      root.newsletters
    ) ?? []
  );
}

/**
 * Supports:
 * - GET /admin/newsletter/list: `{ message, data: [...] }` or nested envelopes
 * - GET /website/newsletter: `[{ id, email, subscribedFor, createdAt, status }]`
 */
export function parseNewsletterListResponse(data: unknown): NewsletterSubscriberRowLike[] {
  let rows: unknown[] = [];
  if (Array.isArray(data)) {
    rows = data;
  } else if (data && typeof data === "object") {
    rows = extractNewsletterRows(data as Record<string, unknown>);
  }

  return rows.map((raw, index) => {
    const r = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};

    const idRaw = r.id ?? r._id;
    const id =
      idRaw != null && String(idRaw).trim() !== ""
        ? String(idRaw)
        : `row-${index}`;

    const email = String(r.email ?? r.mail ?? "").trim();
    const subscribeFor = String(
      r.subscribeFor ??
        r.subscribedFor ??
        r.subscribe_for ??
        r.for ??
        r.type ??
        ""
    ).trim();
    const createdDate = String(
      r.createdDate ??
        r.createdAt ??
        r.created_at ??
        r.date ??
        ""
    ).trim();

    let status: "active" | "inactive" = "active";
    if (typeof r.is_active === "boolean") status = r.is_active ? "active" : "inactive";
    else if (typeof r.status === "string") {
      const s = r.status.toLowerCase();
      status = s === "inactive" || s === "0" || s === "false" ? "inactive" : "active";
    } else if (typeof r.status === "boolean") status = r.status ? "active" : "inactive";

    return { id, email, subscribeFor, createdDate, status };
  });
}

/** GET /website/newsletter */
export async function fetchNewsletterSubscribers(): Promise<NewsletterSubscriberRowLike[]> {
  const { data } = await api.get<unknown>("/website/newsletter");
  return parseNewsletterListResponse(data);
}

/** POST /admin/newsletter/delete — body `{ id: string }`. */
export async function deleteNewsletterSubscriberById(id: string): Promise<void> {
  const trimmed = String(id ?? "").trim();
  if (!trimmed) throw new Error("Missing subscriber id");
  await api.post("/admin/newsletter/delete", { id: trimmed });
}

/** PATCH /admin/newsletter/:id/status — body `{ status: "active" | "inactive" }`. */
export async function updateNewsletterStatus(
  id: string,
  status: "active" | "inactive"
): Promise<void> {
  const trimmed = String(id ?? "").trim();
  if (!trimmed) throw new Error("Missing subscriber id");
  await api.patch(`/admin/newsletter/${encodeURIComponent(trimmed)}/status`, {
    status,
  });
}

