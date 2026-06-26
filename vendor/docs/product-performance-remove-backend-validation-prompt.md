# Backend prompt: Remove Product Performance mandatory validations (`POST /product-performance`)

 The **vendor portal** enforces **“at least one field filled”** on the client. The API must **stop rejecting** partial saves and must **not require** every section to be complete.

Related: `vendor/docs/product-performance-api-backend-prompt.md` (replace semantics for `testReports` / documents — keep those).  
Parity with Product Design: `vendor/docs/product-design-remove-backend-validation-prompt.md`.

---

## Client behavior (vendor — do not duplicate on server)

On **Save & Next Section** (`handleSaveProductPerformanceNext` in `vendor/app/urn-details/[urn]/page.tsx`):

1. **Block submit** when **all** of the following are empty:
   - New test report file uploads (dropzone)
   - **No** saved test report documents on the URN (`product_performance_documents` / related keys)
   - Test report table: no **File Name of the Test Report** filled, and no **Product Name** edited away from the auto-filled default
2. **Allow submit** when **any one** of the above has content (saved server documents count as filled fields).
3. **No real-time field validation** on the vendor UI (only PDF/Excel type check on new uploads).
4. If saved data already exists and nothing changed → client shows *“Product Performance is already up to date”* and advances without POST.

Helpers:

- `vendor/lib/productPerformanceFormFilled.ts` — `hasAnyProductPerformanceFormFieldFilled`, `hasPersistedProductPerformanceData`, `normalizeProductPerformanceApiErrorMessage`
- `vendor/lib/productPerformanceDocuments.ts` — document detection on URN GET
- `vendor/lib/formAtLeastOneFieldMessage.ts` — shared empty-form copy

**Vendor toast (empty form) and preferred API `message`:**

```text
Please fill in at least one field in the form before continuing.
```

Do **not** return long multi-line validation text for the same rule.

---

## Remove on the API (mandatory / strict validations)

Remove or disable any server rules that **require**:

| Remove | Notes |
|--------|--------|
| Mandatory **files** / test report upload on every POST | Optional if `testReports` JSON has rows or docs already on URN |
| Mandatory **testReports** non-empty array on every POST | Optional when files or partial rows present |
| **Both** `productName` and `testReportFileName` required on every row | Either column may be filled |
| Per-row “Product Name required (row N)” / “File Name required (row N)” | Not used on vendor |
| Minimum row count / duplicate-row rejection beyond replace semantics | Client sends full replace list |
| “All fields required before save” composite validation | Replaced by client “≥ 1 field” rule |
| Long error messages listing every section | Use short message below |

---

## Keep on the API (do not remove)

| Keep | Notes |
|------|--------|
| Auth (vendor JWT) | |
| `urnNo` required and must belong to vendor | |
| **`testReports` replace** semantics | JSON = full list for URN |
| **`existingDocumentIds`** | Retain listed performance documents on text-only save |
| **Multipart `files`** handling | New files only |
| Max file count (e.g. 20) | `PRODUCT_PERFORMANCE_MAX_FILES` on vendor |
| **Test report file type** (if implemented server-side) | PDF + Excel only |
| Sync `product_performance.testReports` with `product_performance_test_reports` on GET | |

---

## Optional server mirror (recommended)

Reject `POST /product-performance` with **400** only when **all** are true:

- no `files` parts
- no retained performance documents for this URN (after `existingDocumentIds`)
- `testReports` missing, `[]`, or every row has blank `productName` and blank `testReportFileName` (after trim)

**Response `message` (exact copy):**

```text
Please fill in at least one field in the form before continuing.
```

---

## Acceptance tests

- [ ] POST with **only** one saved document retained via `existingDocumentIds` (no new files, empty rows) → **200** or client no-op advance.
- [ ] POST with **only** `testReports` `[{ "productName": "", "testReportFileName": "report-1" }]` → **200**.
- [ ] POST with **only** one `files` part (PDF) → **200**.
- [ ] POST with **all** fields empty / omitted and no retained docs → **400** with short message above.
- [ ] Empty-body **400** `message` is one sentence, not a paragraph.

---

## Reference (vendor)

- Submit: `vendor/app/urn-details/[urn]/page.tsx` → `handleSaveProductPerformanceNext`
- Service: `vendor/services/productPerformance.service.ts`
- At-least-one-field: `vendor/lib/productPerformanceFormFilled.ts`
- Documents: `vendor/lib/productPerformanceDocuments.ts`
- Upload types: `vendor/lib/productPerformanceTestReportUpload.ts`
