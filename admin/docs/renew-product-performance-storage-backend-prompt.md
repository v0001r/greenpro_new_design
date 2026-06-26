# Backend prompt: Renew Product Performance — storage rules (parity with initial certification flow)

Copy this into your API/back-end task. The **renew** endpoints must follow the **same data rules** as initial (uncertified) certification **`POST /product-performance`** + **`GET /products/details/{urnNo}`**, but scoped to the **active renewal cycle** (not the legacy certification snapshot).

**Reference (initial flow — source of truth):** `vendor/docs/product-performance-api-backend-prompt.md`  
**Related:** `admin/docs/renew-product-performance-get-backend-prompt.md`, `vendor/docs/product-performance-remove-backend-validation-prompt.md`

---

## Problem (current renew bugs)

1. **No replace on save** — Vendor POSTs `testReports` with **N** rows; after save, GET returns **N + old rows** because renew performance rows are **merged/upserted by product** instead of **full replace** for the URN (+ cycle).
2. **Deleted rows reappear** — User removes a table row and saves; GET still shows the removed row (orphan rows in `process_renew_product_performance` / child test-report collection).
3. **Documents wiped on partial save** — New `files` delete all previous performance documents, or `existingDocumentIds` is ignored (initial flow **retains** listed docs).
4. **GET ≠ POST** — GET returns `rows[]` metadata only (`testReportFiles: 0`) without authoritative `testReports[]` or document list.
5. **Wrong scope** — Data saved without `renewalCycleId` or mixed with initial certification `product_performance` so renew tab and initial URN details disagree.

---

## Endpoints (renew)

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/renew/process-product-performance/:urnNo` | Hydrate form (full payload) |
| POST | `/renew/process-product-performance` | Save (multipart, **replace** semantics) |

**Auth:** Vendor JWT (own URN) / Admin JWT.

**Scope key:** `urnNo` + **`renewalCycleId`** (active renewal cycle from quick-view). All reads/writes for renew must use this pair so initial certification data is not overwritten.

---

## Rule 1 — `testReports` is **FULL REPLACE** (not merge)

Same rule as initial flow § Test reports in `product-performance-api-backend-prompt.md`.

### On `POST` for `(urnNo, renewalCycleId)`:

1. Parse `testReports` / `test_reports` JSON array from FormData (accept both keys).
2. **Delete** (or soft-delete) every existing renew performance **test-report metadata row** for this URN+cycle that is **not** represented in the new array.
3. **Upsert** each incoming row (match by `eoiNo` and/or `productName` + `testReportFileName` per your schema).
4. Persist the **exact same array** on the authoritative embedded field (e.g. `process_renew_product_performance.testReports` or aggregate root).
5. Keep any secondary collection (e.g. `process_renew_product_performance_test_reports`) **in sync** — same count, **no orphan rows**.

### Anti-patterns (must stop)

| Anti-pattern | Correct behavior |
|--------------|------------------|
| Append POST rows to existing DB rows | Replace set for URN+cycle |
| Keep old rows when `testReports` length decreases | Delete removed rows |
| Rebuild `testReports` from document filenames on GET | GET returns **only** what POST saved |
| Merge `rows[]` from payment or product tables into performance | Performance data only from performance store |

### Acceptance table (same as initial)

| Step | POST `testReports` length | GET `testReports` length |
|------|---------------------------|---------------------------|
| First save | 4 | 4 |
| User deletes 1 row in UI | 3 | 3 |
| User adds 1 row | 4 | 4 |
| User clears all rows, only uploads files | 0 or rows from client | Must match client payload rules below |

---

## Rule 2 — Documents: **new files only** + **retain** via `existingDocumentIds`

Same as initial flow § Documents.

### Multipart fields (vendor sends)

| Field | Type | Required | Description |
|--------|------|----------|-------------|
| `urnNo` | string | Yes | URN |
| `renewalCycleId` | string | Yes* | Active renewal cycle id (*if renew data is cycle-scoped) |
| `eoiNo` | string | No | Optional; validate belongs to URN if sent |
| `renewalType` | number | No | From quick-view |
| `productPerformanceStatus` | number | No | `0` Pending, `1` Completed |
| `testReports` | string (JSON) | No | **Full replace** list |
| `test_reports` | string (JSON) | No | Snake_case alias of `testReports` |
| `files` | file (repeat) | No | **New** uploads only, max 20 |
| `existingDocumentIds` | string (JSON array) | No | e.g. `[201,202]` — **keep** these `productDocumentId` values |
| `existing_document_ids` | string (JSON array) | No | Snake_case alias |

### Document storage

| Multipart | `documentForm` | `documentFormSubsection` | Notes |
|-----------|----------------|---------------------------|--------|
| `files` (each part) | `product_performance` | `product_performance` / `test_report` | Append new file rows; do not delete unlisted docs unless explicit replace policy |

### On POST:

- **Append** each new `files` part as a new document row linked to URN + renewal cycle (+ optional `eoiNo`).
- When `existingDocumentIds` is present: **keep** those performance documents; **do not delete** other performance docs for this URN+cycle except unlisted IDs if you implement full document replace (optional; initial flow = **retain** default).
- **Do not** require re-upload of existing binaries.
- **Do not** delete all performance documents when new `files` arrive.

### `meta.filesUploaded` vs `testReportFiles`

- `meta.filesUploaded` = count of **new** files saved **in this request only**.
- `testReportFiles` = **total** performance file count on URN+cycle after save.

---

## Rule 3 — `testReports` JSON shape

```json
[
  {
    "productName": "Test Product 2",
    "testReportFileName": "1779257906770_report",
    "eoiNo": "GPPMI003030"
  }
]
```

- `productName` — may repeat across rows (multiple reports per product).
- `testReportFileName` — label/stem (often filename without extension).
- `eoiNo` — optional per row; use to map to product when multiple EOIs on URN.

**Do not** auto-generate `testReports` rows from uploaded filenames only (unless client sent empty `testReports` and you explicitly allow file-only save per `product-performance-remove-backend-validation-prompt.md`).

---

## Rule 4 — GET must match POST (authoritative fields)

`GET /renew/process-product-performance/:urnNo?renewalCycleId=…` must return:

```json
{
  "success": true,
  "data": {
    "urnNo": "URN-20260528142848",
    "renewalCycleId": "…",
    "productPerformanceStatus": 0,
    "renewalType": 0,
    "testReportFiles": 2,

    "testReports": [
      {
        "productName": "Test Product 2",
        "testReportFileName": "1779257906770_report",
        "eoiNo": "GPPMI003030"
      }
    ],

    "product_performance": {
      "testReports": [ "… same as above …" ],
      "testReportFiles": 2
    },

    "product_performance_test_reports": [ "… same logical rows …" ],

    "product_performance_documents": [
      {
        "productDocumentId": 201,
        "documentForm": "product_performance",
        "documentOriginalName": "report.pdf",
        "documentLink": "uploads/urns/…"
      }
    ],

    "all_renew_product_documents": [],

    "products": [
      { "eoiNo": "GPPMI003030", "productName": "Test Product 2", "productStatus": 2 }
    ],

    "rows": [
      {
        "processRenewProductPerformanceId": 2,
        "urnNo": "URN-20260528142848",
        "eoiNo": "GPPMI003030",
        "productName": "Test Product 2",
        "testReports": [ "… nested copy …" ],
        "documents": [ "…" ]
      }
    ]
  }
}
```

### GET consistency rules

1. **`data.testReports`** is the **authoritative** list for the vendor table (same as initial `product_performance.testReports`).
2. `product_performance.testReports` and `product_performance_test_reports` must match **count and content** when both are returned.
3. **Do not** add extra rows from document filenames if they are not in `testReports`.
4. `rows[]` is optional for audit; if present, each item must include nested `testReports` consistent with root `testReports`.
5. Return **all products** on the URN in `products` (or complete `rows` per EOI).
6. **No payment-only** payload on this endpoint.

---

## Rule 5 — Separate renew storage from initial certification

| Store | Used by | Must not |
|-------|---------|----------|
| Initial `product_performance` / `product_performance_test_reports` | `GET /products/details/{urnNo}`, uncertified URN process | Be overwritten by renew POST |
| Renew `process_renew_product_performance` (+ docs tagged with renewal cycle) | Renew GET/POST | Return stale initial certification rows as renew data |

When vendor saves renew Product Performance, persist to **renew tables/collections** keyed by `urnNo` + `renewalCycleId`. Initial certification snapshot remains unchanged unless product owner explicitly wants shared storage (not current UI expectation).

---

## Rule 6 — Validation (align with initial)

Per `product-performance-remove-backend-validation-prompt.md`:

- **Do not** require every row to have both `productName` and `testReportFileName`.
- **Do not** require file upload on every POST.
- Optional 400 only when **all** empty: no `files`, no retained docs (`existingDocumentIds`), and `testReports` empty or all-blank rows.

Message when blocking empty save:

```text
Please fill in at least one field in the form before continuing.
```

`eoiNo` at root: **optional** when `urnNo` is present (`vendor/docs/renew-product-performance-eoino-backend-prompt.md`).

---

## POST response shape

```json
{
  "success": true,
  "message": "Product performance saved successfully",
  "data": {
    "urnNo": "URN-20260528142848",
    "renewalCycleId": "…",
    "productPerformanceStatus": 0,
    "renewalType": 0,
    "testReportFiles": 2,
    "testReports": [
      { "productName": "Test Product 2", "testReportFileName": "1779257906770_report", "eoiNo": "GPPMI003030" }
    ],
    "updatedDate": "2026-06-02T…"
  },
  "meta": {
    "filesUploaded": 1,
    "testReports": [ "… same as data.testReports …" ]
  }
}
```

Return `success: false` with clear `message` on validation errors; do not return 200 with partial persist.

---

## Implementation checklist (backend)

### POST replace

- [ ] Parse `testReports` / `test_reports` as JSON array.
- [ ] Scope delete+upsert to `(urnNo, renewalCycleId)`.
- [ ] Delete orphans not in new array.
- [ ] Sync embedded `testReports` and secondary test-report collection.
- [ ] Honor `existingDocumentIds` / `existing_document_ids`.
- [ ] Append new `files` only; never require re-upload of kept docs.
- [ ] Set `meta.filesUploaded` and total `testReportFiles` correctly.

### GET parity

- [ ] Return authoritative `testReports` matching last POST.
- [ ] Return `product_performance_documents` (and/or renew doc list).
- [ ] Return `products` for all EOIs on URN.
- [ ] No merge from documents into `testReports` on GET.

### Isolation

- [ ] Renew writes do not mutate initial certification `product_performance` for the same URN.

### Tests

- [ ] POST 4 rows → GET 4 rows.
- [ ] POST 3 rows after 4 → GET 3 rows (one deleted).
- [ ] POST with `existingDocumentIds: [201]` + 1 new file → doc 201 kept, total files +1.
- [ ] POST table-only change, same `existingDocumentIds` → document count unchanged.
- [ ] Two renewal cycles on same URN → cycle A save does not change cycle B GET.

---

## Swagger

Tag: **Renew — Product Performance**

Document:

- POST multipart fields and **replace** semantics for `testReports`
- GET full response schema (`testReports`, documents, products, optional `rows`)
- `renewalCycleId` query param on GET and form field on POST
- Difference from `POST /product-performance` (initial) vs `POST /renew/process-product-performance` (renew scope)

---

## Frontend reference (already implements client contract)

| Area | Path |
|------|------|
| POST service | `vendor/services/renew/renewProductPerformance.service.ts` |
| GET/parse | `vendor/lib/renew/renewProductPerformancePayload.ts` |
| UI | `vendor/components/renew-process/RenewProductPerformanceTab.tsx` |
| Initial flow parity | `vendor/services/productPerformance.service.ts`, `vendor/app/urn-details/[urn]/page.tsx` |

Vendor sends: `urnNo`, `renewalCycleId`, optional `eoiNo`, `testReports` (with optional per-row `eoiNo`), `files`, `existingDocumentIds`.

---

## One-paragraph summary for ticket title

**Make `POST/GET /renew/process-product-performance` use the same replace-and-retain rules as initial `POST/product-performance`: full replace of `testReports` per URN+renewal cycle, retain documents via `existingDocumentIds`, append-only new files, GET returns exactly what was saved, renew data stored separately from initial certification.**
