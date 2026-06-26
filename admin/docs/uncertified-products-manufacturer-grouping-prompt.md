# Backend Prompt: Admin Products List — Manufacturer → URN → EOI Hierarchy

Use this prompt to restructure **`POST /api/admin/products/list`** (and matching **export** if applicable) for the **Un-certified Products** admin screen.

## Context

**Current response:** flat or URN-grouped only:

```json
{
  "success": true,
  "data": [
    {
      "urnNo": "URN-20260514124314",
      "urnStatus": "Pending",
      "createdDate": "2026-05-14T11:29:18.233Z",
      "totalEoi": 5,
      "eois": [{ "_id": "...", "eoiNo": "GPPMI003004", "productName": "..." }]
    }
  ],
  "total": 17,
  "page": 1,
  "limit": 10
}
```

**Required response:** **Manufacturer** as the top-level group, then **URN**, then **EOI** list.

**UI hierarchy (implemented in admin frontend):**

1. **Manufacturer row (accordion level 1)**  
   - Manufacturer name  
   - Total URNs  
   - Total EOIs  

2. **URN row (accordion level 2, inside manufacturer)**  
   - URN number  
   - Total EOIs under that URN  
   - URN status  
   - Created date  
   - Action: go to URN details  

3. **EOI table (level 3, inside URN)**  
   - EOI number, client/manufacturer name, product/category, date, status, view/edit/delete  

Only **one manufacturer** and **one URN** should be expanded at a time per level (handled on frontend).

---

## Endpoint

`POST /api/admin/products/list`

Existing request body (keep compatible):

```json
{
  "status": [0, 1],
  "product_type": 0,
  "categoryId": "",
  "manufacturerId": "",
  "search": "",
  "from": "",
  "to": "",
  "page": 1,
  "limit": 10,
  "sortBy": "createdAt",
  "order": "desc"
}
```

### Request notes

| Field | Behavior |
|--------|----------|
| `page`, `limit` | Paginate **manufacturers** (not URNs, not EOIs) |
| `manufacturerId` | If set, return only that manufacturer (single group or empty) |
| `search` | Case-insensitive partial match on **manufacturerName**, **urnNo**, **eoiNo**, **productName** |
| `from` / `to` | Filter by product/URN **created** date; include manufacturer if any matching URN/EOI exists |
| `status` | Existing numeric URN/product status contract for un-certified (`[0,1]` etc.) |
| `product_type` | `0` for un-certified tab |
| `sortBy` / `order` | Default sort: manufacturer name asc, or latest activity desc (document choice) |

---

## Required response shape

```json
{
  "success": true,
  "message": "Products listed successfully",
  "data": [
    {
      "manufacturer_id": "699562589f4eabba1869abbe",
      "manufacturer_name": "Prabha Vendor",
      "total_urns": 2,
      "total_eois": 8,
      "urns": [
        {
          "urn_number": "URN-20260514124314",
          "urnNo": "URN-20260514124314",
          "total_eoi": 5,
          "urnStatus": "Pending",
          "status": "Pending",
          "created_at": "2026-05-14T11:29:18.233Z",
          "createdDate": "2026-05-14T11:29:18.233Z",
          "eois": [
            {
              "_id": "mongoProductId",
              "eoiNo": "GPPMI003004",
              "productName": "Test Product 4",
              "productDetails": "...",
              "categoryName": "Architectural Products",
              "manufacturerName": "Prabha Vendor",
              "productStatus": 0,
              "statusLabel": "Pending",
              "createdDate": "2026-05-14T11:29:18.233Z"
            }
          ]
        }
      ]
    }
  ],
  "total": 12,
  "page": 1,
  "limit": 10
}
```

### Field rules

**Manufacturer level**

| Field | Required | Notes |
|--------|----------|--------|
| `manufacturer_id` | Yes | MongoDB ObjectId string |
| `manufacturer_name` | Yes | From manufacturers collection |
| `total_urns` | Yes | Count of URNs in this group after filters |
| `total_eois` | Yes | Sum of EOIs across all URNs in group |
| `urns` | Yes | Array (may be empty) |

**URN level**

| Field | Required | Notes |
|--------|----------|--------|
| `urn_number` or `urnNo` | Yes | Same value in both keys preferred for compatibility |
| `total_eoi` | Yes | EOIs in this URN after filters |
| `urnStatus` or `status` | Yes | `Active` \| `Pending` \| `Inactive` |
| `created_at` or `createdDate` | Yes | URN registration / earliest product date (document rule) |
| `eois` | Yes | Full EOI array for this URN on list response |

**EOI level** (unchanged from current URN-grouped contract)

| Field | Notes |
|--------|--------|
| `_id` | Product MongoDB id |
| `eoiNo` | EOI number |
| `productName`, `productDetails` | |
| `categoryName` | |
| `manufacturerName` | |
| `productStatus` | Numeric |
| `statusLabel` | `Pending` \| `Approved` \| `Rejected` |
| `createdDate` | ISO string |

---

## Grouping logic (backend)

1. Query products matching `product_type`, `status`, `categoryId`, `manufacturerId`, date range, and `search`.
2. **Group by `manufacturer_id`** (join manufacturer name once — no N+1).
3. Within each manufacturer, **group by `urnNo` / `urn_number`**.
4. Attach **EOI[]** under each URN.
5. Compute `total_urns`, `total_eois` per manufacturer.
6. Apply **pagination on manufacturer groups** after grouping.
7. Return `total` = total manufacturer groups matching filters.

### Performance

- Use **aggregation pipeline** (`$group` by manufacturer, then URN) — avoid per-row lookups in a loop.
- `$lookup` manufacturer name once per manufacturer id (or denormalize on product if already present).
- Index suggestions: `manufacturerId`, `urnNo`, `productType`, `productStatus`, `createdDate`.

---

## Search semantics

If `search` matches any EOI/URN under a manufacturer, include that **manufacturer** in results.

**Option A (recommended, matches current URN UI):** Return full `urns[]` for that manufacturer, but only URNs/EOIs that match filters.

**Option B:** Return only matching URNs/EOIs under the manufacturer.

Document which option you implement; frontend works with either if counts match nested arrays.

---

## Pagination

- `total` = number of **manufacturers** (not URNs).
- `page` / `limit` apply to manufacturer groups.
- Empty result: `"data": []`, never `null`.

---

## Backward compatibility

Frontend (`admin/lib/adminProductsList.ts`) supports:

1. **New:** `data[]` items with `manufacturer_id` + `urns[]`.
2. **Legacy:** `data[]` items with only `urnNo` + `eois[]` — client regroups by `manufacturerName` from first EOI until API is deployed.

After backend deploy, remove legacy path only when all environments return manufacturer grouping.

---

## Export endpoint

`POST /api/admin/products/export` should use the **same filters** and either:

- Flatten to rows (manufacturer, URN, EOI columns), or  
- Document that export remains flat Excel with extra “Manufacturer” column.

Align with product owner; listing API change is the priority.

---

## Status mapping (confirm)

**EOI `productStatus` → `statusLabel`**

| Numeric | Label |
|--------|--------|
| 0 | Pending |
| 1 | Submitted / Approved (confirm) |
| 2 | Certified / Approved (confirm per product_type) |
| 3 | Rejected |

**URN `urnStatus` → string**

| Numeric (if stored) | String |
|---------------------|--------|
| (define) | Active / Pending / Inactive |

---

## Validation

- `success: false` → clear `message`.
- Always return `total`, `page`, `limit`.
- Invalid `manufacturerId` → empty `data`, `total: 0`.

---

## Frontend mapping reference

| API | UI |
|-----|-----|
| `manufacturer_name` | Manufacturer accordion title |
| `total_urns` | Badge column |
| `total_eois` | Badge column |
| `urnNo` | URN accordion row |
| `total_eoi` | URN EOI count |
| `urnStatus` | Status pill |
| `createdDate` | URN created date |
| `eois[]` | Nested table + client-side EOI search/pagination (10 per page) |

---

## Example hierarchy (logical)

```
Prabha Vendor (2 URNs, 8 EOIs)
  → URN-20260514124314 (5 EOIs)
      → GPPMI003004
      → GPPMI003005
      → ...
  → URN-20260515191706 (1 EOI)
      → GPPMI003008

Another Manufacturer (1 URN, 1 EOI)
  → URN-20260515100030
      → GPPMI003010
```

---

## Checklist for backend PR

- [ ] Aggregation groups by `manufacturer_id` then `urnNo`
- [ ] No N+1 manufacturer name queries
- [ ] Pagination on manufacturers
- [ ] Search/filter on manufacturer, URN, EOI fields
- [ ] Response includes `total_urns`, `total_eois` per manufacturer
- [ ] EOI objects include `_id`, `eoiNo`, `productName`, `categoryName`, `statusLabel`, `createdDate`
- [ ] Integration test with `product_type: 0` and `status: [0,1]`
- [ ] Swagger/OpenAPI updated for `POST /api/admin/products/list`
