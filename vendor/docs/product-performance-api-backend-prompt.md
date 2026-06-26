# Backend prompt: Product Performance API (`POST /product-performance` + GET URN details)

Copy this into your API/back-end task. Align with **Product Design** (`vendor/docs/product-design-api-backend-prompt.md`) — same **replace** semantics for JSON rows and **retain** semantics for documents.

---

## Problem summary (current bugs)

1. **Test report rows** — Vendor sends **N** rows in `testReports` JSON; after save, GET returns **N + deleted** rows because `product_performance_test_reports` or document-derived rows are **merged** instead of **replaced**.
2. **Files** — Only **new** dropzone files are uploaded on each save (same as Product Design). If the API deletes all performance documents when new `files` arrive, or ignores `existingDocumentIds`, files disappear.
3. **Duplicate rows in UI** — GET returns both `product_performance.testReports` and extra rows from `product_performance_documents` filenames; vendor must see one source of truth.
4. **Row delete + “already up to date”** — Deleting a table row must reduce `testReports` on POST; GET must not bring the row back from a stale secondary collection.

---

## Parity with Product Design

| Product Design | Product Performance |
|----------------|---------------------|
| `strategies` (text) | *(no separate text field — rows only)* |
| `measuresAndBenefits` (JSON, **replace**) | `testReports` (JSON, **replace**) |
| `ecoVisionFile` (repeat, max 20) | `files` (repeat, max 20) — test report binaries |
| `supportingDesignFile` (repeat) | *(single document bucket for performance)* |
| `existingEcoVisionDocumentIds` | `existingDocumentIds` |
| `existingSupportingDocumentIds` | *(included in `existingDocumentIds` for performance)* |
| `product_design.measuresAndBenefits` on GET | `product_performance.testReports` on GET |
| `product_design_measures[]` on GET | `product_performance_test_reports[]` on GET (must stay in sync) |

---

## Endpoint: `POST /product-performance`

**Content-Type:** `multipart/form-data`  
**Auth:** Vendor JWT

### Request fields (vendor sends)

| Field | Type | Required | Description |
|--------|------|----------|-------------|
| `urnNo` | string | Yes | URN for this product process |
| `productPerformanceStatus` | number | No | `0` = Pending, `1` = Completed (default `0`) |
| `renewalType` | number | No | Renewal count / type from product |
| `testReports` | string (JSON) | No | **Full replace list** — see § Test reports below; vendor requires ≥1 field in UI |
| `files` | file | No | Repeat **once per new** test report file (max 20). Preferred multipart name |
| `testReportFile` / `testReportFiles` / `file` | file | No | Legacy aliases for `files` (if still supported) |
| `existingDocumentIds` | string (JSON array) | No | e.g. `[201,202,203]` — `productDocumentId` values to **keep** for this URN under product performance |

### `testReports` JSON shape

```json
[
  {
    "productName": "food product kjkkjk",
    "testReportFileName": "1779257906770_Greenpro_Mern_Scope_Document"
  },
  {
    "productName": "food product kjkkjk",
    "testReportFileName": "1779305092569_1779241149567_GreenCo_SMTP_Issue"
  }
]
```

- `productName` — product name for the row (may repeat across rows).
- `testReportFileName` — display label / stem for the test report (often filename without path).

---

## § Test reports — **REPLACE, not merge**

### Required server logic on POST

For the given `urnNo`:

1. Parse `testReports` JSON array (may be empty `[]` if allowed).
2. **Delete** (or soft-delete) all existing performance test-report **metadata rows** for this URN that are **not** in the new list (same as Product Design measures).
3. **Upsert** each incoming row on the `product_performance` record.
4. Persist the **same array** on **`product_performance.testReports`** (embedded).
5. Keep **`product_performance_test_reports`** (if separate collection) **in sync** — same count and content, **no orphan rows** after delete.

### GET must match POST

`GET /products/details/{urnNo}` must return:

- `product_performance.testReports` — **exactly** the saved array (authoritative for vendor UI).
- `product_performance_test_reports[]` — same logical rows (mapped field names: `productName`, `testReportFileName` or `product_name`, `test_report_file_name`).
- `product_performance.testReportFiles` — **total count** of performance document files for the URN (not 0/1 flag).

**Anti-pattern:** POST 3 rows → `product_performance_test_reports` still has 4 → deleted row reappears in vendor table.

### Example

| Step | POST `testReports` length | Expected GET `testReports` length |
|------|---------------------------|-----------------------------------|
| Initial save | 4 | 4 |
| User deletes 1 row in UI | 3 | 3 |
| User adds 1 row | 4 | 4 |

---

## § Documents — test report files

### New uploads

| Multipart field | `documentForm` | `documentFormSubsection` (typical) | Max per request |
|-----------------|----------------|-------------------------------------|-----------------|
| `files` (repeat) | `product_performance` | `product_performance` / `test_report` | 20 |

- Each part = one file on disk + one `product_performance_documents` / `all_product_documents` row.
- Store under `uploads/urns/{urnNo}/` (or your standard path).

### Legacy field names

If using `AnyFilesInterceptor`, accept:

- `files` (preferred)
- `testReportFile`, `testReportFiles`, `file`

Append each file as a **separate** document; do not overwrite previous performance files unless that is explicit product policy.

### Update without re-uploading files (same as Product Design)

When the vendor changes **table rows** or **status** only:

- Request includes **`existingDocumentIds`** (JSON array of `productDocumentId`).
- **Keep** those documents for the URN in product performance.
- **Do not delete** unlisted performance docs on this save (vendor removes files via `DELETE /documents/{id}` or a future explicit remove list).

Optional **full document replace** (if you implement later):

- Listed IDs = keep; all other performance docs for URN = delete.

### Do not require re-uploading binaries

The vendor UI sends **only new** `files` blobs from the dropzone. Existing binaries stay on the server when `existingDocumentIds` is sent. **Do not** require the browser to re-post old files (CORS/path issues).

---

## § Response shape (POST)

```json
{
  "success": true,
  "message": "Product performance saved successfully",
  "data": {
    "_id": "...",
    "urnNo": "URN-20260520013725",
    "productPerformanceStatus": 0,
    "renewalType": 0,
    "testReportFiles": 3,
    "testReports": [
      { "productName": "food product kjkkjk", "testReportFileName": "sdfsfd" },
      { "productName": "zcsdfsd", "testReportFileName": "sdfsfd" }
    ],
    "createdDate": "...",
    "updatedDate": "..."
  },
  "meta": {
    "filesUploaded": 1,
    "testReports": [ "... same as data.testReports ..." ]
  }
}
```

- **`meta.filesUploaded`** — count of **new** files saved **in this request only** (not total on URN).
- **`testReportFiles`** — **total** performance file count after save.
- Return **`testReports` in `data` or `meta`** matching what was persisted.

---

## § GET `/products/details/{urnNo}`

```json
{
  "product_performance": {
    "urnNo": "URN-20260520013725",
    "productPerformanceStatus": 0,
    "renewalType": 0,
    "testReportFiles": 3,
    "testReports": [
      {
        "productName": "food product kjkkjk",
        "testReportFileName": "1779257906770_Greenpro_Mern_Scope_Document",
        "_id": "..."
      }
    ]
  },
  "product_performance_test_reports": [
    {
      "productName": "food product kjkkjk",
      "testReportFileName": "1779257906770_Greenpro_Mern_Scope_Document"
    }
  ],
  "product_performance_documents": [
    {
      "productDocumentId": 201,
      "documentForm": "product_performance",
      "documentFormSubsection": "product_performance",
      "documentOriginalName": "1779305092569_1779241149567_GreenCo_SMTP_Issue.docx",
      "documentLink": "uploads/urns/URN-.../..."
    }
  ]
}
```

**Consistency rules:**

- `product_performance.testReports.length` === `product_performance_test_reports.length` (when both present).
- Do not add extra test report rows derived only from `product_performance_documents` filenames if they are not in `testReports` (avoids duplicate table rows in vendor UI).

---

## § Swagger updates

1. Document **`testReports`** as **full replace** on POST.
2. Document **`files`** as repeatable (max 20).
3. Document **`existingDocumentIds`** for retain-on-update.
4. Document **`meta.filesUploaded`** vs **`testReportFiles`** total count.
5. Mark legacy single-row fields (`productName`, `testReportFileName` as top-level form fields) as deprecated if applicable.

---

## § Tests / acceptance checklist

- [ ] POST 3 `testReports` rows → GET shows **3** in `product_performance.testReports` and `product_performance_test_reports`.
- [ ] POST 3 rows after previous 4 → **deleted** row removed from DB.
- [ ] POST 2 new `files` + `existingDocumentIds` with 1 old id → total files = 3 (not 1).
- [ ] POST table-only change with `existingDocumentIds` → document count unchanged.
- [ ] POST 2 `files` only with `testReports: []` → files stored; vendor does **not** auto-create `testReports` rows from filenames.
- [ ] Vendor: delete one row → save → UI still shows 3 rows after navigation (not 4).

---

## § Reference: vendor implementation

- Service: `vendor/services/productPerformance.service.ts`
- UI: `vendor/app/urn-details/[urn]/page.tsx` → `handleSaveProductPerformanceNext`
- Related: `vendor/docs/product-design-api-backend-prompt.md`
- **Remove mandatory API validation (partial save allowed):** `vendor/docs/product-performance-remove-backend-validation-prompt.md`
