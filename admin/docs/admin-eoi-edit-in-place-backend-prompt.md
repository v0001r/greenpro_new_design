# Backend prompt: Admin EOI edit must not create a new URN

Use this document to fix **`PUT /product-registration/{id}`** (and related list APIs) so editing **product name** and **product description** from the admin **Un-certified Products** hierarchy **updates the existing product in place** and **never** creates a new URN or moves the EOI to another URN.

## Problem (reported)

**Steps:**

1. Admin opens **Products → Un-certified Products**.
2. Expands manufacturer → URN (e.g. `URN-20250514060218`) → EOI (e.g. `GPPMI003803`).
3. Clicks **Edit**, changes **product name** and/or **description**, saves.

**Actual:** A **new URN** is created and the EOI appears under that new URN.

**Expected:** Same `_id`, same `eoiNo`, same `urnNo`; only `productName` / `productDetails` change.

## Root cause (likely)

One or more of:

1. **`PUT /product-registration/{id}`** treats the update like a **new registration** and generates a fresh `urnNo` instead of updating the existing product document.
2. **Path `{id}`** is not the MongoDB product `_id` (e.g. client sent `eoiNo` or a synthetic key) → server creates a new product/URN.
3. List API omits **`_id`** on nested `eois[]` → admin used wrong identifier (frontend now blocks this; still fix list).
4. Update handler does not filter by existing **`urnNo`** and accidentally duplicates registration.

## Frontend contract (implemented)

### List API — required on every EOI in hierarchy

`POST /api/admin/products/list` → each EOI object **must** include:

```json
{
  "_id": "507f1f77bcf86cd799439011",
  "eoiNo": "GPPMI003803",
  "urnNo": "URN-20250514060218",
  "productName": "...",
  "productDetails": "..."
}
```

| Field | Required | Notes |
|--------|----------|--------|
| `_id` | **Yes** | 24-char hex MongoDB ObjectId of the **product** document |
| `eoiNo` | Yes | Unchanged on edit |
| `urnNo` | Recommended on each EOI (or derivable server-side from product) |

Admin UI uses `_id` only for PUT/DELETE. If `_id` is missing or not a valid ObjectId, edit is disabled with an error.

### Update API — `PUT /product-registration/{productMongoId}`

**Path:** `{productMongoId}` = existing product document `_id` (24-char hex).

**Body (admin sends):**

```json
{
  "productName": "Updated product name",
  "productDetails": "Updated description text",
  "urnNo": "URN-20250514060218",
  "eoiNo": "GPPMI003803"
}
```

| Field | Type | Required | Notes |
|--------|------|----------|--------|
| `productName` | string | Yes | Validated on frontend |
| `productDetails` | string | Yes | Validated on frontend |
| `urnNo` | string | **Yes** | **Must match** the product’s current URN; server must reject mismatch |
| `eoiNo` | string | **Yes** | **Must match** the product’s current EOI; server must reject mismatch |

### Server-side behavior (required)

1. Load product by `_id` from path. If not found → **404**.
2. Verify `body.urnNo` equals `product.urnNo` (and `body.eoiNo` equals `product.eoiNo` if stored). If mismatch → **400** with clear message (prevents wrong-document update).
3. **Update only** allowed fields: e.g. `productName`, `productDetails`, `updatedAt`. **Do not** set or regenerate `urnNo`, `eoiNo`, registration batch ids, or manufacturer linkage unless explicitly required.
4. **Do not** call internal “create registration” / “generate URN” logic on PUT.
5. Return the **same** `_id`, `urnNo`, `eoiNo` in the response.

### Example success response

```json
{
  "success": true,
  "message": "Product updated successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "eoiNo": "GPPMI003803",
    "urnNo": "URN-20250514060218",
    "productName": "Updated product name",
    "productDetails": "Updated description text"
  }
}
```

### Error cases

| HTTP | When |
|------|------|
| 400 | Missing/blank `productName` or `productDetails` |
| 400 | `urnNo` or `eoiNo` does not match the product identified by `{id}` |
| 400 | Invalid `{id}` format (not ObjectId) |
| 404 | Product not found |
| 409 | Optional: product locked / wrong status for edit |

## Activity log (recommended)

On successful in-place update:

- Action: `admin_eoi_product_updated`
- Metadata: `{ urnNo, eoiNo, productId, fields: ["productName", "productDetails"] }`

## Regression tests (backend)

- [ ] PUT with valid `_id` + matching `urnNo`/`eoiNo` → same URN in DB, same `eoiNo`, updated text fields only.
- [ ] PUT does **not** increment URN count for manufacturer.
- [ ] PUT with wrong `urnNo` in body → **400**, no new URN.
- [ ] PUT with non-ObjectId path → **400** or **404**, no new document.
- [ ] List after edit still shows EOI under **original** URN only.

## Related endpoints (unchanged intent)

| Endpoint | Note |
|----------|------|
| `DELETE /product/{id}` | Same `{id}` = MongoDB `_id`; must not orphan URNs incorrectly |
| `POST /product-registration/single` | **Create only** — may generate new URN; not used for admin edit |

## Frontend reference

| File | Change |
|------|--------|
| `admin/lib/productMongoId.ts` | Valid ObjectId + read `_id` from list rows |
| `admin/lib/adminProductsList.ts` | `productMongoId` on each EOI row |
| `admin/app/dashboard/products/un-certified/page.tsx` | PUT body includes `urnNo`, `eoiNo`; validates `_id` |
| `admin/lib/uncertifiedProductWorkflow.ts` | `buildAdminUpdateEoiBody()` |

## Distinction from vendor proposal / payment flows

This prompt is only for **admin editing EOI product name/description** on the products list. It is unrelated to `vendor_proposal_approval_status` or `payment_rejection_remarks`.
