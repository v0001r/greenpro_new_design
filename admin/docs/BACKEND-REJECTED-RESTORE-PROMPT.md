# Backend prompt: Admin — restore rejected products to Un-certified or Certified

Implement admin-only APIs so the **Rejected Products** list can move products out of **Rejected** (`productStatus: 3`) into either:

| Target | `productStatus` | Admin list tab |
|--------|-----------------|----------------|
| **Un-certified** | `0` (Pending) | Un-certified Products (`status: [0, 1]`) |
| **Certified** | `2` | Certified Products (`status: [2]`) |

**Scope:** single EOI or all rejected EOIs under one URN.

**Schema fields used:** `productStatus`, `urnNo`, `eoiNo`, `productId` / `_id`, optional `validTill`, rejection metadata, `eoiSequence` (if your system uses it).

---

## Problem statement

Admins list rejected products via `POST /api/admin/products/list` with `status: [3]`.

They need to **restore** rejected EOIs without re-creating the URN:

| Scope | Action |
|-------|--------|
| Single product | `productStatus` **3 → 0** or **3 → 2** for one `productId` under a `urnNo` |
| Entire URN | **3 → 0** or **3 → 2** for **all** products under `urnNo` that are currently rejected |

After success:

- Target **0** → product appears in **Un-certified** list (`status: [0, 1]` filter).
- Target **2** → product appears in **Certified** list (`status: [2]`).
- Product disappears from **Rejected** list (`status: [3]`).

---

## Product status codes

| Code | Meaning |
|------|---------|
| `0` | Pending (Un-certified flow) |
| `1` | Submitted (Un-certified flow) |
| `2` | Certified |
| `3` | Rejected |
| `4` | Expired |

**In scope:** only **`3 → 0`** and **`3 → 2`**.

**Un-certified restore target is always `0`**, not `1`.

---

## URN certified-products gate (authoritative business rule)

Before allowing restore, evaluate **the whole URN** — not only rows returned by the rejected list filter.

```text
hasCertifiedOnUrn = EXISTS product WHERE urnNo = :urnNo AND productStatus = 2
```

| `hasCertifiedOnUrn` | Allowed `targetStatus` values |
|---------------------|-------------------------------|
| **true** (≥ 1 certified product on URN) | **`2` only** |
| **false** (no certified products on URN) | **`0` and `2`** |

**Reject with 400** if:

- `targetStatus === 0` and `hasCertifiedOnUrn === true`  
  Message example: `"This URN already has certified products. Restore to Certified only."`

**Why backend must enforce:** Rejected list API returns only `productStatus === 3`. Certified siblings on the same URN are **not** in that response. The client cannot reliably infer `hasCertifiedOnUrn` without a server-side check.

---

## Routes (admin JWT + `products:update` or equivalent)

Base: `/api/admin/products/rejected-restore`

---

### A) `GET /options` — restore targets for a URN (recommended)

**Query:**

```
GET /api/admin/products/rejected-restore/options?urnNo=URN-20260428123027
```

**Rules:**

1. `urnNo` required → else **400**.
2. Count products on URN where `productStatus === 2` → `certifiedProductCount`.
3. `hasCertifiedProducts = certifiedProductCount > 0`.
4. `allowedTargets`:
   - if `hasCertifiedProducts` → `["certified"]`
   - else → `["uncertified", "certified"]`
5. Optional: `rejectedProductCount` (products with `productStatus === 3` on that URN) for URN-level UI copy.

**Response (200):**

```json
{
  "success": true,
  "urnNo": "URN-20260428123027",
  "hasCertifiedProducts": true,
  "certifiedProductCount": 2,
  "rejectedProductCount": 1,
  "allowedTargets": ["certified"],
  "targetStatusMap": {
    "uncertified": 0,
    "certified": 2
  }
}
```

`targetStatusMap` is optional but helps the client stay aligned with numeric codes.

---

### B) `PATCH /product` — single rejected EOI

**Body:**

```json
{
  "urnNo": "URN-20260428123027",
  "productId": "507f1f77bcf86cd799439011",
  "eoiNo": "GPPMI003803",
  "targetStatus": 0
}
```

| Field | Required | Notes |
|-------|----------|--------|
| `urnNo` | Yes | Canonical URN string |
| `productId` | Yes | Mongo `_id` or numeric `productId` — match list API |
| `eoiNo` | No | Audit / validation helper |
| `targetStatus` | Yes | **`0`** (Un-certified) or **`2`** (Certified) only |

**Rules:**

1. Resolve product by `productId`; **`urnNo` on row must match** body `urnNo` → else **404**.
2. Current `productStatus` must be **`3`** → else **409** (`"Product is not rejected"`).
3. `targetStatus` must be **`0` or `2`** → else **400**.
4. Load `hasCertifiedOnUrn` for body `urnNo` (see gate above).
5. If `targetStatus === 0` and `hasCertifiedOnUrn` → **400** (gate violation).
6. Set `productStatus = targetStatus`.
7. Side effects by target:
   - **`0` (Un-certified):** clear rejection-only fields if stored (`rejectionReason`, `rejectedAt`, `rejectedBy`, `rejectionSource`). Do **not** wipe product name, details, or category unless your domain requires it. A URN may contain mixed statuses (`0`, `1`, `3`) after restore.
   - **`2` (Certified):** set certified fields as required by your schema (e.g. ensure `validTill` / `valid_till_date` is present or extended per admin policy; clear `expiredAt` if set). Clear rejection metadata.
8. Set `updatedAt`; optional `restoredAt`, `restoredBy`, `restoreTarget` (`uncertified` | `certified`).
9. **EOI sequencing:** if delete/reject flows compact `eoiSequence`, run the inverse reorder when restoring so sequence numbers stay contiguous without gaps.
10. Audit log: module `products`, action `rejected_restore_product`, metadata `{ urnNo, eoiNo, productId, fromStatus: 3, toStatus, hasCertifiedOnUrn }`.

**Response (200):**

```json
{
  "success": true,
  "urnNo": "URN-20260428123027",
  "productId": "507f1f77bcf86cd799439011",
  "eoiNo": "GPPMI003803",
  "fromStatus": 3,
  "toStatus": 0,
  "hasCertifiedOnUrn": false,
  "updatedAt": "2026-06-09T10:00:00.000Z"
}
```

---

### C) `PATCH /urn` — all rejected products on URN

**Body:**

```json
{
  "urnNo": "URN-20260428123027",
  "targetStatus": 2
}
```

| Field | Required | Notes |
|-------|----------|--------|
| `urnNo` | Yes | |
| `targetStatus` | Yes | **`0` or `2`** only |

**Rules:**

1. Find all products where `urnNo` matches and `productStatus === 3`.
2. If none → **404** with `"No rejected products on this URN"` (prefer over `updatedCount: 0` for clear UI toasts).
3. Apply **same `hasCertifiedOnUrn` gate** as single PATCH.
4. Bulk-update each rejected product to `targetStatus` (same side effects and sequencing as single PATCH).
5. Do **not** change products with status `0`, `1`, `2`, or `4` on the same URN.
6. Recompute URN aggregate status if your list derives `urnStatus` from child products.
7. Audit: summary or per-product (`rejected_restore_urn`).

**Response (200):**

```json
{
  "success": true,
  "urnNo": "URN-20260428123027",
  "targetStatus": 2,
  "hasCertifiedOnUrn": true,
  "updatedProductIds": ["507f1f77bcf86cd799439011", "507f1f77bcf86cd799439012"],
  "updatedEoiNos": ["GPPMI003803", "GPPMI003804"],
  "updatedCount": 2
}
```

---

## Auth & permissions

| HTTP | When |
|------|------|
| **401** | Missing/invalid JWT |
| **403** | Not admin or missing `products:update` |
| **400** | Missing fields, invalid `targetStatus`, gate violation (`0` when URN has certified products) |
| **404** | Unknown product / URN / no rejected rows on URN |
| **409** | Product not in status `3`, or concurrent status change |

Error body: `{ "success": false, "message": "..." }` (consistent with other admin product APIs).

---

## List API enhancements (recommended)

`POST /api/admin/products/list` with `status: [3]` should continue returning only rejected EOIs.

**Add per URN** (when grouping by manufacturer → URN):

```json
{
  "urnNo": "URN-...",
  "hasCertifiedProducts": true,
  "certifiedProductCount": 1,
  "eois": [ /* only rejected */ ]
}
```

This lets the client open the restore modal without an extra round-trip. If omitted, the client will call `GET .../rejected-restore/options`.

**Each EOI row must include:**

- `_id` / `productId` (for PATCH body)
- `eoiNo`
- `productStatus` (or `statusLabel`)

**List hierarchy shape:** manufacturer → `urns[]` → `eois[]`, with `total_urns` / `total_eois` at manufacturer level.

---

## Test cases (must pass)

### Gate

| URN products | `allowedTargets` | `targetStatus: 0` | `targetStatus: 2` |
|--------------|------------------|-------------------|-------------------|
| 1 rejected only | `uncertified`, `certified` | OK → Un-certified list | OK → Certified list |
| 1 rejected + 1 certified | `certified` only | **400** | OK |
| 2 rejected, 0 certified | both | both EOIs → `0` on URN PATCH | both → `2` |

### Single product

1. Rejected EOI, no certified on URN, `targetStatus: 0` → `productStatus = 0`, leaves rejected list.
2. Same, `targetStatus: 2` → `productStatus = 2`, appears in certified list.
3. Rejected EOI, certified sibling exists, `targetStatus: 2` → success.
4. Same URN, `targetStatus: 0` → **400**.
5. Product already `2` or `0` → **409**.
6. `productId` from different URN → **404**.

### URN bulk

1. URN with 3 rejected, `targetStatus: 0`, no certified → all 3 updated.
2. URN with 2 rejected + 1 certified, `targetStatus: 2` → only rejected rows updated.
3. URN with 0 rejected → **404**.

### Idempotency / concurrency

1. Retry same successful PATCH → stable final status (no duplicate audit noise if you dedupe).
2. Two admins restore same EOI → one **409** on stale status.

---

## Optional (v2)

- `PATCH /urn` with `productIds[]` for partial URN restore.
- Renewal-in-progress guard on URN (`urnStatus` 12–17) — reject restore if business requires.
- Vendor notification when admin restores rejected → certified.

---

## Acceptance checklist

- [ ] `GET /options` returns correct `allowedTargets` from live URN product statuses.
- [ ] Single PATCH `3 → 0` when no certified on URN.
- [ ] Single PATCH `3 → 2` always allowed when product is rejected.
- [ ] Single PATCH `3 → 0` blocked when URN has ≥ 1 certified product.
- [ ] URN PATCH updates all `productStatus === 3` rows only.
- [ ] Rejected / Un-certified / Certified list filters reflect new status after restore.
- [ ] Admin-only; vendor JWT rejected.
- [ ] Audit log entries created.
- [ ] List API exposes `productId` / `_id` on each rejected EOI.
