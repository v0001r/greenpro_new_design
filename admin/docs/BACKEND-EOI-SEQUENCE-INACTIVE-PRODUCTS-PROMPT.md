# Backend prompt: EOI numbering for Rejected, Deleted, and Discontinued products

Implement and enforce **manufacturer-scoped EOI sequence rules** when products leave the active pool (rejected, deleted, discontinued) and when they return to an **active** status (Un-certified or Certified).

This document is the authoritative backend spec for EOI reassignment. Apply it anywhere a product transitions **inactive → active**.

---

## Problem statement

GreenPro assigns each manufacturer a sequential EOI number (e.g. `GPMC031001`, `GPMC031002`, `GPMC031003`). Three lifecycle events remove a product from the **active** sequence:

| Concept | How it is stored | Portal visibility | Behaviour for EOI numbering |
|---------|------------------|-------------------|-----------------------------|
| **Product Rejected** | `productStatus = 3` | Rejected list | Inactive — keeps original `eoiNo` while rejected |
| **Product Deleted** | soft-delete (`isDeleted` / `deletedAt`) | Hidden from all lists | Inactive — keeps original `eoiNo` on record |
| **Product Discontinued (Renewal)** | **soft-delete only** — **no `productStatus` change** | Hidden from all lists | **Same as Product Deleted** |

**Important — Discontinued ≠ status `4`:**

- **Renewal discontinue** must **not** set `productStatus = 4`.
- `productStatus` stays unchanged (typically `2` Certified) on the row; the product is removed from portal lists via **soft-delete**.
- Status `4` is reserved for **Expired** products (natural certificate expiry), which is a separate flow.

**Rejected** products can later be restored by admin to:

| Restore target | `productStatus` | Admin list tab |
|----------------|-----------------|----------------|
| Un-certified | `0` (Pending) | Un-certified Products |
| Certified | `2` | Certified Products |

**Core rule:**

1. **While inactive** (rejected / soft-deleted / discontinued): the product **keeps its original `eoiNo`**, even if that number is already used by a different **active** product under the same manufacturer.
2. **When returning to active** (restore rejected, undo soft-delete, restore discontinued): the product must receive a **new** `eoiNo` = **next available active EOI number** for that manufacturer (`max active sequence + 1`).
3. **Active products never have their `eoiNo` changed** because another product became inactive.

Duplicate `eoiNo` values across **different list sections** (e.g. Rejected vs Un-certified) are **expected and acceptable** until the inactive product is restored.

---

## Product status codes (reference)

| Code | Meaning | Active for EOI sequence? |
|------|---------|----------------------------|
| `0` | Pending (Un-certified) | **Yes** (if not soft-deleted) |
| `1` | Submitted (Un-certified) | **Yes** (if not soft-deleted) |
| `2` | Certified | **Yes** (if not soft-deleted) |
| `3` | Rejected | **No** |
| `4` | Expired (natural expiry) | **No** |

**Soft-deleted** products (delete or renewal discontinue) are **not active** for EOI sequence regardless of `productStatus` on the row.

---

## Definitions

### Manufacturer scope

EOI numbers are unique **per manufacturer** (not per URN). Sequence calculation must use **all products** linked to the manufacturer, across all URNs.

Resolve manufacturer from the product row (`manufacturerId` / `manufacturer_id`) or via URN → manufacturer mapping — use the same source as new product registration.

### Active product

A product is **active** when:

```text
productStatus IN (0, 1, 2)
AND isDeleted = false (or deletedAt IS NULL)
```

### Inactive product

A product is **inactive** when:

```text
productStatus IN (3, 4)   -- rejected or expired
OR isDeleted = true       -- deleted OR discontinued during renewal
```

Inactive products **retain** their stored `eoiNo` and **do not** participate in `next active EOI` calculation.

### Discontinued vs deleted

For EOI numbering and portal behaviour, **renewal discontinue and admin/vendor delete are the same operation**: soft-delete the product row. The only difference is audit metadata:

| Field | Delete | Discontinue (renewal) |
|-------|--------|------------------------|
| `isDeleted` / `deletedAt` | set | set |
| `productStatus` | **unchanged** | **unchanged** |
| `discontinuedAt` / `discontinuedBy` | optional | **required** |
| `discontinueReason` | — | optional string from admin |

### EOI number format

Stored value: `{prefix}{sequence}`

Example: `GPMC031003` → prefix `GPMC03`, numeric suffix `1003`.

Implementation must parse the **numeric suffix** consistently (same parser as bulk registration / single registration). If you store `eoiSequence` separately, keep it in sync with `eoiNo` on every assignment.

---

## Rules summary

| Event | Change `productStatus`? | Soft-delete? | Change `eoiNo`? | Renumber other active products? |
|-------|-------------------------|--------------|-----------------|--------------------------------|
| Reject product | → `3` | No | **No** — keep original | **No** |
| Delete product | **No** | **Yes** | **No** — keep on record | **No** |
| Discontinue (renewal) | **No** | **Yes** | **No** — keep on record | **No** |
| New registration (active) | `0` or `1` | No | **Yes** — assign next active | **No** |
| Restore rejected → Un-certified | `3` → `0` | No | **Yes** — assign next active | **No** |
| Restore rejected → Certified | `3` → `2` | No | **Yes** — assign next active | **No** |
| Restore discontinued / undo delete | **No** (status unchanged) | clear soft-delete | **Yes** — assign next active | **No** |

---

## Algorithm: next active EOI number

Use this whenever a product **enters** the active pool (new registration, rejected restore, restore discontinued / undo delete).

```text
INPUT: manufacturerId

1. Load all products for manufacturerId where:
     productStatus IN (0, 1, 2)
     AND isDeleted = false (deletedAt IS NULL)

2. For each active product, parse numeric suffix from eoiNo (or read eoiSequence).

3. maxActiveSeq = MAX(numeric suffixes)
   If no active products exist → maxActiveSeq = 0
   (Use manufacturer’s configured start sequence if you have one, e.g. 1000)

4. nextSeq = maxActiveSeq + 1

5. nextEoiNo = manufacturerPrefix + zeroPadded(nextSeq)
   (Same padding rules as registration)

OUTPUT: nextEoiNo, nextSeq
```

**Do not:**

- Reuse the inactive product’s old suffix if that number is already taken by an active product.
- Shift or decrement `eoiNo` on remaining active products when one becomes inactive.
- Include rejected (`3`), expired (`4`), or soft-deleted rows in step 1.

**Concurrency:** run assignment inside a transaction or with a manufacturer-level lock so two simultaneous registrations/restores cannot receive the same `eoiNo`.

---

## Worked example (from business rules)

### Initial state — all active

| EOI | Status |
|-----|--------|
| GPMC031001 | active (`0`/`1`/`2`) |
| GPMC031002 | active |
| GPMC031003 | active |

`maxActiveSeq = 1003`

### Step 1 — GPMC031003 rejected

| EOI | Status | Section |
|-----|--------|---------|
| GPMC031001 | active | Un-certified / Certified |
| GPMC031002 | active | Un-certified / Certified |
| GPMC031003 | **rejected (`3`)** | **Rejected** |

- `GPMC031003` **keeps** `eoiNo = GPMC031003`.
- Active max is still `1002` (rejected row excluded).

### Step 2 — vendor uploads new products under another URN

Next active assignment: `1002 + 1 = 1003` → `GPMC031003`, then `1004`, `1005`.

| EOI | Status | Section |
|-----|--------|---------|
| GPMC031001 | active | Un-certified / Certified |
| GPMC031002 | active | Un-certified / Certified |
| **GPMC031003** | **rejected (`3`)** | **Rejected** (old product) |
| **GPMC031003** | active | **Un-certified** (new product) |
| GPMC031004 | active | Un-certified |
| GPMC031005 | active | Un-certified |

**Duplicate `GPMC031003` across Rejected and Un-certified is valid** until the rejected row is restored.

### Step 3 — admin restores rejected GPMC031003 → Un-certified or Certified

Active max is now `1005`.

```text
nextSeq = 1005 + 1 = 1006
new eoiNo = GPMC031006
```

| Field | Value |
|-------|-------|
| `previousEoiNo` | `GPMC031003` |
| `eoiNo` (after restore) | `GPMC031006` |
| `productStatus` | `0` or `2` per restore target |

The new active `GPMC031003` product is unchanged.

---

## Where to implement

### 1. Reject product (`productStatus` → `3`)

**Triggers:** admin certification-fee rejection, admin manual reject, vendor proposal rejection, any flow that sets status `3`.

- Set `productStatus = 3`.
- **Do not** soft-delete.
- **Do not** change `eoiNo`.
- **Do not** renumber sibling active products.
- Store rejection metadata (`rejectedAt`, `rejectedBy`, etc.) if applicable.

### 2. Delete product

**Triggers:** admin delete EOI, vendor delete (if allowed).

- Set `isDeleted = true`, `deletedAt = now`, `deletedBy` (user id).
- **`productStatus` unchanged.**
- **Do not** change `eoiNo`.
- **Do not** renumber remaining active products.
- Product **must not appear** in admin or vendor list APIs (filter `isDeleted = false`).

### 3. Discontinue during renewal (soft-delete only)

**Triggers:** `PATCH /api/admin/renewals/:urnNo/product-discontinue/...`

**Do not** set `productStatus = 4`. Discontinue is **not** an expired-product flow.

On discontinue:

```text
isDeleted        = true
deletedAt        = now
discontinuedAt   = now
discontinuedBy   = admin user id from JWT
discontinueReason = optional body.reason
productStatus    = UNCHANGED (e.g. remains 2)
eoiNo            = UNCHANGED
```

- Product disappears from **all portal lists** (admin certified, vendor certified, renewal product lists, etc.) — same visibility as delete.
- **Do not** renumber sibling active products.
- Audit: `action = product_discontinued`, metadata `{ urnNo, productId, eoiNo, productStatus, discontinuedAt }`.

**List API for discontinue tab (`GET .../product-discontinue/products`):**

- Return only **non-deleted** products for the URN (`isDeleted = false`).
- Soft-deleted / discontinued products are **not** returned (they are gone from the portal).
- Toggle UI becomes **discontinue only** (no reactivate of soft-deleted rows from this screen unless you add a separate admin restore flow).

If legacy API used `currentStatus: 2` → `4`, **replace** with soft-delete behaviour above. Response example:

```json
{
  "success": true,
  "productId": "507f1f77bcf86cd799439011",
  "eoiNo": "GPMC031004",
  "productStatus": 2,
  "discontinuedAt": "2026-06-09T12:00:00.000Z",
  "isDeleted": true
}
```

### 4. Restore rejected product (`3` → `0` or `3` → `2`)

**Triggers:**

- `PATCH /api/admin/products/rejected-restore/product`
- `PATCH /api/admin/products/rejected-restore/urn`

**After** status gate and URN certified-sibling checks pass:

1. Read `previousEoiNo = product.eoiNo`.
2. Resolve `manufacturerId` for the product.
3. Compute `nextEoiNo` via **next active EOI algorithm**.
4. Update product:
   - `eoiNo = nextEoiNo`
   - `eoiSequence = parsed suffix of nextEoiNo` (if stored)
   - `productStatus = targetStatus` (`0` or `2`)
   - `previousEoiNo` = `previousEoiNo` (audit field — recommended)
   - `eoiReassignedAt` = now (optional)
   - clear rejection metadata
5. For `targetStatus === 2`: apply certified side effects (`validTill`, etc.) per your domain rules.
6. URN bulk restore: run steps 1–5 **per rejected product**; each restored product gets its **own** next sequential number (increment within the same transaction).

**Response must include both numbers:**

```json
{
  "success": true,
  "productId": "507f1f77bcf86cd799439011",
  "urnNo": "URN-20260528190931",
  "previousEoiNo": "GPMC031003",
  "eoiNo": "GPMC031006",
  "fromStatus": 3,
  "toStatus": 0,
  "updatedAt": "2026-06-09T12:00:00.000Z"
}
```

### 5. Restore discontinued / undo soft-delete (if supported)

**Triggers:** dedicated admin restore endpoint, or undo-delete flow.

- Clear `isDeleted`, `deletedAt`, `discontinuedAt`, `discontinuedBy`.
- **`productStatus` unchanged** (was already `2` when discontinued).
- Reassign `eoiNo` via **next active EOI algorithm** (same as rejected restore).
- Set `previousEoiNo` to the old number before reassignment.
- Product reappears in certified (or appropriate) list with **new** `eoiNo`.

There is **no** `4 → 2` status toggle for discontinue — that pattern applied only to the old expired/discontinued conflation and must not be used for renewal discontinue.

### 6. New product registration (unchanged intent, confirm alignment)

**Triggers:** vendor single/bulk registration.

- Assign `eoiNo` using **next active EOI algorithm** only.
- Soft-deleted and rejected rows must not block the sequence incorrectly — excluded from max calculation.

---

## Schema recommendations

Add or confirm fields on the product document:

| Field | Type | Notes |
|-------|------|--------|
| `eoiNo` | string | Current display number |
| `eoiSequence` | number | Optional numeric suffix; keep aligned with `eoiNo` |
| `manufacturerId` | ObjectId / string | Required for sequence scope |
| `urnNo` | string | |
| `productStatus` | number | `0`–`4`; **unchanged** on delete/discontinue |
| `isDeleted` | boolean | `true` for delete and renewal discontinue |
| `deletedAt` | Date \| null | Set on soft-delete |
| `deletedBy` | ObjectId \| null | User who deleted / discontinued |
| `discontinuedAt` | Date \| null | Set only for renewal discontinue |
| `discontinuedBy` | ObjectId \| null | Admin who discontinued |
| `discontinueReason` | string \| null | Optional |
| `previousEoiNo` | string \| null | Last `eoiNo` before reassignment on restore |
| `eoiReassignedAt` | Date \| null | When `eoiNo` was last regenerated |
| `rejectedAt` | Date \| null | Rejection audit |

**Indexes:**

- `{ manufacturerId: 1, productStatus: 1, isDeleted: 1 }` — active max query
- `{ manufacturerId: 1, eoiNo: 1 }` — uniqueness check among **active** only (see below)

### Uniqueness constraint

Enforce **unique `eoiNo` per manufacturer among active products only**:

```text
productStatus IN (0, 1, 2) AND isDeleted = false
```

Do **not** enforce global uniqueness across inactive rows — rejected `GPMC031003` and active `GPMC031003` must coexist.

### List API filter (all product list endpoints)

Every admin and vendor list/query must exclude soft-deleted rows by default:

```text
WHERE isDeleted = false   (or deletedAt IS NULL)
```

Unless the endpoint is explicitly for rejected (`productStatus = 3`) or expired (`productStatus = 4`) audit views.

---

## URN certified-sibling gate (restore rejected only)

When restoring rejected → Un-certified (`0`), if the URN already has ≥ 1 certified product (`productStatus === 2` and `isDeleted = false`), block with **400**:

```json
{
  "success": false,
  "message": "This URN already has certified products. Restore to Certified only."
}
```

EOI reassignment runs **after** this gate passes. Restore to Certified (`2`) is always allowed for rejected products.

---

## Audit log

Log EOI changes on every reassignment:

| Field | Example |
|-------|---------|
| `module` | `products` |
| `action` | `eoi_reassigned_on_restore` / `product_discontinued` / `product_soft_deleted` |
| `metadata` | `{ productId, urnNo, manufacturerId, previousEoiNo, eoiNo, fromStatus, toStatus, isDeleted, reason }` |

---

## Downstream updates after `eoiNo` change

When `eoiNo` is reassigned, update references if your system stores denormalized copies:

- Payment records linked by `eoiNo`
- Certificate PDF / passport generation keys
- Renewal `process_renew_*` rows keyed by `eoiNo` (if applicable)
- Product name change requests
- Admin / vendor list caches

Minimum: product document and any **certificate** artifacts must use the new `eoiNo` after restore.

---

## Test cases (must pass)

### Inactive — keep original number

1. Reject active `GPMC031003` → status `3`, `eoiNo` still `GPMC031003`, `isDeleted = false`.
2. Discontinue `GPMC031002` during renewal → `isDeleted = true`, `productStatus` still `2`, `eoiNo` unchanged, **not visible** in portal lists.
3. Delete `GPMC031001` → `isDeleted = true`, `productStatus` unchanged, remaining active `eoiNo` values unchanged.

### Discontinue must not change status

1. Certified product (`productStatus = 2`) discontinued → `productStatus` remains `2`, `isDeleted = true`.
2. Product must **not** appear in certified list, vendor certified list, or discontinue tab list after soft-delete.
3. `productStatus` must **never** become `4` from renewal discontinue.

### New registration after reject

1. Active: `001`, `002`; rejected: `003`.
2. Register 3 new products → receive `003`, `004`, `005`.
3. Rejected row still shows `003` in Rejected list.

### Restore rejected — reassignment

1. State: active `003`,`004`,`005`; rejected old product also `003`.
2. Restore rejected → Un-certified → new `eoiNo = 006` (not `003`).
3. Active `003` product unchanged.

### Restore discontinued (if supported)

1. Discontinue `GPMC031004` (soft-delete, status stays `2`).
2. New registrations fill up to `005`.
3. Restore discontinued → clear `isDeleted`, new `eoiNo = 006`, `productStatus` still `2`.

### Concurrency

1. Two simultaneous restores for same manufacturer → distinct `eoiNo` values, no duplicate among active rows.

### Negative

1. Restore product not in status `3` → **409**.
2. Restore rejected → `0` when URN has certified products → **400** (before EOI assignment).
3. Discontinue already soft-deleted product → **409**.

---

## Acceptance checklist

- [ ] Reject sets `productStatus = 3` only — no soft-delete, no `eoiNo` change.
- [ ] Delete soft-deletes — `productStatus` unchanged, `eoiNo` unchanged, hidden from lists.
- [ ] **Renewal discontinue soft-deletes — `productStatus` unchanged (never set to `4`).**
- [ ] Reject / delete / discontinue do **not** renumber sibling **active** products.
- [ ] All list APIs filter `isDeleted = false` by default.
- [ ] New registrations use `max(active sequence) + 1` per manufacturer.
- [ ] Duplicate `eoiNo` across inactive + active sections is allowed.
- [ ] Restore rejected (`3` → `0` or `3` → `2`) assigns new `eoiNo = max active + 1`.
- [ ] Restore discontinued / undo delete assigns new `eoiNo` without changing `productStatus`.
- [ ] API responses include `previousEoiNo` and new `eoiNo` on restore.
- [ ] Uniqueness enforced among **active, non-deleted** products per manufacturer only.
- [ ] Manufacturer-level locking / transaction prevents duplicate assignments.
- [ ] Audit log records discontinue as soft-delete with unchanged `productStatus`.
