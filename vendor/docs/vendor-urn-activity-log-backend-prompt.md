# Vendor URN Quick View — activity log API

Use this document to align the **Nest/API** with the **vendor** portal Quick View **activity timeline** (same data model as admin).

## Goal

When a vendor opens **URN Process → Quick View**, the UI shows:

- **Current activity** (last log row) — e.g. proposal approved, payment submitted, admin rejected payment
- **Next activity** — who must act next (Vendor / Admin)
- **Status** pills (Done / Pending) and **Responsibility**

The vendor app calls the same activity-log endpoint pattern as admin unless you expose a vendor-specific route.

---

## Endpoint (recommended)

| Item | Value |
|------|--------|
| Method | `GET` |
| Path | **`/activity-log/{urnNo}`** (or `/api/activity-log/{urnNo}` if your app uses `/api` prefix) |
| Auth | **Vendor JWT** — vendor may only read logs for URNs they own |
| Path param | `urnNo` — e.g. `URN-20260519195822` |

Optional env override in vendor frontend: `NEXT_PUBLIC_ACTIVITY_LOG_GET_BY_URN_PATH` (default `/activity-log/{urn}`).

### Response shape (any of these; frontend normalizes)

```json
{
  "success": true,
  "data": [
    {
      "activity": "Vendor approved registration fee proposal",
      "status": 2,
      "responsibility": "Vendor",
      "next_activity": "Submit registration payment proof",
      "next_responsibility": "Vendor",
      "created_at": "2026-05-20T10:00:00.000Z"
    }
  ]
}
```

Or `{ "data": { "items": [ ... ] } }` or top-level `{ "items": [ ... ] }`.

### Row fields

| Field | Type | Notes |
|-------|------|--------|
| `activity` | string | Human-readable description of what just happened |
| `status` / `activity_status` | number or string | Optional; UI shows “Done” for current row |
| `responsibility` | string | Who completed current step: `Vendor`, `Admin`, etc. |
| `next_activity` | string | What should happen next |
| `next_responsibility` | string | Who owns the next step |
| `created_at` / `updated_at` | ISO string | Optional audit |

The UI uses the **last row** in the array as “current” (same as admin Quick View).

---

## When to write log entries

Write/update activity log on the same events you already use for admin (or add if missing):

| Event | Example `activity` | `responsibility` | Example `next_activity` | `next_responsibility` |
|-------|-------------------|------------------|-------------------------|------------------------|
| Admin uploads registration proposal | Admin generated registration fee proposal | Admin | Vendor reviews proposal document | Vendor |
| Vendor approves proposal | Vendor approved registration fee proposal | Vendor | Submit registration payment proof | Vendor |
| Vendor rejects proposal | Vendor rejected registration fee proposal: {remarks} | Vendor | Upload revised proposal document | Admin |
| Admin re-uploads proposal after rejection | Admin uploaded revised registration fee proposal | Admin | Vendor reviews proposal document | Vendor |
| Vendor submits payment proof | Vendor submitted registration payment | Vendor | Approve registration fee | Admin |
| Admin approves payment | Registration payment approved by admin | Admin | Process form in progress | Vendor |
| Admin rejects payment | Admin rejected payment: {remarks} | Admin | Submit registration payment proof | Vendor |
| Vendor submits for review | Vendor submitted process for review | Vendor | Form verification | Admin |

Use clear, complete sentences; the vendor UI may rewrite legacy strings for display but prefers consistent backend copy.

---

## Authorization

- Return **403** if the authenticated vendor does not own the URN.
- Return **404** if URN does not exist.
- Return **200** with `data: []` if no logs yet (UI shows “—” / loading empty state).

---

## Parity with admin

- Admin uses the same `GET /activity-log/{urnNo}` with admin JWT.
- Prefer **one service** that writes logs for both portals so timelines stay in sync.
- Do not return admin-only internal codes in `activity`; use vendor-readable text (vendors see the same `activity` string with light frontend mapping).

---

## Frontend reference (vendor)

| File | Role |
|------|------|
| `vendor/lib/urnActivityLog.ts` | Path + response parsing |
| `vendor/lib/vendorActivityLogDisplay.ts` | Vendor-facing labels |
| `vendor/components/urn-details/VendorActivityTimeline.tsx` | Timeline table |
| `vendor/components/urn-details/VendorQuickViewActionPanel.tsx` | Status + actions inside Quick View |
| `vendor/app/urn-details/[urn]/page.tsx` | Loads logs on URN fetch / refresh |

---

## Checklist

- [ ] `GET /activity-log/{urnNo}` works with **vendor** auth for owned URNs
- [ ] Response includes at least one row after proposal upload / approve / reject / payment submit
- [ ] `next_activity` and `next_responsibility` set correctly after each transition
- [ ] Same route (or documented alias) works for admin and vendor
- [ ] CORS / JWT unchanged for existing vendor payment and URN details APIs
