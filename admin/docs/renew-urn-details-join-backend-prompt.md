# Backend prompt: Renew URN details — mirror `GET /products/details` (join all tables)

**Vendor + admin:** implement the **same joined payload** on both endpoints. Frontend (both apps) loads details on URN click and binds every renew tab from `data[0]`.

**Goal:** When user clicks a URN from the renew listing, **`GET /renew/details/:urnNo`** (vendor) and **`GET /renew/admin/details/:urnNo`** (admin) must return the **same joined shape** as uncertified **`GET /products/details/:urnNo`** — but reading from **`process_renew_*`** collections scoped by **`urnNo` + `renewalCycleId`**.

There is no special frontend logic required beyond binding `data[0].product_performance.testReports`, `data[0].process_manufacturing`, etc. The renew UI already follows the uncertified pattern.

---

## Uncertified (reference — works today)

```
Listing click → /dashboard/products/un-certified/urn/{urn}
              → GET /api/admin/products/details/{urn}   (one call)
              → Backend joins all tables
              → UrnProcessDetail binds every tab from data[]
```

Backend joins (initial cert tables):

| UI tab | Details row keys |
|--------|------------------|
| Product Performance | `data[i].product_performance.testReports[]`, `product_performance_documents` |
| Manufacturing | `data[0].process_manufacturing`, `process_manufacturing_documents` |
| Waste | `data[0].process_waste_management`, `process_waste_management_documents` |
| Innovation | `data[0].process_innovation`, `process_innovation_documents` |
| Stewardship | `data[0].process_product_stewardship`, … |
| Comments | `data[0].process_comments` |
| Documents | `data[0].all_urn_product_documents` |

---

## Renewal (must work the same way)

```
Listing click → /dashboard/products/renew/urn/{urn}/…
              → GET /renew/admin/details/{urnNo}   (vendor: GET /renew/details/{urnNo})
              → Backend joins process_renew_* tables for active renewalCycleId
              → Renew tabs bind from data[] — identical keys as cert
```

### Endpoints

| Role | Endpoint |
|------|----------|
| Vendor | `GET /renew/details/:urnNo?renewalCycleId=` |
| Admin | `GET /renew/admin/details/:urnNo?renewalCycleId=` |

### Response shape (same envelope as cert + renewContext)

```json
{
  "success": true,
  "data": [
    {
      "product_details": { "eoiNo": "GPPMI003026", "productName": "..." },
      "category": { "categoryName": "..." },
      "manufacturer": { "manufacturerName": "..." },
      "plants": [],
      "product_performance": {
        "renewalType": 1,
        "productPerformanceStatus": 0,
        "testReports": [
          {
            "productName": "skjsdkjssd",
            "testReportFileName": "",
            "eoiNo": "GPPMI003026"
          }
        ]
      },
      "product_performance_documents": [],
      "process_manufacturing": { "beyondTheFenceInitiatives": "..." },
      "process_manufacturing_documents": [],
      "process_waste_management": { "wmImplementationDetails": "..." },
      "process_waste_management_documents": [],
      "process_innovation": { "innovationImplementationDetails": "..." },
      "process_innovation_documents": [],
      "all_renew_product_documents": []
    }
  ],
  "product_details_list": [],
  "renewContext": {
    "urnNo": "URN-20260528142848",
    "urnStatus": 14,
    "productRenewStatus": 1,
    "vendorId": "...",
    "manufacturerId": "...",
    "renewalCycleId": "6a1edd713ec5008b997aca94",
    "activeRenewalCycle": { "id": "6a1edd713ec5008b997aca94", "cycleNo": 1 }
  },
  "siteVisits": []
}
```

---

## Implementation: copy cert details service, swap table names

1. Find the handler/service for **`GET /products/details/:urnNo`** (the one that joins EOI + process tables).
2. Clone for renew:
   - Filter **`process_renew_product_performance`** by `urnNo` + `renewalCycleId`
   - Load embedded / child **`testReports[]`** from Mongo (see saved doc below)
   - Map onto **`data[0].product_performance.testReports`**
   - Repeat for `process_renew_manufacturing`, `process_renew_waste_management`, `process_renew_innovation`, documents, comments
3. **Do not** read initial cert `product_performance` / `process_manufacturing` tables for renew pages.
4. **Do not** return product/EOI stubs only (`rows[]` with `testReportFiles: 0` and no nested `testReports`).

### Mongo document (saved — must appear in GET)

Collection: `process_renew_product_performance` (name may vary)

```json
{
  "urnNo": "URN-20260528142848",
  "renewalCycleId": "6a1edd713ec5008b997aca94",
  "processRenewProductPerformanceId": 3,
  "productName": "skjsdkjssd",
  "testReportFiles": 1,
  "testReports": [
    {
      "productName": "skjsdkjssd",
      "testReportFileName": "",
      "eoiNo": "GPPMI003026"
    }
  ]
}
```

This **`testReports[]`** array must be copied into **`GET /renew/details` → `data[0].product_performance.testReports`**.

---

## Acceptance checklist

- [ ] Click renew URN from listing → one details GET returns all tab data (no empty grids when DB has rows).
- [ ] `data[0].product_performance.testReports` matches Mongo `testReports[]` for active cycle.
- [ ] `renewContext.renewalCycleId` always present.
- [ ] POST save → refetch details → same rows visible (parity with uncertified).
- [ ] Section GETs (`/renew/process-product-performance/:urnNo`) return same `testReports` as details (optional fallback only).

---

## Frontend status (vendor + admin)

| App | Details on URN open | Enrichment if join missing |
|-----|---------------------|----------------------------|
| Vendor | `GET /renew/details/{urnNo}` via `RenewalContext` | `enrichVendorRenewUrnDetails` merges section GETs |
| Admin | `GET /renew/admin/details/{urnNo}` via `RenewalContext` | `enrichAdminRenewUrnDetails` merges section GETs |

- Both apps: tabs bind from **`data[0].process_*`** / **`product_performance.testReports`** (same keys as cert).
- Until backend join is complete, enrichment runs in **`getVendorRenewUrnDetails`** / **`getAdminRenewUrnDetails`** — **backend should still implement the single joined details response** on both routes to match uncertified exactly.

Related: `admin/docs/renew-frontend-pattern-prompt.md`, `admin/docs/renew-product-performance-get-empty-ui-backend-prompt.md`
