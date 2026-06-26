# Backend prompt: Admin — Add Product to existing URN

Implement an **admin-only** API to register **one new product (EOI)** under an **existing URN** on the Un-certified Products flow.

**Do not** use or extend vendor `POST /product-registration/single` for this feature. That route has no `urnNo`, is vendor-scoped, and **creates a new URN**.

**Frontend:** `greenpro-portals/admin` — will call the routes below from a new service (e.g. `admin/lib/products/addProductToUrn.service.ts`).

**EOI numbering:** New active products receive `eoiNo = max(active EOI sequence for manufacturer) + 1`. Rejected, expired, and soft-deleted rows keep their original `eoiNo` and are excluded from the max calculation. Do not renumber sibling active products.

---

## Problem statement

Admins on **Un-certified Products** must add a new EOI to an **existing** `urnNo` without:

- generating a new URN
- changing `urnStatus` (URN workflow position)
- changing `productStatus` on sibling EOIs
- allowing a different category than the URN’s locked category

The new EOI must receive the **next available active `eoiNo`** for the manufacturer.

---

## Product status codes

| Code | Meaning |
|------|---------|
| `0` | Pending (Un-certified) |
| `1` | Submitted (Un-certified) |
| `2` | Certified |
| `3` | Rejected |
| `4` | Expired |

---

## Routes (admin JWT + `products:create` or `products:update`)

Base: `/api/admin/products/urn`

---

### A) `GET /{urnNo}/add-product/context` (recommended)

Preload data for the Add Product form on URN details.

**Example:**

```http
GET /api/admin/products/urn/URN-20260528142848/add-product/context
Authorization: Bearer <admin_token>
```

**Rules:**

1. `urnNo` required → **404** if no products exist for that URN (or URN record not found).
2. Consider only **non-deleted** products: `isDeleted = false` (or `deletedAt IS NULL`).
3. Return URN-locked `categoryId` / `categoryName` from any active sibling.
4. Return `manufacturerId`, `manufacturerName`, `vendorId` if stored.
5. Return current `urnStatus` (numeric).
6. Return `siblingProductStatuses` summary for UI copy (optional).
7. Return `canAddProduct: boolean` + `blockReason` when URN is not eligible.

**Response (200):**

```json
{
  "success": true,
  "urnNo": "URN-20260528142848",
  "categoryId": "6996ddcf14999ba875c7d691",
  "categoryName": "Copper Tubes",
  "manufacturerId": "699562589f4eabba1869abbe",
  "manufacturerName": "prabha vendor",
  "urnStatus": 1,
  "existingEoiCount": 3,
  "activeEoiCount": 2,
  "siblingProductStatuses": [0, 1],
  "defaultProductStatus": 0,
  "canAddProduct": true,
  "blockReason": null,
  "suggestedPlants": [
    {
      "plantName": "Plant A",
      "plantLocation": "Address line",
      "countryId": "64a1b2c3d4e5f6789012345",
      "stateId": "64a1b2c3d4e5f6789012346",
      "city": "Hyderabad"
    }
  ]
}
```

`suggestedPlants` is an optional UX helper (copy from first sibling’s plants); server still validates submitted plants.

**Block examples (`canAddProduct: false`):**

| Condition | HTTP / `blockReason` |
|-----------|----------------------|
| URN not found | **404** |
| All siblings soft-deleted | `"URN has no active products"` |
| URN in renewal lock (`urnStatus` 12–17 — adjust to your enum) | `"Cannot add products while renewal is in progress"` |
| URN closed / archived per domain | `"URN is not open for new products"` |
| Any certified sibling (`productStatus === 2`) on URN | `"URN has certified products"` |

---

### B) `POST /{urnNo}/add-product` — register one product on existing URN

**Example:**

```http
POST /api/admin/products/urn/URN-20260528142848/add-product
Authorization: Bearer <admin_token>
Content-Type: application/json
```

**Body:**

```json
{
  "productName": "New solar panel model",
  "productDetails": "Product description text",
  "plants": [
    {
      "plantName": "Plant A",
      "plantLocation": "123 Industrial Area",
      "countryId": "64a1b2c3d4e5f6789012345",
      "stateId": "64a1b2c3d4e5f6789012346",
      "city": "Hyderabad"
    }
  ]
}
```

| Field | Required | Notes |
|-------|----------|--------|
| `productName` | Yes | Same validation as vendor single registration |
| `productDetails` | Yes | Same validation |
| `plants` | Yes | ≥ 1 plant; each needs `plantName`, `plantLocation`, `countryId`, `stateId`, `city` |
| `categoryId` | No | If sent, must equal URN locked category; **server authoritative** — use URN category regardless |
| `productImage` | No | Optional; JSON-only v1 OK without image |

**Do not accept `urnNo` in body** — path param is authoritative.

---

## Server rules (POST)

### 1. Resolve URN

- Load all **non-deleted** products where `urnNo = :urnNo`.
- **404** if none found / URN unknown.

### 2. Eligibility gate

Reject with **400** when:

- URN is not eligible per same rules as GET context (`canAddProduct === false`).
- Renewal / closed URN per your `urnStatus` policy.
- Any active sibling has `productStatus === 2` (certified on URN).

### 3. Category lock

```text
urnCategoryId = categoryId from active siblings (all products on a URN share one category)
```

- If body `categoryId` present and ≠ `urnCategoryId` → **400** `"Category must match the URN category"`.
- Persist new product with `categoryId = urnCategoryId`.

### 4. `urnStatus` — unchanged

- **Do not** modify `urnStatus` on the URN or on sibling rows.
- **Do not** reset payment, process, or review state.

### 5. Sibling `productStatus` — unchanged

- **Do not** update `productStatus` on existing EOIs.

### 6. New product `productStatus` (“status as is” for the URN context)

Set `productStatus` on the **new row only**:

| Active siblings on URN (`isDeleted = false`) | New `productStatus` |
|---------------------------------------------|---------------------|
| All `0` | `0` |
| All `1` | `1` |
| Mix of `0` and `1` only | `0` (Pending) |
| Any `2` (certified sibling) | **400** — block add from un-certified flow |
| Any `3` (rejected) mixed with `0`/`1` | `0` |
| Only `3` (all rejected) | `0` |
| Only `4` (expired) without active `0`/`1` | **400** `"URN has no active un-certified products"` |

### 7. EOI number assignment

Use **manufacturer** scope (all URNs for that manufacturer):

```text
1. Active products: productStatus IN (0, 1, 2) AND isDeleted = false
2. maxActiveSeq = MAX(numeric suffix of eoiNo)  — or read eoiSequence if stored
3. nextEoiNo = manufacturerPrefix + zeroPad(maxActiveSeq + 1)
```

- Run inside a **transaction** or manufacturer-level lock to avoid duplicate `eoiNo`.
- Rejected (`3`), expired (`4`), soft-deleted rows do **not** count toward max but **keep** their old `eoiNo`.
- Do **not** renumber sibling active products.

**Duplicate `eoiNo` across sections is acceptable** while a rejected product keeps its old number; the new active product must still get the next unused active sequence.

### 8. Linkage fields on new product

Set on insert (from siblings / URN):

- `urnNo` = path `urnNo`
- `manufacturerId`, `vendorId` (if applicable) = from siblings
- `categoryId` = `urnCategoryId`
- `productType` = `0` (online) unless URN dictates otherwise
- `eoiNo`, `eoiSequence` (if stored)
- `productStatus` per rule 6
- `isDeleted` = `false`
- `createdAt`, `updatedAt`
- `addedByAdmin` / `createdBy` = admin user id from JWT (recommended)

### 9. Plants

- Create plant rows the same way as vendor single registration.
- Validate each plant row; optionally accept same structure as `POST /product-registration/single`.

### 10. Audit log

| Field | Value |
|-------|-------|
| `module` | `products` |
| `action` | `admin_add_product_to_urn` |
| `metadata` | `{ urnNo, productId, eoiNo, categoryId, productStatus, manufacturerId, adminUserId }` |

---

## Response (201)

```json
{
  "success": true,
  "urnNo": "URN-20260528142848",
  "productId": "507f1f77bcf86cd799439011",
  "eoiNo": "GPMC031006",
  "productStatus": 0,
  "categoryId": "6996ddcf14999ba875c7d691",
  "categoryName": "Copper Tubes",
  "urnStatus": 1,
  "message": "Product added to URN."
}
```

`urnStatus` in response must equal value **before** insert (unchanged).

---

## HTTP errors

| HTTP | When |
|------|------|
| **401** | Missing/invalid JWT |
| **403** | Not admin / missing permission |
| **400** | Validation, category mismatch, URN not eligible, certified sibling block |
| **404** | Unknown `urnNo` |
| **409** | EOI sequence conflict / concurrent add — `"Could not assign EOI number; retry"` |

Error body: `{ "success": false, "message": "..." }`.

---

## List / details after add

- `POST /api/admin/products/list` with `status: [0, 1]` must include the new EOI under the **same** `urnNo`.
- `GET /api/admin/products/details/{urnNo}` must return the new row on next fetch.
- `totalEoi` on URN group in list response increments by 1.

---

## What NOT to use

| Endpoint | Reason |
|----------|--------|
| `POST /product-registration/single` | No `urnNo`; creates new URN; vendor auth |
| `POST /product-registration/bulk` | New batch / new URN workflow |
| `PUT /product-registration/{id}` | Update only, not create |

---

## Test cases (must pass)

### Happy path

1. URN with 2 pending EOIs (`0`) → add product → 3rd EOI, `productStatus 0`, new `eoiNo`, `urnStatus` unchanged.
2. URN with all submitted (`1`) → new EOI `productStatus 1`.
3. URN mix `0` + `1` → new EOI `0`.

### Category

1. URN category `Copper Tubes` → add with matching category → success.
2. Body `categoryId` wrong → **400**.
3. Omit `categoryId` → server uses URN category → success.

### EOI sequence

1. Active max `1005` → new `1006`.
2. Rejected sibling still `1003`; new active product gets next sequence after active max, not a reused rejected slot when an active product already holds that number.

### Status preservation

1. Sibling EOIs unchanged after add.
2. `urnStatus` before = after.

### Negative

1. Unknown URN → **404**.
2. URN in renewal lock → **400**.
3. URN with certified sibling → **400**.
4. Empty plants → **400**.
5. Vendor JWT on admin route → **403**.
6. Two concurrent adds → distinct `eoiNo` or one **409**.

---

## Acceptance checklist

- [ ] `GET .../add-product/context` returns locked category + eligibility.
- [ ] `POST .../add-product` adds one EOI to existing URN only.
- [ ] No new `urnNo` generated.
- [ ] `urnStatus` unchanged.
- [ ] Sibling `productStatus` unchanged.
- [ ] New `eoiNo` = max active + 1 per manufacturer.
- [ ] Category locked to URN.
- [ ] Admin-only; vendor `POST /product-registration/single` unchanged.
- [ ] Audit log created.
- [ ] List and details APIs show new EOI under same URN.
