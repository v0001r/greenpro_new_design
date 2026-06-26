# Backend prompt: Renew Product Performance — DB has rows but GET returns empty (fix read path)

**Applies to both portals:** vendor (`GET /renew/details`, `GET /renew/process-product-performance`) and admin (`GET /renew/admin/details`, same section paths with admin auth).

**Symptom:** Vendor **and** admin renew Product Performance tabs show **one blank row** after refresh, but MongoDB / SQL has saved rows in `process_renew_*` tables.

**Frontend status:** Tested and **completed** — parser hydrates correctly when GET returns the shapes below. If UI is empty, **GET is not returning saved test-report metadata**.

Related docs:
- `admin/docs/renew-product-performance-storage-backend-prompt.md` (POST replace rules)
- `admin/docs/renew-product-performance-get-backend-prompt.md` (full GET shape)

---

## How to confirm (5 minutes)

### 1) Check DB (renew scope)

Find rows for:
- `urnNo = URN-20260528142848`
- `renewalCycleId = <active cycle id>` (e.g. `6a1edd713ec5008b997aca94`)

Collections/tables (names may vary):
- `process_renew_product_performance`
- `process_renew_product_performance_test_reports` (or embedded `testReports[]`)

Note the saved `productName`, `testReportFileName`, `eoiNo`.

### 2) Call GET with same scope (test **both** tokens)

**Vendor**

```http
GET /renew/process-product-performance/URN-20260528142848?renewalCycleId=6a1edd713ec5008b997aca94
GET /renew/details/URN-20260528142848?renewalCycleId=6a1edd713ec5008b997aca94
```

**Admin**

```http
GET /renew/process-product-performance/URN-20260528142848?renewalCycleId=6a1edd713ec5008b997aca94
GET /renew/admin/details/URN-20260528142848?renewalCycleId=6a1edd713ec5008b997aca94
```

### 3) Compare

| DB has rows | GET returns `testReports` | Result |
|-------------|---------------------------|--------|
| Yes | Yes (same count/names) | UI works |
| Yes | **No** / empty / stubs only | **Backend read bug** (this prompt) |
| No | No | Nothing saved for this cycle |

---

## Broken GET (what API returns today — UI stays empty)

This response is **not enough**. Frontend correctly ignores product stubs without saved test reports:

```json
{
  "success": true,
  "data": {
    "rows": [
      {
        "processRenewProductPerformanceId": 1,
        "urnNo": "URN-20260528142848",
        "eoiNo": "GPPMI003030",
        "productName": "Naveen QA",
        "productPerformanceStatus": 0,
        "testReportFiles": 0
      },
      {
        "processRenewProductPerformanceId": 2,
        "eoiNo": "GPPMI003026",
        "productName": "Test Product 2",
        "testReportFiles": 0
      }
    ]
  }
}
```

Problems:
- No `testReports` at root
- No `product_performance.testReports`
- No `product_performance_test_reports`
- `rows[]` has **product names only** (from products/EOI join), not saved test-report rows
- `testReportFiles: 0` while DB may have child rows

---

## Required GET (minimum fix)

At least **one** of these must contain **every saved test-report row**:

### Option A — Section GET `/renew/process-product-performance/:urnNo`

```json
{
  "success": true,
  "data": {
    "urnNo": "URN-20260528142848",
    "renewalCycleId": "6a1edd713ec5008b997aca94",
    "testReports": [
      {
        "productName": "kkjjdsdjksd",
        "testReportFileName": "",
        "eoiNo": "GPPMI003026"
      }
    ],
    "product_performance": {
      "testReports": [
        { "productName": "kkjjdsdjksd", "testReportFileName": "", "eoiNo": "GPPMI003026" }
      ]
    },
    "product_performance_test_reports": [
      { "productName": "kkjjdsdjksd", "testReportFileName": "", "eoiNo": "GPPMI003026" }
    ]
  }
}
```

### Option B — Renew details GET `/renew/details/:urnNo`

```json
{
  "success": true,
  "data": [
    {
      "product_details": { "eoiNo": "GPPMI003026", "productName": "..." },
      "product_performance": {
        "testReports": [
          { "productName": "kkjjdsdjksd", "testReportFileName": "", "eoiNo": "GPPMI003026" }
        ]
      },
      "product_performance_test_reports": []
    }
  ],
  "renewContext": {
    "urnNo": "URN-20260528142848",
    "renewalCycleId": "6a1edd713ec5008b997aca94"
  }
}
```

### Option C — Nested on `rows[]` (if you keep audit rows)

Each `rows[]` item that represents saved performance **must** include:

```json
{
  "processRenewProductPerformanceId": 2,
  "eoiNo": "GPPMI003026",
  "productName": "Test Product 2",
  "testReports": [
    { "productName": "kkjjdsdjksd", "testReportFileName": "" }
  ]
}
```

---

## Backend implementation checklist

### Read query (renew scope)

- [ ] Filter by **`urnNo` + `renewalCycleId`** on all renew performance reads (not initial `product_performance` tables).
- [ ] Load child test-report rows from `process_renew_product_performance_test_reports` (or embedded array) and map to **`testReports`**.
- [ ] Map DB fields to API camelCase:
  - `product_name` → `productName`
  - `test_report_file_name` → `testReportFileName`
  - `eoi_no` → `eoiNo`
- [ ] Set `testReportFiles` to **count of saved test-report rows**, not `0` when DB has rows.
- [ ] Do **not** build `rows[]` from products/EOI list only — that recreates the “Naveen QA / Test Product 2” ghost rows.

### POST ↔ GET parity

- [ ] After POST with `testReports: [{"productName":"kkjjdsdjksd","testReportFileName":""}]`, both GET endpoints above return **exactly that row**.
- [ ] Empty `testReportFileName` is valid (same as initial cert flow).

### Renew details endpoint

- [ ] `GET /renew/details/:urnNo` includes `data[0].product_performance.testReports` (same as `GET /products/details` for initial cert).
- [ ] Include `renewContext.renewalCycleId` on every response.

### CORS / auth

- [ ] `GET /renew/details/:urnNo` allows same origins as `/renew/vendor/quick-view/:urnNo` (vendor was blocked when endpoint was new).

---

## Suggested read logic (pseudo-code)

```javascript
async function getRenewProductPerformance(urnNo, renewalCycleId) {
  const header = await ProcessRenewProductPerformance.findOne({ urnNo, renewalCycleId });
  const childRows = await ProcessRenewProductPerformanceTestReports.find({
    urnNo,
    renewalCycleId,
    // or foreign key to header.processRenewProductPerformanceId
  }).sort({ createdAt: 1 });

  const testReports = childRows.map((r) => ({
    productName: r.productName ?? r.product_name,
    testReportFileName: r.testReportFileName ?? r.test_report_file_name ?? '',
    eoiNo: r.eoiNo ?? r.eoi_no,
  }));

  return {
    success: true,
    data: {
      urnNo,
      renewalCycleId,
      testReports,
      product_performance: { testReports, testReportFiles: testReports.length },
      product_performance_test_reports: testReports,
      product_performance_documents: await loadRenewPerformanceDocs(urnNo, renewalCycleId),
    },
  };
}
```

Mirror the same `testReports` onto `GET /renew/details/:urnNo` → `data[i].product_performance.testReports`.

---

## Acceptance test (must pass before closing ticket)

1. Save 1 row: `productName = "kkjjdsdjksd"`, empty file name, `renewalCycleId` set.
2. `GET /renew/process-product-performance/:urnNo?renewalCycleId=` → `data.testReports.length === 1`, name matches.
3. `GET /renew/details/:urnNo?renewalCycleId=` → `data[0].product_performance.testReports.length === 1`, name matches.
4. Vendor UI refresh → table shows **1 row**, product name **kkjjdsdjksd**.
5. Initial cert `GET /products/details/:urnNo` → **unchanged** (renew data not mixed in).

---

## Frontend tests (already passing in repo)

Run in `vendor/`:

```bash
npx vitest run lib/renew/renewProductPerformancePayload.test.ts lib/renew/renewProductPerformanceHydration.integration.test.ts
```

These prove UI hydration works for correct GET shapes and stays empty for the broken stub-only GET — matching production behavior.
