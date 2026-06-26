# Backend prompt: `GET /renew/process-product-performance/{urnNo}` — full form payload (parity with initial flow)

Copy into your API task. The **vendor/admin renew UI** must load Product Performance the same way as uncertified **`GET /products/details/{urnNo}`** (initial flow), not only payment rows or bare product metadata.

## Problem

Current renew GET returns a minimal shape, e.g.:

```json
{
  "rows": [
    {
      "_id": "...",
      "processRenewProductPerformanceId": 1,
      "urnNo": "URN-20260528142848",
      "eoiNo": "GPPMI003030",
      "productName": "Test Product 2",
      "productPerformanceStatus": 0,
      "renewalType": 0,
      "testReportFiles": 0
    }
  ]
}
```

Missing for the form:

- **`testReports`** per product (productName + testReportFileName rows the table edits)
- **Uploaded documents** (`product_performance_documents` / `all_renew_product_documents`)
- **All products on the URN** (not only rows that already have a performance record)
- Same **replace semantics** as uncertified POST/GET (see `vendor/docs/product-performance-api-backend-prompt.md`)

Payment-only or header-only data must **not** be the only payload.

## Endpoint

`GET /renew/process-product-performance/:urnNo`

**Auth:** Vendor JWT (own URN) or Admin JWT.

**Query (optional):** `renewalCycleId` — when renew data is scoped per active cycle.

## Required response shape (recommended)

Align with uncertified URN details so one GET hydrates the full tab:

```json
{
  "success": true,
  "data": {
    "urnNo": "URN-20260528142848",
    "renewalCycleId": "…",
    "productPerformanceStatus": 0,
    "renewalType": 0,

    "testReports": [
      {
        "productName": "Test Product 2",
        "testReportFileName": "1779257906770_report",
        "eoiNo": "GPPMI003030"
      }
    ],

    "product_performance": {
      "testReports": [
        { "productName": "Test Product 2", "testReportFileName": "1779257906770_report" }
      ],
      "testReportFiles": 1
    },

    "product_performance_test_reports": [],

    "product_performance_documents": [
      {
        "productDocumentId": 201,
        "documentForm": "product_performance",
        "documentFormSubsection": "product_performance",
        "documentOriginalName": "report.pdf",
        "documentLink": "uploads/urns/…"
      }
    ],

    "all_renew_product_documents": [],

    "products": [
      {
        "eoiNo": "GPPMI003030",
        "productName": "Test Product 2",
        "productStatus": 2
      }
    ],

    "rows": [
      {
        "processRenewProductPerformanceId": 2,
        "urnNo": "URN-20260528142848",
        "eoiNo": "GPPMI003030",
        "productName": "Test Product 2",
        "productPerformanceStatus": 0,
        "renewalType": 0,
        "testReportFiles": 1,
        "testReports": [
          { "productName": "Test Product 2", "testReportFileName": "1779257906770_report" }
        ],
        "documents": []
      }
    ]
  }
}
```

### Rules

| Area | Requirement |
|------|-------------|
| **testReports** | Authoritative list for the metadata table (camelCase). Include **every** saved row; replace semantics on POST. |
| **rows[]** | May remain for DB audit; each row should include nested **testReports** and **documents** when present. |
| **Documents** | Return performance uploads at root (`product_performance_documents` or `all_renew_product_documents` filtered by `documentForm`). |
| **products** | All EOIs on the URN so UI can show empty rows for products without performance data yet. |
| **Payments** | Do not return payment rows **instead of** performance data. Payments stay on quick-view / payment tab. |
| **304** | If using ETag, body must still be complete when client sends `Cache-Control: no-cache` or on hard refresh. |

## Parity reference (initial / uncertified flow)

| Initial flow | Renew flow (target) |
|--------------|---------------------|
| `GET /products/details/{urnNo}` | `GET /renew/process-product-performance/{urnNo}` |
| `product_performance.testReports` | Same |
| `product_performance_documents` | Same (+ `all_renew_product_documents` for renew) |
| `product_details_list` / EOIs | `products` or `rows` with `eoiNo` + `productName` |

## POST must persist what GET returns

`POST /renew/process-product-performance` (multipart) should save:

- `urnNo`, optional `renewalCycleId`, `eoiNo`, `renewalType`
- `testReports` / `test_reports` JSON (full replace)
- `files`, `existingDocumentIds`

After POST, GET must return the same `testReports` and document list (no orphan rows).

## Frontend (already handles)

- `vendor/lib/renew/renewProductPerformancePayload.ts` — reads `rows[]`, `testReports`, `product_performance`, documents
- Merges quick-view `products` so all EOIs appear in the table

## Backend checklist

- [ ] GET returns `testReports` (or nested per `rows[].testReports`) with file name labels, not only `testReportFiles: 0`.
- [ ] GET returns performance **documents** with `productDocumentId`, names, links.
- [ ] GET returns **all products** on the URN (`products` or complete `rows`).
- [ ] No payment-only payload for this endpoint.
- [ ] POST + GET round-trip: save 2 rows → GET shows 2 rows.
- [ ] Swagger documents full response schema.
