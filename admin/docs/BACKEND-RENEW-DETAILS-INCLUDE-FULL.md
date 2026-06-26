# Backend implementation spec: Renew details `include=full` (single API workspace load)

**Copy this entire document into your backend/API ticket or repo. It is self-contained — no other files required.**

---

## Problem

Opening a renew URN in admin or vendor today triggers **many HTTP round-trips**:

1. `GET /renew/admin/details` or `GET /renew/details`
2. `GET /renew/admin/quick-view` or vendor quick-view
3. Up to **four** section GETs: `process-manufacturing`, `process-waste-management`, `process-innovation`, `process-product-performance`
4. Admin only: tab reviews GET, process comments GET
5. Quick View: activity log GET

Total wait time ≈ sum of all latencies. The UI also updates twice (details load, then client-side “enrichment”).

**Goal:** Extend the **existing** details endpoints with query param `include=full` so **one read** returns everything needed to open the renew process workspace. **Do not add a new route** (no `/workspace`).

**Test URN:** `URN-20260605113319`  
**Test cycle:** `6a26719a22375978fb33e020`

---

## 1. Endpoints

| Role | Method | Path | Auth |
|------|--------|------|------|
| Admin | `GET` | `/renew/admin/details/:urnNo` | Admin JWT |
| Vendor | `GET` | `/renew/details/:urnNo` | Vendor JWT + URN ownership |

### Query parameters

| Param | Required | Values | Notes |
|-------|----------|--------|-------|
| `urnNo` | Yes | path | e.g. `URN-20260605113319` |
| `renewalCycleId` | Recommended | ObjectId / string | Active cycle; resolve from `renewContext` if omitted |
| `include` | No | omit / `summary` / `full` | `full` = complete workspace payload (see §3) |

### Example requests

```http
GET /renew/admin/details/URN-20260605113319?renewalCycleId=6a26719a22375978fb33e020&include=full
Authorization: Bearer <admin_access_token>
```

```http
GET /renew/details/URN-20260605113319?renewalCycleId=6a26719a22375978fb33e020&include=full
Authorization: Bearer <vendor_access_token>
```

### HTTP errors

| Case | HTTP | Body |
|------|------|------|
| URN not found | 404 | `{ "success": false, "message": "..." }` |
| No active renewal cycle | 404 or 400 | clear message |
| Missing / invalid JWT | 401 | not connection reset |
| Vendor does not own URN | 403 or 404 | |
| Server error | 500 | message; avoid hanging > 15s |

---

## 2. `include` modes

### `include` omitted or `include=summary` (backward compatible)

Return today’s lighter payload:

- `data[]`, `product_details_list`, `renewContext`, `urnContext`
- Basic product rows

No obligation to join every process section. Existing clients must keep working.

### `include=full` (new)

Same JSON envelope as summary, but **one response** must include **all** blocks in §3. After this, the frontend must **not** need:

- `GET /renew/admin/quick-view/:urnNo` (or vendor quick-view) on initial open
- `GET /renew/process-manufacturing/:urnNo`
- `GET /renew/process-waste-management/:urnNo`
- `GET /renew/process-innovation/:urnNo`
- `GET /renew/process-product-performance/:urnNo`
- Admin: separate tab-review GET and process-comments GET on initial open

**Still separate (not in `include=full`):** activity log, document version history, file bytes/stream.

---

## 3. Required payload when `include=full`

### 3.1 Scope key (mandatory)

Every renew read/write uses:

```
urnNo           = e.g. "URN-20260605113319"
renewalCycleId  = e.g. "6a26719a22375978fb33e020"
```

Filter these resources by `urnNo` + `renewalCycleId`:

| Resource |
|----------|
| `process_renew_product_performance` |
| `process_renew_manufacturing` |
| `process_renew_waste_management` |
| `process_renew_innovation` |
| Renew document rows / `all_renew_product_documents` |
| `payments` where `paymentType` = renew |
| `urn_tab_review` rows |
| Admin process comments |

**New test cycle:** When cycle 2 starts, `GET ...?renewalCycleId=<cycle2>&include=full` must return **empty** `process_renew_*` sections and **no** cycle-1 documents in primary arrays. Cycle-1 data remains queryable only with `renewalCycleId=<cycle1>`.

**Do not** return initial certification `product_performance` / `process_manufacturing` from cert tables when renew cycle data exists. **Do not** return renew saves on `GET /products/details/:urnNo`.

---

### 3.2 Context and summary cards

Top-level and/or `renewContext` / `urnContext`:

```json
{
  "urnContext": {
    "urnNo": "URN-20260605113319",
    "urnStatus": 15,
    "productRenewStatus": 1,
    "vendorId": "<mongoId>",
    "manufacturerId": "<mongoId>"
  },
  "renewContext": {
    "urnNo": "URN-20260605113319",
    "urnStatus": 15,
    "productRenewStatus": 1,
    "vendorId": "<mongoId>",
    "manufacturerId": "<mongoId>",
    "renewalCycleId": "6a26719a22375978fb33e020",
    "activeRenewalCycle": {
      "id": "6a26719a22375978fb33e020",
      "cycleNo": 1,
      "status": "in_progress"
    }
  },
  "category": { "categoryName": "Cables and Wires" },
  "manufacturer": { "manufacturerName": "prabha vendor", "_id": "..." },
  "vendor": {
    "company": "prabha vendor",
    "contact": "prabha vendor",
    "email": "prabhasmiraki03@gmail.com",
    "phone": "+919608665443"
  }
}
```

#### Renewal `urn_status` codes (use for active cycle, not cert status 11 while renew is in progress)

| Code | Label |
|------|-------|
| 12 | Renewal payment pending |
| 13 | Renewal payment submitted |
| 14 | Renewal payment approved |
| 15 | Check process forms (admin section review) |
| 16 | Vendor response pending |
| 17 | Final verification pending (submit for final review) |
| 11 | Verification completed |

Rules:

- Return **`urnStatus` for the requested `renewalCycleId`**, not the parent product’s certified status **11** while a renew cycle is in progress.
- New renewal cycle → `urnStatus: 12` until payment workflow advances.
- After admin approves renewal payment for that cycle → `urnStatus: 14`.

---

### 3.3 Products and plants — certified only (exclude rejected)

**Rule:** Renewal lists must **only** include products where `productStatus === 2` (Certified).

| `productStatus` | Meaning | Include in renew? |
|-----------------|---------|-------------------|
| 0 | Pending | No |
| 1 | Submitted | No |
| 2 | Certified | **Yes** (only eligible status) |
| 3 | Rejected | **Never** |
| 4 | Discontinued / Expired | No (default) |

Apply at **database query** on these fields in `include=full` response:

- `product_details_list` / `productDetailsList` / `products`
- Each row in `data[]` used for renew tabs
- Plant lists should align with certified EOIs only

```typescript
// Pseudocode
const RENEW_ELIGIBLE_PRODUCT_STATUS = 2;
const REJECTED_PRODUCT_STATUS = 3;

function isRenewEligibleProduct(row: { productStatus?: number }) {
  const status = Number(row.productStatus);
  if (status === REJECTED_PRODUCT_STATUS) return false;
  return status === RENEW_ELIGIBLE_PRODUCT_STATUS;
}

// Mongo: { productStatus: 2 }
// SQL: WHERE product_status = 2
```

Per product row include: `eoiNo`, `productName`, `productStatus`, unit count (`hpUnits`, `plantCount`, or count matching plants for that EOI).

Plants: `plants` / `manufacturingUnits` / `manufacturingUnitsSummary` — plant rows for Quick View and manufacturing tabs.

---

### 3.4 Payment (cycle-scoped)

Payments collection fields for renew rows:

| Field | Notes |
|-------|-------|
| `urnNo` | Required |
| `paymentType` | `"renew"` |
| `renewalCycleId` | **Required** on renew rows |
| `paymentStatus` | 0–3 |
| `quoteAmount`, `quoteGstAmount`, `quoteTdsAmount`, `quoteTotal` | numbers |
| `paymentMode`, `paymentReferenceNo` | vendor submit |

**Unique constraint (recommended):** one renew payment per `(urnNo, renewalCycleId, paymentType)`.

Response when `include=full`:

```json
{
  "payment": {
    "paymentType": "renew",
    "renewalCycleId": "6a26719a22375978fb33e020",
    "quoteAmount": 10000,
    "quoteGstAmount": 1800,
    "quoteTdsAmount": 0,
    "quoteTotal": 11800,
    "paymentStatus": 2,
    "paymentMode": "NEFT",
    "paymentReferenceNo": "REF123"
  },
  "payments": []
}
```

Rules:

- Return **only** payment rows for the requested `renewalCycleId` (0 or 1 renew row).
- No payment for cycle → **`payment: null`**, **`payments: []`** — **not** a prior-cycle row.
- When `PATCH /renew/admin/test-validity` starts cycle 2, do **not** return cycle-1 payment as active for cycle 2.

`paymentStatus` values: `0` = generated, `1` = pending verification, `2` = approved, `3` = rejected.

---

### 3.5 Process sections on `data[0]` (replaces section GETs)

Join from `process_renew_*` collections onto primary `data[0]` (mirror cert `GET /api/admin/products/details/:urnNo` field names).

| Block | Required on `data[0]` |
|-------|------------------------|
| Product performance | `product_performance`, `product_performance_test_reports`, `product_performance_documents` |
| Manufacturing | `process_manufacturing`, `process_mp_manufacturing_units` and/or `process_renew_mp_manufacturing_units`, `process_manufacturing_documents` |
| Waste | `process_waste_management`, `process_wm_manufacturing_units` / `process_renew_wm_manufacturing_units`, `process_waste_management_documents` |
| Innovation | `process_innovation`, `process_innovation_documents` |
| All documents | `all_renew_product_documents` (deduped, cycle-scoped) |

All four sections must be **present** when `include=full` (objects may be empty stubs; arrays may be `[]`).

#### Product performance — Mongo → API mapping

Frontend reads **`data[0].product_performance.testReports`** first.

```json
{
  "product_performance": {
    "renewalType": 1,
    "productPerformanceStatus": 0,
    "testReportFiles": 1,
    "testReports": [
      {
        "productName": "greenproduct",
        "testReportFileName": "report.pdf",
        "eoiNo": "GPPMI003028"
      }
    ]
  },
  "product_performance_test_reports": [
    {
      "productName": "greenproduct",
      "testReportFileName": "report.pdf",
      "eoiNo": "GPPMI003028"
    }
  ],
  "product_performance_documents": []
}
```

| Mongo field | API field |
|-------------|-----------|
| `testReports[].productName` | `productName` |
| `testReports[].testReportFileName` | `testReportFileName` |
| `testReports[].eoiNo` | `eoiNo` |
| `testReports.length` | `testReportFiles` (must not be `0` when array has items) |

#### Manufacturing / waste / innovation text fields

```json
{
  "process_manufacturing": {
    "beyondTheFenceInitiatives": "..."
  },
  "process_waste_management": {
    "wmImplementationDetails": "..."
  },
  "process_innovation": {
    "innovationImplementationDetails": "..."
  }
}
```

#### Document rows in `all_renew_product_documents`

Each document should include at least: `productDocumentId`, `documentForm`, `documentFormSubsection`, `documentName`, `documentOriginalName`, `documentLink`, `renewalCycleId`. Soft-deleted documents must **not** appear.

---

### 3.6 Admin-only: `tabReviews` and `processComments`

**Only on `GET /renew/admin/details` with `include=full`.**  
**Never** on vendor `GET /renew/details`.

#### `tabReviews`

Same contract as `GET /api/admin/products/urn-tab-review/{urnNo}?renewalCycleId=`.

**Required tabs for renewal** (omit cert-only tabs: `product-design`, `raw-materials`, `life-cycle-approach`, `product-stewardship`):

| tabKey | Label example |
|--------|----------------|
| `product-performance` | Product Performance |
| `manufacturing-process` | Manufacturing Process |
| `waste-management` | Waste Management |
| `innovation` | Innovation |

`canReview`: `true` when `urnStatus === 15` and URN is under active `renewalCycleId`; `false` for 14, 16, 17, 11.

`reviewStatus` on each row: `0` = pending, `1` = approved, `2` = rejected.

Store per `(urnNo, renewalCycleId, tabKey)`.

```json
{
  "tabReviews": {
    "urnNo": "URN-20260605113319",
    "urnStatus": 15,
    "categoryRawMaterialForms": "",
    "visibleRawMaterialSteps": [],
    "canReview": true,
    "requiredTabs": [
      { "tabKey": "product-performance", "stepId": null, "label": "Product Performance" },
      { "tabKey": "manufacturing-process", "stepId": null, "label": "Manufacturing Process" },
      { "tabKey": "waste-management", "stepId": null, "label": "Waste Management" },
      { "tabKey": "innovation", "stepId": null, "label": "Innovation" }
    ],
    "reviews": [
      {
        "tabKey": "product-performance",
        "stepId": null,
        "reviewStatus": 1,
        "rejectionRemarks": null,
        "reviewedBy": "admin@example.com",
        "reviewedAt": "2026-06-08T10:00:00.000Z"
      }
    ],
    "summary": {
      "totalRequired": 4,
      "pending": 0,
      "approved": 4,
      "rejected": 0,
      "allReviewed": true,
      "allApproved": true,
      "hasRejection": false
    }
  }
}
```

Quick View button rules (frontend uses `summary`):

| Condition | Action |
|-----------|--------|
| `!allReviewed` | Disable Resend and Submit final |
| `allReviewed && (hasRejection \|\| allApproved)` | Resend to vendor → `urnStatus` 16 |
| `allReviewed && allApproved` | Submit for final review → request 17, persist 11 |

#### `processComments`

Same field names as `GET /renew/admin/process-comments/:urnNo?renewalCycleId=`:

```json
{
  "processComments": {
    "productPerformance": "<html or packed string>",
    "manfacturingProcess": "<legacy typo — must use this key>",
    "wasteManagement": "...",
    "productInnovation": "..."
  }
}
```

| Admin tab | JSON field |
|-----------|------------|
| Product Performance | `productPerformance` |
| Manufacturing Process | `manfacturingProcess` (typo intentional) |
| Waste Management | `wasteManagement` |
| Innovation | `productInnovation` |

Upsert key: `(urnNo, renewalCycleId, section)`. Store in renew-scoped collection (e.g. `process_renew_comments`).

---

## 4. Full example response (admin, `include=full`)

```json
{
  "success": true,
  "data": [
    {
      "product_details": {
        "eoiNo": "GPPMI003028",
        "productName": "greenproduct",
        "productStatus": 2
      },
      "category": { "categoryName": "Cables and Wires" },
      "manufacturer": { "manufacturerName": "prabha vendor" },
      "plants": [
        {
          "eoiNo": "GPPMI003028",
          "plantName": "green plant",
          "plantLocation": "Secundrabad, Hyderabad, Hyderabad"
        }
      ],
      "product_performance": {
        "renewalType": 1,
        "productPerformanceStatus": 0,
        "testReportFiles": 1,
        "testReports": [
          { "productName": "greenproduct", "testReportFileName": "report.pdf", "eoiNo": "GPPMI003028" }
        ]
      },
      "product_performance_test_reports": [
        { "productName": "greenproduct", "testReportFileName": "report.pdf", "eoiNo": "GPPMI003028" }
      ],
      "product_performance_documents": [],
      "process_manufacturing": { "beyondTheFenceInitiatives": "..." },
      "process_mp_manufacturing_units": [],
      "process_manufacturing_documents": [],
      "process_waste_management": { "wmImplementationDetails": "..." },
      "process_wm_manufacturing_units": [],
      "process_waste_management_documents": [],
      "process_innovation": { "innovationImplementationDetails": "..." },
      "process_innovation_documents": [],
      "all_renew_product_documents": []
    }
  ],
  "product_details_list": [
    {
      "eoiNo": "GPPMI003028",
      "productName": "greenproduct",
      "productStatus": 2,
      "hpUnits": 1
    }
  ],
  "category": { "categoryName": "Cables and Wires" },
  "manufacturer": { "manufacturerName": "prabha vendor" },
  "vendor": {
    "company": "prabha vendor",
    "contact": "prabha vendor",
    "email": "prabhasmiraki03@gmail.com",
    "phone": "+919608665443"
  },
  "payment": {
    "paymentType": "renew",
    "renewalCycleId": "6a26719a22375978fb33e020",
    "quoteTotal": 12000,
    "paymentStatus": 2
  },
  "payments": [],
  "renewContext": {
    "urnNo": "URN-20260605113319",
    "urnStatus": 15,
    "productRenewStatus": 1,
    "vendorId": "...",
    "manufacturerId": "...",
    "renewalCycleId": "6a26719a22375978fb33e020",
    "activeRenewalCycle": { "id": "6a26719a22375978fb33e020", "cycleNo": 1 }
  },
  "urnContext": {
    "vendorId": "...",
    "manufacturerId": "..."
  },
  "tabReviews": {
    "urnNo": "URN-20260605113319",
    "urnStatus": 15,
    "canReview": true,
    "requiredTabs": [],
    "reviews": [],
    "summary": {
      "totalRequired": 4,
      "pending": 0,
      "approved": 4,
      "rejected": 0,
      "allReviewed": true,
      "allApproved": true,
      "hasRejection": false
    }
  },
  "processComments": {}
}
```

**Vendor `include=full`:** identical except **omit** `tabReviews` and `processComments`.

---

## 5. Admin vs vendor

| Item | Admin `/renew/admin/details` | Vendor `/renew/details` |
|------|------------------------------|-------------------------|
| Auth | Admin JWT | Vendor JWT + owns URN |
| `include=full` sections + payment + plants | Yes | Yes |
| `tabReviews`, `processComments` | Yes | **No** |
| Rejected products (`productStatus = 3`) | Exclude | Exclude |
| Write APIs | Unchanged | Unchanged |

---

## 6. Implementation steps

1. Parse `include` ∈ `{ undefined, 'summary', 'full' }` (treat omit as `summary`).

2. Shared service:

```typescript
getRenewUrnDetails(urnNo: string, renewalCycleId: string | null, options: {
  role: 'admin' | 'vendor';
  include: 'summary' | 'full';
})
```

3. For `include=full`, one aggregation (or parallel DB reads inside the handler) joining:
   - renew context / cycle-scoped `urnStatus`
   - certified products + plants (filter `productStatus = 2`)
   - cycle-scoped payments
   - `process_renew_product_performance`, `process_renew_manufacturing`, `process_renew_waste_management`, `process_renew_innovation`
   - document collections → section arrays + `all_renew_product_documents`
   - Admin only: `tabReviews` + `processComments`

4. Register routes:
   - `GET /renew/admin/details/:urnNo` → admin guard
   - `GET /renew/details/:urnNo` → vendor guard

5. Keep quick-view endpoints in sync for overlapping fields if they remain for lightweight refresh.

6. Target response time &lt; 2s on staging; must complete within ~15s timeout.

---

## 7. Must NOT

- Add a new route path — extend existing details only.
- Return prior-cycle `payment` when `renewalCycleId` is a new in-progress cycle.
- Return cert snapshot process data instead of `process_renew_*` for the active cycle.
- Include `productStatus = 3` (rejected) in any product list.
- Expose `tabReviews` / `processComments` on vendor details.
- Break clients using `include` omitted or `summary`.

---

## 8. Acceptance tests

### Admin

- [ ] `GET /renew/admin/details/:urn?renewalCycleId=&include=full` + admin JWT → **200**
- [ ] `data[0]` has all four process blocks + document arrays
- [ ] `payment` / `payments` only for requested cycle
- [ ] `tabReviews` and `processComments` at root
- [ ] No `productStatus: 3` in `product_details_list` or `products`
- [ ] `include` omitted → **200**, lighter payload, no regression
- [ ] Cycle 2 after test renewal → empty process sections, `payment: null`, no cycle-1 docs

### Vendor

- [ ] `GET /renew/details/:urn?renewalCycleId=&include=full` → **200**, same process/payment/plants
- [ ] No `tabReviews` or `processComments`
- [ ] Wrong vendor JWT → **403** / **404**

### Performance

- [ ] One `include=full` call replaces details + quick-view + up to 4 section GETs on open
- [ ] Wall-clock to interactive lower than multi-call flow on staging

### Rejected products

- [ ] URN with 1 certified + 1 rejected EOI → details shows **1** product only
- [ ] Rejected EOI never in `product_details_list`

### Payments

- [ ] Complete cycle 1; start cycle 2 → `include=full` with cycle 2 → `payments: []`, `payment: null`
- [ ] Cycle 1 payment still returned when `renewalCycleId=<cycle1>`

---

## 9. Write APIs (unchanged — reference only)

These stay separate; only **read** is unified:

| Action | Method | Path |
|--------|--------|------|
| Create renewal fee | POST | `/payments` (body: `paymentType: renew`, `renewalCycleId`) |
| Approve/reject payment | PATCH | `/payments/{urnNo}` |
| Save process section | POST | `/renew/process-manufacturing`, `/renew/process-waste-management`, etc. |
| Tab approve/reject | PATCH | `/api/admin/products/urn-tab-review` |
| Admin comment | POST | `/renew/admin/process-comments` |
| Resend / final submit | PATCH | `/renew/urn-status` |

After any write, frontend may call `GET ...?include=full` again or a lighter partial refresh.

---

## 10. Frontend note (out of scope for backend)

After this API ships, the GreenPro portals frontend will call `include=full` once on URN open and stop initial quick-view + section GET + enrichment. No backend action required for that until the API above is deployed.
