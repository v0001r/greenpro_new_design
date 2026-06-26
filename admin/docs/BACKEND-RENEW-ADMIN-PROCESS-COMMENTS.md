# Backend prompt: Admin renew process comments API

**Error in admin UI today:** `Cannot POST /renew/admin/process-comments` (Nest **404** — route not registered).

The admin renew UI already calls the correct paths. **Backend must add these routes** (same auth as other `/renew/admin/*` endpoints).

---

## Why not reuse existing routes?

| Route | Problem for admin renew |
|-------|-------------------------|
| `POST /process-comments` | Cert URN status gate → *Renewal process forms cannot be edited in the current URN status* when `urnStatus` is **15** (renew). |
| `POST /renew/process-comments` | Vendor ownership gate → *Authenticated user does not own this URN* when using **admin** JWT. |

Admin needs a **dedicated** renew admin comments API.

---

## Required endpoints

### 1. `POST /renew/admin/process-comments`

- **Auth:** Admin JWT (same guard as `GET /renew/admin/details/:urnNo`).
- **Do not** require vendor URN ownership.
- **Do not** apply cert-only `urn_status` edit rules; allow when renew `urnStatus` is **15** (Check process forms) and other admin-review statuses as needed.

**Body (JSON):**

```json
{
  "urnNo": "URN-20260528142848",
  "renewalCycleId": "6a1edd713ec5008b997aca94",
  "productPerformance": "<html or packed string>"
}
```

| Frontend `tabKey` | POST field (keep exact names) |
|-------------------|-------------------------------|
| `product-performance` | `productPerformance` |
| `manufacturing-process` | `manfacturingProcess` (legacy typo — must accept) |
| `waste-management` | `wasteManagement` |
| `innovation` | `productInnovation` |

- Only **one** section field per request (plus `urnNo`, `renewalCycleId`).
- Upsert comment for `(urnNo, renewalCycleId, section)`.
- Store in renew-scoped collection (e.g. `process_renew_comments`) — not cert `process_comments` only.

**Response:** `{ success: true, data: { ...saved row or merged document } }`

---

### 2. `GET /renew/admin/process-comments/:urnNo`

- **Query:** `renewalCycleId` (required for renew).
- **Auth:** Admin JWT.

**Response:** Same field names as cert `GET /process-comments/:urnNo`, but scoped to the **active renewal cycle**:

```json
{
  "success": true,
  "data": {
    "productPerformance": "...",
    "manfacturingProcess": "...",
    "wasteManagement": "...",
    "productInnovation": "..."
  }
}
```

Optional: include fields only when a comment exists for that cycle.

---

## Validation rules (suggested)

1. `urnNo` + `renewalCycleId` required on POST and GET.
2. Resolve renewal cycle belongs to `urnNo`.
3. Reject if cycle is closed/archived (optional product rule).
4. Allow admin role; skip `vendorId === urn.vendorId` check.

---

## Deploy checklist

- [ ] Register `RenewAdminProcessCommentsController` (or extend existing renew admin module).
- [ ] Mount at **`/renew/admin/process-comments`** (not under `/api/renew/...` only — frontend uses API root like other renew routes).
- [ ] Deploy to **localhost:3000** and **gp-backend-siab.onrender.com** (admin details 404 was seen on Render when routes missing).
- [ ] Verify: `POST` with admin token + sample body → **200**, not 404.
- [ ] Verify: `GET` returns saved `productPerformance` for same `urnNo` + `renewalCycleId`.

---

## Frontend reference (already implemented)

- `admin/lib/renew/renewProcessComments.service.ts` — paths above.
- `admin/context/RenewAdminProcessReviewContext.tsx` — sends `urnNo`, `renewalCycleId`, section field on Submit.

No further frontend change needed once these routes exist.
