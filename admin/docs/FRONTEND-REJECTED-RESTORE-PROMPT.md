# Frontend prompt: Admin — restore rejected products to Un-certified or Certified

**Backend base:** `/api/admin/products/rejected-restore`  
**Auth:** Admin JWT + `products:update` (PATCH) / `products:view` (GET options)  
**Admin list:** `POST /api/admin/products/list` with `status: [3]`

**Implementation:** `admin/lib/products/rejectedRestore.service.ts`, `RejectedRestoreModal.tsx`, `AdminStatusProductsListPage.tsx` (rejected tab), `UnCertifiedProductsHierarchy.tsx`.

---

## Goal

From the **Rejected Products** tab, let admins move EOIs out of **Rejected** (`productStatus: 3`) without re-creating the URN:

| Target | `productStatus` | Appears in tab |
|--------|-----------------|----------------|
| **Un-certified** | `0` (Pending) | Un-certified Products (`status: [0, 1]`) |
| **Certified** | `2` | Certified Products (`status: [2]`) |

**Scope:** single EOI or all rejected EOIs on one URN.

---

## URN certified gate (backend enforced)

Before showing restore targets, the backend evaluates **the whole URN**:

```text
hasCertifiedOnUrn = EXISTS product WHERE urnNo = :urnNo AND productStatus = 2
```

| `hasCertifiedOnUrn` | Allowed restore targets |
|---------------------|-------------------------|
| **false** | Un-certified (`0`) **or** Certified (`2`) |
| **true** | **Certified (`2`) only** |

If admin tries `targetStatus: 0` when the URN already has certified siblings → **400**:

```json
{
  "success": false,
  "message": "This URN already has certified products. Restore to Certified only."
}
```

**Do not infer this from the rejected list alone** — certified siblings are not in `status: [3]` rows.

---

## API endpoints

### 1. `GET /api/admin/products/rejected-restore/options`

```http
GET /api/admin/products/rejected-restore/options?urnNo=URN-20260428123027
Authorization: Bearer <admin_token>
```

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

Use `allowedTargets` to enable/disable radio buttons in the restore modal.

---

### 2. `PATCH /api/admin/products/rejected-restore/product` — single EOI

```json
{
  "urnNo": "URN-20260428123027",
  "productId": "507f1f77bcf86cd799439011",
  "eoiNo": "GPPMI003803",
  "targetStatus": 0
}
```

| Field | Required | Values |
|-------|----------|--------|
| `urnNo` | Yes | URN string |
| `productId` | Yes | Mongo `_id` or numeric `productId` from list |
| `eoiNo` | No | Optional validation / audit |
| `targetStatus` | Yes | **`0`** or **`2`** only |

---

### 3. `PATCH /api/admin/products/rejected-restore/urn` — all rejected on URN

```json
{
  "urnNo": "URN-20260428123027",
  "targetStatus": 2
}
```

---

## HTTP errors

| Case | HTTP |
|------|------|
| Missing/invalid JWT | 401 |
| Not admin / missing permission | 403 |
| Invalid `targetStatus`, gate violation (`0` when URN has certified) | 400 |
| Unknown product / URN / no rejected rows | 404 |
| Product not status `3` / concurrent change | 409 |

---

## List API (`POST /api/admin/products/list`)

Rejected tab: `status: [3]`, `groupBy: "manufacturer"` (default).

Each **URN group** may include:

```json
{
  "urnNo": "URN-20260428123027",
  "hasCertifiedProducts": true,
  "certifiedProductCount": 1,
  "rejectedProductCount": 2,
  "allowedTargets": ["certified"],
  "eois": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "productId": 366,
      "eoiNo": "GPPMI003803",
      "productStatus": 3,
      "statusLabel": "Rejected"
    }
  ]
}
```

If `allowedTargets` is present on the URN row, open the restore modal **without** calling `GET /options`. Otherwise fetch options on modal open.

---

## UI flow (implemented)

### Rejected list — toggle switches (like Expired tab)

- **URN row** — switch in Status column → bulk restore modal (all rejected on URN)
- **EOI row** — switch in Status column → single-product restore modal

Sub-label: **Rejected**. Switch off triggers restore flow.

### Modal (`RejectedRestoreModal`)

1. Radio: **Un-certified** (`targetStatus: 0`) if `allowedTargets` includes `uncertified`
2. Radio: **Certified** (`targetStatus: 2`) if `allowedTargets` includes `certified`
3. Gate note when `hasCertifiedProducts` is true
4. Confirm → `PATCH /product` or `PATCH /urn`
5. On success: refresh rejected list

URN details play button is **hidden** on rejected tab (same as expired).

---

## Client service

`admin/lib/products/rejectedRestore.service.ts`:

- `getRejectedRestoreOptions(urnNo)`
- `restoreRejectedProduct({ urnNo, productId, eoiNo?, targetStatus })`
- `restoreRejectedUrn({ urnNo, targetStatus })`
- `allowedTargetsFromUrnRow(urn)` — skip options GET when list includes targets
- `isRejectedRestoreConflictError(err)` — 409 handling

---

## After restore

| `targetStatus` | User sees product in |
|----------------|----------------------|
| `0` | Un-certified Products (`status: [0, 1]`) |
| `2` | Certified Products (`status: [2]`) |

Product is removed from Rejected list (`status: [3]`).

Backend assigns new `eoiNo` on restore when applicable (see EOI sequence spec).

---

## Acceptance checklist

- [x] Rejected URN with **no** certified siblings → both Un-certified and Certified options shown
- [x] Rejected URN with **≥1** certified sibling → Certified only; Un-certified disabled/hidden
- [x] Single restore via `PATCH /product`
- [x] URN bulk restore via `PATCH /urn`
- [x] `targetStatus: 0` on gated URN → 400 toast via `formatApiError`
- [x] Non-rejected product → 409 toast + list refresh
- [x] List refresh after success
- [x] Toggle requires `products:update`
- [x] URN navigate play button hidden on rejected tab
