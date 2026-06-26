# Backend prompt: Renewal URN status flow (vendor submit for review + admin transitions)

**Problem (current):** Vendor renew Quick View calls `PATCH /products/urn-status` with `updateStatusTo: 15`. Validation rejects it:

> `updateStatusTo must be one of the following values: 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11`

Certification and renewal **must not share** the same numeric `urnStatus` enum. Renewal uses **12–17** (and **11** for completed).

**Test URN:** `URN-20260528142848`  
**Test cycle:** `6a1edd713ec5008b997aca94`

---

## 1) Renewal `urnStatus` enum (required)

| Code | Label | Who acts |
|------|--------|----------|
| `12` | Renewal payment pending / fee generated | Admin generates fee |
| `13` | Renewal payment submitted | Vendor pays |
| `14` | Renewal payment approved | Admin approves payment → vendor fills process tabs |
| `15` | Check process forms | Vendor **Submit for review** |
| `16` | Vendor response pending | Admin resends to vendor for corrections |
| `17` | Final verification pending *(request only)* | Admin **Submit for final review** — server applies completion **in the same call** (see below) |
| `11` | Renewal / verification completed | **Persisted** state after successful `updateStatusTo: 17` |

**Do not** map renewal states onto certification `0–11`. Frontend (`vendor/lib/renew/urnStatus.ts`, `admin/lib/renew/urnStatus.ts`) already uses this table.

---

## 2) New endpoint: renewal URN status (vendor + admin)

### `PATCH /renew/urn-status`

**Auth:** Vendor JWT (own URN) or Admin JWT (any URN in scope).

**Body:**

```json
{
  "urnNo": "URN-20260528142848",
  "renewalCycleId": "6a1edd713ec5008b997aca94",
  "updateStatusType": "urn_status",
  "updateStatusTo": 15
}
```

| Field | Required | Notes |
|-------|----------|--------|
| `urnNo` | Yes | |
| `renewalCycleId` | Recommended | Active renewal cycle; validate against `renew_context` |
| `updateStatusType` | Yes | `"urn_status"` only for this route |
| `updateStatusTo` | Yes | Must be one of **`11, 12, 13, 14, 15, 16, 17`** |

**Response (200):**

```json
{
  "success": true,
  "urnNo": "URN-20260528142848",
  "urnStatus": 15,
  "message": "URN status updated"
}
```

**Errors:**

| Case | HTTP |
|------|------|
| `updateStatusTo` not in renewal enum | **400** (do not reuse cert 0–11 validator) |
| Invalid transition | **400** with allowed targets |
| URN not in renewal / wrong cycle | **404** |
| Vendor not owner of URN | **403** |

---

## 3) Allowed transitions (implement server-side)

### Vendor

| From | To | Trigger |
|------|-----|---------|
| `14` | `15` | Quick View → **Submit for review** (all process tabs saved) |
| `16` | `15` | Re-submit after admin resend |

Reject vendor setting `12`, `13`, `17`, `11` directly.

### Admin (payment tab — already sent by frontend)

| From | To | Trigger |
|------|-----|---------|
| `13` | `14` | Approve renewal payment |
| `13` | `13` or back | Reject payment (confirm product rule) |

### Admin (quick view after vendor submit)

| From | Request `updateStatusTo` | Persisted `urn_status` | Trigger |
|------|--------------------------|------------------------|---------|
| `15` | `16` | `16` | Resend to vendor |
| `15` | **`17`** | **`11`** (+ `product_renew_status = 2`, dates, docs — one transaction) | Submit for final review / complete renewal |

Full completion spec: [`admin/docs/BACKEND-RENEW-COMPLETE-ON-FINAL-REVIEW.md`](../../admin/docs/BACKEND-RENEW-COMPLETE-ON-FINAL-REVIEW.md).

---

## 4) Vendor submit for review — business rules

Before `14 → 15`:

1. `urnStatus` must be `14` or `16`.
2. All renewal process sections saved for active `renewalCycleId`: Payment (approved), Product Performance, Manufacturing, Waste Management, Innovation.
3. Optional: at least one product under URN with `productStatus === 2` (certified); discontinued products (`4`) do not block URN submit.
4. Write activity log: e.g. “Process Form Submitted”.
5. Lock vendor process tabs when `urnStatus >= 15` (except when `16` allows edit again).

**Do not** call `PATCH /products/urn-status` for renewal.

---

## 5) Product Discontinue (separate module)

Admin tab **Product Discontinue** uses **`productStatus` 2 ↔ 4**, not `urnStatus`.

Full API spec: [`admin/docs/renew-product-discontinue-backend-prompt.md`](../../admin/docs/renew-product-discontinue-backend-prompt.md)

Base: `/api/admin/renewals/:urnNo/product-discontinue`

- Discontinuing one product must **not** auto-close the URN or change `urnStatus`.
- Rejected products (`productStatus === 3`) stay out of renew vendor lists (see `vendor/docs/BACKEND-RENEW-EXCLUDE-REJECTED-PRODUCTS.md`).

---

## 6) Keep certification endpoint unchanged

`PATCH /products/urn-status` (vendor) and `PATCH /api/admin/products/urn-status` (admin) stay **`updateStatusTo` 0–11** for **uncertified certification** only.

Renewal portals call **`PATCH /renew/urn-status`** only.

---

## 7) Acceptance tests

- [ ] Vendor `PATCH /renew/urn-status` with `updateStatusTo: 15` from `urnStatus: 14` → **200**, GET details shows `urnStatus: 15`.
- [ ] Same request on `PATCH /products/urn-status` → **400** (unchanged) OR document as deprecated for renew.
- [ ] Admin payment approve sets `urnStatus: 14` via `/renew/urn-status`.
- [ ] Invalid `updateStatusTo: 4` on renew route → **400** (not cert “submitted for review”).
- [ ] Product discontinue toggle 2→4 does not change `urnStatus`.

---

## 8) Frontend contract (already updated)

Vendor renew Quick View uses:

- `submitRenewProcessForReview()` → `PATCH /renew/urn-status` with `updateStatusTo: 15` and `renewalCycleId`.

File: `vendor/services/renew/renewUrnStatus.service.ts`

After backend deploys `/renew/urn-status`, vendor submit for review works without browser `confirm` or validation errors.
