# Prompt: Fetch Data for Un-certified URN/EOI Layout Using Existing API

Use this prompt for backend and frontend alignment to fetch live data for the new Un-certified Products design.

## Context

Frontend now uses a static URN-first layout:
- Parent row: URN summary (`urn`, total EOI count, status, created date)
- Expand row: nested EOI list under that URN
- Search/filter/pagination on URN level
- Search/pagination inside expanded EOI list (10 EOIs per page)

Current API response (existing):

```json
{
  "success": true,
  "message": "Products listed successfully",
  "data": [
    {
      "_id": "69a69e2f9fdacc222027586e",
      "productId": 1,
      "categoryId": "6996ddcf14999ba875c7d691",
      "manufacturerId": "699562589f4eabba1869abbe",
      "eoiNo": "GPMN312001",
      "urnNo": "URN-20260303140911",
      "productName": "solar new",
      "productType": 0,
      "productStatus": 2,
      "createdDate": "2026-03-03T08:39:11.141Z",
      "validtillDate": "2026-03-03T00:00:00.000Z",
      "manufacturerName": "Prabhas Miraki",
      "categoryName": "Copper Tubes"
    }
  ],
  "total": 1,
  "page": 1,
  "limit": 10
}
```

Endpoint used:
- `POST /api/admin/products/list`

## Required Request Contract (for Un-certified tab)

Please support these request-body filters in `POST /api/admin/products/list`:

```json
{
  "status": [0, 1],
  "product_type": 0,
  "categoryId": "",
  "manufacturerId": "",
  "from": "",
  "to": "",
  "search": "",
  "page": 1,
  "limit": 10,
  "sortBy": "createdDate",
  "order": "desc"
}
```

Notes:
- Current frontend implementation for un-certified uses `status: [0, 1]` as per latest API usage.
- `search` should match (case-insensitive partial): `urnNo`, `eoiNo`, `manufacturerName`, `productName`.
- Date filter uses created date range (`from`/`to`).

## Required Response Shape for UI Mapping

Backend returns grouped URN records directly (expected and implemented):

```json
{
  "success": true,
  "data": [
    {
      "urnNo": "URN-20260303140911",
      "createdDate": "2026-03-03T08:39:11.141Z",
      "urnStatus": "Active",
      "totalEoi": 3,
      "eois": [
        {
          "_id": "productMongoId",
          "productId": 1,
          "eoiNo": "GPMN312001",
          "productName": "solar new",
          "categoryName": "Copper Tubes",
          "manufacturerName": "Prabhas Miraki",
          "productStatus": 2,
          "createdDate": "2026-03-03T08:39:11.141Z"
        }
      ]
    }
  ],
  "total": 25,
  "page": 1,
  "limit": 10
}
```

No flat-response fallback is required for this page anymore.

## Product Status Mapping Needed

Please confirm numeric-to-label mapping for `productStatus`:
- `0 -> ?`
- `1 -> ?`
- `2 -> Un-certified?`
- `3 -> ?`

Frontend needs deterministic labels for badges:
- `Pending`, `Approved`, `Rejected` (EOI-level display)
- plus URN-level derived status (`Active`/`Pending`/`Inactive`) if available

## Frontend Integration Tasks

1. Replace static mock data with API call to `POST /api/admin/products/list`.
2. Keep request body aligned with selected filters and pagination.
3. Map API response to UI model:
   - URN row:
     - `urn = urnNo`
     - `createdDate = createdDate`
     - `totalEoi = count of grouped rows`
   - EOI row:
     - `eoiNumber = eoiNo`
     - `clientName = manufacturerName` (until a dedicated client field exists)
     - `product = productName`
     - `category = categoryName`
     - `date = createdDate (formatted)`
     - `status = mapped from productStatus`
4. Keep nested EOI search and inner pagination client-side per expanded URN (`EOI_PER_PAGE = 10`).
5. Keep outer URN pagination server-driven using `total/page/limit`.

## Validation and Error Handling

- If `success=false`, return clear message in `message`.
- Always return `total`, `page`, `limit` with list response.
- If no data, return empty `data: []` (not null).

