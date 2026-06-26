# Backend prompt: Renewal — Product Discontinue (admin)

Implement admin-only APIs so the **Renew Process → Product Discontinue** tab can list products for a URN and toggle **`productStatus`** between **certified/active (2)** and **discontinued (4)**, matching legacy behavior. The admin frontend in `greenpro-portals` already calls the routes below.

## Problem statement

During renewal, admins must discontinue or re-activate **individual products** under a URN without deleting records or auto-closing the URN. Legacy allowed only **2 ↔ 4** with confirmation, timestamp updates, and JSON success/failure responses.

## Routes (mount under admin + JWT)

Base path:

`/api/admin/renewals/:urnNo/product-discontinue`

All routes require **admin** role (same guard as other `/api/admin/*` routes). **Always scope by `urnNo`** from the URL; reject updates when the product’s stored `urnNo` does not match.

### A) `GET /products`

List products for the URN.

**Response (200):**

```json
{
  "success": true,
  "data": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "eoiNo": "EOI-2024-001",
      "productName": "Sample Product",
      "productStatus": 2,
      "createdAt": "2024-01-15T10:00:00.000Z"
    }
  ]
}
```

- Sort by `createdAt` ascending (or match existing admin list default).
- Return all products for the URN (frontend shows 0/1/3 as read-only; 2/4 are toggleable).

### B) `PATCH /products/:productId/toggle-status`

**Body:**

```json
{
  "currentStatus": 2,
  "reason": "optional string"
}
```

**Rules:**

| `currentStatus` in body | DB must match | New status |
|-------------------------|---------------|------------|
| `2` | `productStatus === 2` | `4` |
| `4` | `productStatus === 4` | `2` |
| `0`, `1`, `3` | — | **400** Bad Request |

- If `currentStatus` does not match DB (another admin changed it): **409 Conflict** with message e.g. `"Product status has changed"`.
- If `productId` not found or not under `:urnNo`: **404**.
- Update `updatedAt` always.
- When `toStatus === 4`: set `discontinuedAt` (now), `discontinuedBy` (admin user id from JWT).
- When `toStatus === 2`: clear `discontinuedAt` and `discontinuedBy`.
- Insert audit row (see schema below).

**Response (200):**

```json
{
  "success": true,
  "productId": "507f1f77bcf86cd799439011",
  "fromStatus": 2,
  "toStatus": 4,
  "updatedAt": "2026-06-02T12:00:00.000Z"
}
```

### C) `PATCH /products/bulk-reactivate`

**Body:**

```json
{
  "productIds": ["507f1f77bcf86cd799439011", "507f1f77bcf86cd799439012"]
}
```

- Set `productStatus = 2` for each id that belongs to `:urnNo` (ignore or skip ids from other URNs).
- Clear `discontinuedAt` / `discontinuedBy` for each updated row.
- Update `updatedAt` on each.
- Write audit per product (`fromStatus` → `2`; use `fromStatus` from DB before update).
- Legacy “select all” = reactivate to **2** only (not a true toggle).

**Response (200):**

```json
{
  "success": true,
  "updatedCount": 2
}
```

## Product schema (extend if missing)

| Field | Type | Notes |
|-------|------|--------|
| `_id` | ObjectId | |
| `urnNo` | string | indexed |
| `eoiNo` | string | |
| `productName` | string | |
| `productStatus` | number | `0` pending, `1` submitted, `2` certified, `3` rejected, `4` discontinued |
| `createdAt` | Date | |
| `updatedAt` | Date | |
| `discontinuedAt` | Date \| null | set when status → 4 |
| `discontinuedBy` | ObjectId \| null | admin user id |

## Optional audit collection: `product_status_audits`

| Field | Type |
|-------|------|
| `productId` | ObjectId |
| `urnNo` | string |
| `fromStatus` | number |
| `toStatus` | number |
| `reason` | string (optional) |
| `changedBy` | ObjectId |
| `changedAt` | Date |

## Business rules

- **Do not delete** product documents.
- Discontinuing one product must **not** change URN-level status or close the renewal.
- Only **2 ↔ 4** on single toggle; bulk endpoint only sets **2**.

## Automated tests (backend)

1. Toggle 2 → 4 success; `discontinuedAt` / `discontinuedBy` set; audit created.
2. Toggle 4 → 2 success; discontinue fields cleared; audit created.
3. `currentStatus` 0/1/3 → 400.
4. Product belongs to different `urnNo` → 404.
5. DB status ≠ body `currentStatus` → 409.
6. Bulk reactivate updates only matching URN ids; returns `updatedCount`.

## Frontend reference

- Service: `admin/lib/renew/productDiscontinue.service.ts`
- Tab: `admin/components/renew-process/RenewProductDiscontinueTab.tsx`
- Unit tests: `admin/lib/renew/productDiscontinue.test.ts`

## Swagger

Register the three endpoints under an **Admin Renewals** tag with `urnNo` and `productId` path params documented.
