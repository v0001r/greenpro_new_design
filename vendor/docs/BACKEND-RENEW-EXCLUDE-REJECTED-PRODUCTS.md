# Backend prompt: exclude rejected products from renewal

**Copy this entire file into your backend/API ticket.**

## Problem

Vendor **Renew Certification** list and **Renew Process → Quick View → Products List** currently show EOIs with `productStatus = 3` (**Rejected**). Rejected products must **never** appear in any renewal flow (list, quick view, details, or renew cycle creation).

Example seen in UI:

- `Test Product 2 (GPPMI003030)` with status **Rejected** under a renew URN quick view.

Frontend calls these APIs and renders whatever the API returns — there is **no** reliable server-side filter today.

## Product status enum (confirm with DB)

| `productStatus` | Meaning | Include in renew? |
|-----------------|---------|-------------------|
| `0` | Pending | **No** |
| `1` | Submitted | **No** |
| `2` | Certified | **Yes** (only status eligible for renewal) |
| `3` | Rejected | **Never** |
| `4` | Discontinued / Expired | **No** (unless product explicitly allows discontinued renew — default **No**) |

**Rule:** Renewal surfaces must only return products where `productStatus === 2` (Certified). **Always exclude** `productStatus === 3` (Rejected).

## APIs to fix (server-side filter required)

Apply the same filter in the **service/query layer** (not only in one controller) so all renew entry points stay consistent.

### 1. Vendor renew listing

| Method | Path | Used by |
|--------|------|---------|
| `GET` | `/products/renew-list` | Vendor → Renew Certification page |

**Expected:**

- Each URN group’s `eois` / `products` array contains **only** `productStatus === 2`.
- Recompute `totalEoi` / counts after filtering.
- If a URN has **no** certified EOIs left after filter, **omit the URN** from the list (preferred) or return it with `eois: []` and document which behavior you chose.

### 2. Admin renew listing

| Method | Path | Used by |
|--------|------|---------|
| `GET` | `/renew/admin/renew-list` | Admin → Products → Renew |

Same rules as §1.

### 3. Vendor renew quick view

| Method | Path | Used by |
|--------|------|---------|
| `GET` | `/renew/vendor/quick-view/:urnNo` | Vendor → Renew Process → Quick View |

**Fields to filter:**

- `products` / `productList` / `eois`
- Any nested list used for “Products List” table

Return only certified products (`productStatus === 2`).

### 4. Admin renew quick view

| Method | Path | Used by |
|--------|------|---------|
| `GET` | `/renew/admin/quick-view/:urnNo` | Admin → Renew Process → Quick View |

Same as §3.

### 5. Vendor / admin renew details

| Method | Path |
|--------|------|
| `GET` | `/renew/details/:urnNo?renewalCycleId=` |
| `GET` | `/renew/admin/details/:urnNo?renewalCycleId=` |

**Fields to filter:**

- `product_details_list` / `productDetailsList`
- `data[0]` product rows joined for renew tabs

Rejected EOIs must not be in the details payload used to hydrate renew process tabs.

### 6. Renew cycle creation / URN renew initiation (if applicable)

Wherever the backend attaches products to a **renewal cycle** or `process_renew_*` scope:

- Do **not** attach or copy rows for `productStatus === 3`.
- Do **not** allow starting renew for a URN whose only EOIs are rejected.

## Implementation guidance

```typescript
// Pseudocode — use your ORM/query style
const RENEW_ELIGIBLE_PRODUCT_STATUS = 2; // Certified only
const REJECTED_PRODUCT_STATUS = 3;

function isRenewEligibleProduct(row: { productStatus?: number }) {
  const status = Number(row.productStatus);
  if (status === REJECTED_PRODUCT_STATUS) return false;
  return status === RENEW_ELIGIBLE_PRODUCT_STATUS;
}

// Mongo example
{ productStatus: 2 }

// SQL example
WHERE product_status = 2
```

- Filter at **database query** when possible (index-friendly).
- When building grouped URN → EOI responses, filter **before** grouping counts.
- Add unit/integration tests:
  - URN with 1 certified + 1 rejected → list shows **1** EOI only.
  - Quick view for that URN → **1** product row only.
  - Rejected-only URN → **not** in `/products/renew-list`.

## Acceptance criteria

1. `GET /products/renew-list` — no row with `productStatus: 3`.
2. `GET /renew/vendor/quick-view/:urnNo` — `products` / `eois` has no `productStatus: 3`.
3. `GET /renew/details/:urnNo` — `product_details_list` has no rejected EOIs.
4. Admin equivalents (`/renew/admin/renew-list`, `/renew/admin/quick-view`, `/renew/admin/details`) behave the same.
5. Existing certified renew flows unchanged (certified EOIs still listed).

## Frontend note

`greenpro-portals` vendor UI will add a **defensive client-side filter** (`productStatus !== 3`) on renew list and quick view so stale API responses do not show rejected rows. **Authoritative fix must be backend** so exports, counts, and renew cycle data stay correct.

## Test URN (from QA)

- URN with mixed certified + rejected EOIs under same URN — after fix, only certified EOIs appear in renew UI.
