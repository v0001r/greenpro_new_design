# Backend prompt: Admin — reactivate expired products to certified

Implement admin-only APIs so the **Expired Products** list can move products back to **Certified** (`productStatus: 2`), either **one EOI** or **all expired EOIs under a URN**.

**Frontend:** `greenpro-portals/admin` — calls the routes below from `admin/lib/products/expiredReactivate.service.ts`.

**Depends on:** existing product registration schema (`productStatus`, `urnNo`, `eoiNo`, `validTill` / expiry fields).

---

## Problem statement

Admins list expired products via `POST /api/admin/products/list` with `status: [4]`. Rows may still show legacy `urnStatus: "Certified"` while `productStatus` is `4` (expired). Admins need to **re-activate** without re-running the full certification workflow:

| Scope | Action |
|-------|--------|
| Single product | `productStatus` **4 → 2** for one `productId` under a `urnNo` |
| Entire URN | **4 → 2** for **all** products under `urnNo` that are currently expired |

After success, products must appear in **Certified** list (`status: [2]`) and disappear from **Expired** list (`status: [4]`).

---

## Product status codes (align with admin UI)

| Code | Meaning |
|------|---------|
| `0` | Pending |
| `1` | Submitted |
| `2` | Certified |
| `3` | Rejected |
| `4` | Expired (also used as discontinued in renewal — confirm single code in your DB) |

Only **`4 → 2`** is in scope for this feature.

---

## Routes (admin JWT + `products:update` or equivalent)

Base: `/api/admin/products/expired-reactivate`

### A) `PATCH /product` — single EOI

**Body:**

```json
{
  "urnNo": "URN-20260428123027",
  "productId": "507f1f77bcf86cd799439011",
  "eoiNo": "EOI-2024-001"
}
```

| Field | Required | Notes |
|-------|----------|--------|
| `urnNo` | Yes | Canonical URN string |
| `productId` | Yes | Mongo `_id` or numeric `productId` — match what list API returns |
| `eoiNo` | No | Audit / validation helper |

**Rules:**

1. Resolve product by `productId`; **`urnNo` on row must match** body `urnNo` → else **404**.
2. Current `productStatus` must be **`4`** → else **409** (`"Product is not expired"`).
3. Set `productStatus = 2`.
4. Update expiry fields per your domain:
   - If expiry is driven by `validTill` / `valid_till_date`, either **extend** `validTill` (admin policy: +1 year from reactivation date, or keep existing future date if still valid) — **document chosen rule in API response `message`**.
   - Clear `expiredAt` / `expired_at` if you store it.
5. Set `updatedAt`; optional `reactivatedAt`, `reactivatedBy` (admin user id from JWT).
6. Insert **audit log** row (module `products`, action `expired_reactivate_product`).

**Response (200):**

```json
{
  "success": true,
  "urnNo": "URN-20260428123027",
  "productId": "507f1f77bcf86cd799439011",
  "eoiNo": "EOI-2024-001",
  "fromStatus": 4,
  "toStatus": 2,
  "updatedAt": "2026-06-05T10:00:00.000Z"
}
```

---

### B) `PATCH /urn` — all expired products on URN

**Body:**

```json
{
  "urnNo": "URN-20260428123027"
}
```

**Rules:**

1. Find all products where `urnNo` matches and `productStatus === 4`.
2. If none → **404** or **200** with `updatedCount: 0` (prefer **404** with message `"No expired products on this URN"` so UI can toast clearly).
3. Bulk-update each to `productStatus = 2` (same `validTill` / audit rules as single PATCH).
4. Do **not** change products with status `0`, `1`, `2`, or `3` on the same URN.
5. **Do not** auto-change `urnStatus` unless your certified list requires it; if URN-level status is derived from products, recompute aggregate after update.
6. Audit: one summary row or one row per product (`expired_reactivate_urn`).

**Response (200):**

```json
{
  "success": true,
  "urnNo": "URN-20260428123027",
  "updatedProductIds": ["507f1f77bcf86cd799439011"],
  "updatedEoiNos": ["EOI-2024-001"],
  "updatedCount": 1
}
```

---

## Auth & permissions

| HTTP | When |
|------|------|
| **401** | Missing/invalid JWT |
| **403** | Not admin or missing `products:update` (or `products:urn_reactivate`) |
| **400** | Missing `urnNo` / `productId` |
| **404** | Unknown product or URN / no expired rows on URN |
| **409** | Product not in status `4`, or concurrent status change |

Error body: `{ "success": false, "message": "..." }` (same envelope as other admin product APIs).

---

## List API consistency

Ensure `POST /api/admin/products/list`:

- `status: [4]` returns only `productStatus === 4` (or your expired rule).
- `status: [2]` returns reactivated products after PATCH.
- Grouped manufacturer/URN payload includes **`productId`** / **`_id`** on each EOI so the frontend can call single-product PATCH.

---

## Optional (v2)

- `PATCH /urn` body flag `productIds[]` for partial URN reactivation.
- `GET .../preview` before bulk URN reactivate.
- Renewal-in-progress guard: reject if `urnStatus` 12–17 (match URN merge rules).

---

## Acceptance checklist

- [ ] Single PATCH moves one expired EOI to certified; removed from expired list.
- [ ] URN PATCH moves all `productStatus === 4` on that URN.
- [ ] Certified list shows reactivated EOIs.
- [ ] `409` when product already certified.
- [ ] Admin-only; vendor JWT rejected.
- [ ] Audit log entries created.

---

## Related docs

| Doc | Topic |
|-----|--------|
| `admin/docs/renew-product-discontinue-backend-prompt.md` | Renewal `2 ↔ 4` toggle (different screen) |
| `admin/docs/admin-urn-status-backend-prompt.md` | URN workflow status |
| `admin/docs/admin-certification-products-frontend-prompt.md` | Certified list / `productId` |
