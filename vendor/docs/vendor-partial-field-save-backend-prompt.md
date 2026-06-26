# Backend prompt: Allow partial fields (one column filled) — Product Design, Performance, Raw Materials

The **vendor portal** treats **any non-empty cell** in a row (or any upload) as “at least one field filled”. The API must **not** require every column in a row to be complete before save.

Related:

- `vendor/docs/product-design-remove-backend-validation-prompt.md`
- `vendor/docs/product-performance-remove-backend-validation-prompt.md`
- `vendor/docs/raw-materials-remove-backend-validation-prompt.md`
- `vendor/lib/formPartialFieldFilled.ts` (vendor partial-row detection)

---

## Problem (reported)

Vendor fills **only the second column** (e.g. **Benefits** in *Measures Implemented And Their Benefits*) and sees:

```text
Please fill in at least one field in the form before continuing.
```

**Likely causes:**

1. API returns an error mentioning `measures` / `benefits` / `required`, and the vendor UI used to map any message containing `measures` to the empty-form toast (fixed in vendor — use strict empty-form detection only).
2. API still requires **both** columns on every measures row (must fix on server).

---

## Vendor behavior (after fix)

| Area | Partial save allowed |
|------|----------------------|
| **Product Design — Measures** | `measuresImplemented` **or** `benefitsAchieved` per row (either column non-empty counts) |
| **Product Design — Strategies / files** | Any one of strategies, eco-vision file, supporting file |
| **Product Performance — Test reports** | `productName` **or** `testReportFileName` per row; or new file upload |
| **Raw Materials — product rows** | `productName` **or** `testReportReference` (hazardous, formaldehyde, solvents, etc.) |
| **Raw Materials — unit tables** | Any one of unit name, year, consumption fields per row |
| **Raw Materials — text blocks** | Any single textarea (green supply, flame, quarrying location, etc.) |

Empty-form toast **only** when the **entire** section has no text, no partial rows, and no files (and no saved documents on URN).

---

## Remove on the API

| Remove | Example bad message |
|--------|---------------------|
| Both columns required on measures row | `Measures and benefits are both required` |
| First column required if second is filled | `measuresImplemented is required` |
| Reject `measuresAndBenefits` row with empty `measuresImplemented` and non-empty `benefitsAchieved` | Should **accept** and persist |
| Same for performance test report rows | Only `testReportFileName` filled |
| Same for raw materials product rows | Only `testReportReference` filled |
| Map partial-row validation to generic “fill at least one field” | Use specific message or **200** with saved partial data |

---

## Keep / implement on the API

| Keep | Notes |
|------|--------|
| `POST /product-design` accepts `measuresAndBenefits` JSON with partial rows | e.g. `[{ "measuresImplemented": "", "benefitsAchieved": "Reduced water use" }]` |
| Replace semantics for measures list | Full list from client; empty strings allowed on unused column |
| At least one field in **whole** POST still optional mirror | Reject only when strategies empty, measures `[]`, no files, no retained docs |
| File type PDF/Excel | Unchanged |
| Repeat saves until `urn_status === 4` | See `vendor/docs/vendor-resave-until-review-backend-prompt.md` |

### Product Performance (`POST /product-performance`)

- Accept `testReports: [{ "productName": "", "testReportFileName": "report-a.pdf" }]`.
- Accept `testReports: [{ "productName": "Custom", "testReportFileName": "" }]`.
- Do not require both properties on every row.
- **Do not** replace empty `productName` with the URN’s default product name on save (vendor sends exactly what is in the table).
- **Do not** auto-append `testReports` rows from uploaded `files` filenames in the POST response — files and metadata table are separate on the vendor UI.

### Raw Materials (all step POSTs)

- **Hazardous / formaldehyde / solvents products:** save row when **either** `productName` or `testReportReference` is non-empty.
- **Recycled / regional / recovery / alternative units:** save when **any** numeric or name field in the row is non-empty.
- **Green supply / flame:** save when **either** text field is non-empty.
- **Ozone / uploads:** file-only save without product rows.

---

## Response messages

| Situation | `message` |
|-----------|-----------|
| Entire section empty (optional server mirror) | `Please fill in at least one field in the form before continuing.` |
| Step-specific empty text (e.g. hazardous “Nothing was saved…”) | **Do not use** — vendor maps these to the shared line above |
| Partial row rejected (do not use for partial saves) | N/A — return **200** instead |
| Wrong file type | Keep specific MIME/extension message (do not use empty-form text) |

---

## Acceptance tests

### Product Design

- [ ] `POST /product-design` with `measuresAndBenefits: [{ "measuresImplemented": "", "benefitsAchieved": "ssdfds" }]` → **200**.
- [ ] `POST` with `[{ "measuresImplemented": "LED upgrade", "benefitsAchieved": "" }]` → **200**.
- [ ] GET after save returns the same partial row in `product_design.measuresAndBenefits`.

### Product Performance

- [ ] `POST /product-performance` with `testReports: [{ "productName": "DefaultName", "testReportFileName": "x.pdf" }]` (only file name) → **200**.
- [ ] Row with only edited `productName` → **200**.

### Raw Materials

- [ ] `POST /raw-materials-hazardous-products` with one row `{ "productName": "", "testReportReference": "TR-1" }` → **200**.
- [ ] Recycled content with one unit row only `yeardata2` filled → **200** (if units sent).
- [ ] Green supply with only `awarenessAndEducation` → **200**.

### Negative

- [ ] Completely empty POST (no fields, no files, no retained docs) → **400** with short empty-form message (if server mirror enabled).

---

## Reference (vendor)

- Partial field helpers: `vendor/lib/formPartialFieldFilled.ts`
- Empty-form message: `vendor/lib/formAtLeastOneFieldMessage.ts` — `isVendorEmptyFormApiMessage()`
- Product Design: `vendor/lib/productDesignFormFilled.ts`
- Product Performance: `vendor/lib/productPerformanceFormFilled.ts`
- Raw Materials: `vendor/lib/rawMaterialsStepFilled.ts`
