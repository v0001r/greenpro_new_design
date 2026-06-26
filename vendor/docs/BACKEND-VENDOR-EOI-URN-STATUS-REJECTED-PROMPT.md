# Backend prompt: Vendor EOI list — return `Rejected` URN status (not `Inactive`)

## Problem

`GET /product-registration/list` (grouped URN response) currently sets `urnStatus` / `urn_status` to **`Inactive`** when products under the URN are **rejected** (`productStatus = 3`). The vendor **EOI List → URN** column must show **`Rejected`**, not `Inactive`.

`Inactive` must remain reserved for genuinely inactive URNs (e.g. soft-deleted / discontinued products with no active EOIs), not admin/vendor proposal or certification rejections.

## Required API behaviour

### URN-level `urnStatus` / `urn_status` on list response

| Condition | Return |
|-----------|--------|
| All EOIs under URN have `productStatus = 3` | **`Rejected`** (string) or numeric **`3`** |
| All EOIs expired (`productStatus = 4`) | **`Expired`** / **`4`** |
| URN has active uncertified EOIs (`0`, `1`) | **`Pending`** / **`Active`** (existing rules) |
| Certified URN | **`Certified`** / **`2`** |
| Soft-deleted / discontinued only (no active EOIs, not rejected) | **`Inactive`** |

Align string and numeric mappings with admin `normalizeUrnStatusFromApi` in `admin/lib/adminProductsList.ts`:

| Code | Label |
|------|--------|
| 0 | Pending |
| 1 | Active / Submitted |
| 2 | Certified |
| 3 | Rejected |
| 4 | Expired |

### Proposal / payment rejection flows

When admin rejects a **proposal** or **payment proof** and the URN/product moves to rejected state:

- Set `productStatus = 3` on affected product rows.
- Set grouped list `urnStatus` to **`Rejected`**, not `Inactive`.
- Activity log may still describe proposal/payment; status label must be consistent.

### Endpoints

- `GET /product-registration/list` (vendor EOI list — grouped `data[]` with `urnNo`, `urnStatus`, `eois[]`)
- Any other vendor list/export that surfaces URN status for the same records

## Frontend fallback (deployed)

Until API is updated, vendor portal derives `Rejected` when API sends `Inactive` and **all** EOIs have `productStatus = 3` (`vendor/lib/vendorUrnListStatus.ts`). Backend should still return the correct label for mixed/partial states and exports.

## Test checklist

- [ ] URN with all EOIs `productStatus = 3` → `urnStatus: "Rejected"` (not `Inactive`)
- [ ] Genuinely inactive URN (soft-delete, no rejected EOIs) → `urnStatus: "Inactive"`
- [ ] Pending URN → `Pending`; submitted/active → `Active`
- [ ] Certified URN → `Certified` or `Active` per existing contract
- [ ] Vendor export / payment history unaffected
