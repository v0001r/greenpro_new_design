import { api } from "@/lib/api";

export type ContactRowLike = {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject?: string;
  message: string;
  createdAt?: string;
};

function normalizeContactMessage(raw: unknown): string {
  const msg = String(raw ?? "").trim();
  if (!msg) return "";
  if (msg.toLowerCase() === "no message provided") return "";
  return msg;
}

/** POST /admin/contact/delete — body `{ id: string }`. */
export async function deleteContactById(id: string): Promise<void> {
  const trimmed = String(id ?? "").trim();
  if (!trimmed) throw new Error("Missing contact id");
  await api.post("/admin/contact/delete", { id: trimmed });
}

/**
 * GET /admin/contact/{id}/view
 * Expected: `{ message, data: { id/_id, name, email, phone/mobile, message } }` (or raw object).
 */
export function parseContactViewResponse(
  data: unknown,
  fallback?: ContactRowLike
): ContactRowLike {
  const raw =
    data && typeof data === "object"
      ? ((data as Record<string, unknown>).data ?? data)
      : data;

  const r = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const idRaw = r.id ?? r._id ?? fallback?.id ?? "";
  const id = String(idRaw ?? "").trim() || fallback?.id || "";

  return {
    id,
    name: String(r.name ?? fallback?.name ?? ""),
    email: String(r.email ?? fallback?.email ?? ""),
    phone: String(
      r.phoneNo ??
        r.phone_no ??
        r.phoneNumber ??
        r.phone_number ??
        r.phone ??
        r.mobile ??
        r.contact ??
        fallback?.phone ??
        ""
    ),
    message: normalizeContactMessage(r.message ?? r.msg ?? fallback?.message ?? ""),
    subject: String(
      r.subject ??
        r.inquirySubject ??
        r.inquiry_subject ??
        r.topic ??
        r.title ??
        fallback?.subject ??
        ""
    ),
    createdAt: String(
      r.createdAt ??
        r.created_at ??
        r.created_on ??
        r.date ??
        r.createdDate ??
        fallback?.createdAt ??
        ""
    ),
  };
}

/**
 * GET /admin/contact/list
 * Expected: `{ message, data: [{ id, name, email, phone/mobile, message }] }` (or raw array).
 */
export function parseContactListResponse(data: unknown): ContactRowLike[] {
  let rows: unknown[] = [];
  if (Array.isArray(data)) {
    rows = data;
  } else if (data && typeof data === "object") {
    const o = data as Record<string, unknown>;
    if (Array.isArray(o.data)) rows = o.data;
    else if (Array.isArray(o.items)) rows = o.items;
  }

  return rows.map((raw, index) => {
    const r = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
    const idRaw = r.id ?? r._id;
    const id =
      idRaw != null && String(idRaw).trim() !== ""
        ? String(idRaw)
        : `row-${index}`;

    return {
      id,
      name: String(r.name ?? ""),
      email: String(r.email ?? ""),
      phone: String(
        r.phoneNo ??
          r.phone_no ??
          r.phoneNumber ??
          r.phone_number ??
          r.phone ??
          r.mobile ??
          r.contact ??
          ""
      ),
      message: normalizeContactMessage(r.message ?? r.msg ?? ""),
      subject: String(
        r.subject ??
          r.inquirySubject ??
          r.inquiry_subject ??
          r.topic ??
          r.title ??
          ""
      ),
      createdAt: String(
        r.createdAt ??
          r.created_at ??
          r.created_on ??
          r.date ??
          r.createdDate ??
          ""
      ),
    };
  });
}

