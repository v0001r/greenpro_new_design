# Product Design & Product Performance — vendor implementation summary

Reference for aligning **Raw Materials** (and other process tabs) with the same rules. Summarizes what was implemented in the vendor portal for **Product Design** and **Product Performance** during the recent URN-details work (partial save, shared empty-form UX, upload/table separation, resave until review).

---

## Goals

| Goal | Description |
|------|-------------|
| **At least one field** | Block **Save & Next** only when the section has no user input, no valid new upload, and no meaningful saved content on the URN. |
| **Partial rows OK** | Any single non-empty cell in a table row counts (e.g. only Benefits, only test report file name, only product reference). |
| **No live mandatory UI** | No per-field “required” errors while typing; validation runs on save only. |
| **Upload type gate** | PDF and Excel only on new dropzone files (`.pdf`, `.xls`, `.xlsx`). |
| **Uploads ≠ metadata table** | Uploaded files appear in the document table only; filenames must **not** auto-fill metadata rows. |
| **Repeat saves** | Vendor may save the same section multiple times until **Submit for review** (`urn_status = 4`). |
| **One empty-form message** | Short toast only — no long API paragraphs, no duplicate inline red text under the footer. |

---

## Shared empty-form message

**Constant:** `vendor/lib/formAtLeastOneFieldMessage.ts` → `FORM_AT_LEAST_ONE_FIELD_MESSAGE`

```text
Please fill in at least one field in the form before continuing.
```

**API mapping:** `isVendorEmptyFormApiMessage()` + `normalizeVendorEmptyFormApiMessage()` map long or legacy backend strings to the line above. Partial-row errors (e.g. “Measures row 1 required”) must **not** be rewritten to the empty-form text.

**UX:** `toast.error(...)` only for empty-form on Design / Performance / Raw Materials (inline duplicate under Raw Materials footer was removed).

---

## Shared partial-row helpers

**File:** `vendor/lib/formPartialFieldFilled.ts`

| Helper | Used for |
|--------|----------|
| `anyMeasureBenefitRowFilled` | Product Design measures table |
| `anyTestReportRowFilled` | Product Performance test report table (product name counts only if edited away from URN default) |
| `anyProductReferenceRowFilled` | Raw Materials product rows (hazardous, formaldehyde, solvents, etc.) |

---

## Product Design

### Vendor entry point

- **Handler:** `handleSaveProductDesignNext` in `vendor/app/urn-details/[urn]/page.tsx`
- **Service:** `vendor/services/productDesign.service.ts`

### “At least one field” (`hasAnyProductDesignFormFieldFilled`)

Counts as filled if **any** of:

- Saved **eco-vision** document on URN (`product_design_documents`, subsection eco-vision)
- Saved **supporting** document on URN
- New eco-vision or supporting files in dropzones
- Non-empty **Strategies** text (trimmed)
- Any measures row with **either** `measuresImplemented` or `benefitsAchieved` non-empty

### Persisted / no-op advance (`hasPersistedProductDesignData`)

If URN already has design content **and** strategies + measures unchanged **and** no new files → toast *“Product Design is already up to date”* and advance to Product Performance **without POST**.

### Removed / avoided on vendor UI

- Real-time mandatory validation messages on strategies, measures, eco-vision, supporting docs
- Helper lines like “Up to 20 files…”, “Optional…”, “Allowed PDF…” under dropzones (reduced clutter)
- Client **duplicate-save signature** guard that blocked resave before final review

### File types

- `vendor/lib/productDesignSupportingDocumentUpload.ts` — eco-vision and supporting: PDF/Excel only; invalid type → toast + optional field-level error state on dropzone

### API errors

- `normalizeProductDesignApiErrorMessage()` in `vendor/lib/productDesignFormFilled.ts`
- “Already submitted” style messages → friendly resave hint (not empty-form text)

### Backend prompt (API team)

- `vendor/docs/product-design-remove-backend-validation-prompt.md`
- Related: `vendor/docs/product-design-api-backend-prompt.md` (replace semantics for measures/documents)

---

## Product Performance

### Vendor entry point

- **Handler:** `handleSaveProductPerformanceNext` in `vendor/app/urn-details/[urn]/page.tsx`
- **Service:** `vendor/services/productPerformance.service.ts`
- **Submit payload:** `vendor/lib/productPerformanceSubmit.ts` → `buildProductPerformanceSubmitPayload()`

### “At least one field” (`hasAnyProductPerformanceFormFieldFilled`)

Counts as filled if **any** of:

- Saved test report **documents** on URN (`getProductPerformanceDocumentsFromUrn`)
- New files in performance dropzone
- Test report table: non-empty **file name** column, **or** product name **edited** away from auto-filled URN product name (`anyTestReportRowFilled` + `defaultProductName`)

### Persisted / no-op advance (`hasPersistedProductPerformanceData`)

Same pattern as Design: unchanged table + no new files + existing docs/reports → *“Product Performance is already up to date”* → advance to Raw Materials without POST.

### Submit payload rules (`productPerformanceSubmit.ts`)

- Sends **exact** table values — **does not** inject URN default product name when user cleared the field
- `normalizeProductPerformanceTableRowsForSubmit()` — rows with only one column filled are included; empty rows omitted
- New `files` are separate from `testReports` JSON (full table snapshot / replace semantics)

### Upload vs test report table (bug fix)

| Before (wrong) | After (correct) |
|----------------|-----------------|
| `buildTestReportRowsFromUrn()` copied `documentOriginalName` from uploads into metadata rows | Table hydrates only from `product_performance.testReports` / legacy arrays |
| `useEffect` on every `urnData` refresh reset the table | Table hydrates **once per URN** (`productPerformancePopulatedForUrnRef`) |
| After save, API `testReports` from filenames replaced user rows | After save, keep **submitted** rows from the form |

UI copy: metadata table and upload dropzone are **separate**; saving files does not add metadata rows automatically.

### File types

- `vendor/lib/productPerformanceTestReportUpload.ts` — PDF/Excel only; max 20 files (`PRODUCT_PERFORMANCE_MAX_FILES`)

### API errors

- `normalizeProductPerformanceApiErrorMessage()` in `vendor/lib/productPerformanceFormFilled.ts`
- Broad regex that matched any message containing `measures` / `test report` was removed — only true empty-form API text maps to the short message

### Backend prompts (API team)

- `vendor/docs/product-performance-remove-backend-validation-prompt.md`
- Partial rows + no filename → `testReports` rows: `vendor/docs/vendor-partial-field-save-backend-prompt.md`
- Do **not** auto-append `testReports` from uploaded `files` in POST response

---

## Resave until “Submit for review”

| Item | Detail |
|------|--------|
| **Lock** | `canVendorResaveProcessSections()` in `vendor/lib/urnVendorSubmitForReview.ts` — when `urn_status === 4`, process tabs show lock toast |
| **Removed** | `lastProductDesignSubmitSignatureRef`, performance/stewardship duplicate-save refs |
| **Final submit** | Quick View → Submit for review sets `urn_status = 4` |
| **Backend** | `vendor/docs/vendor-resave-until-review-backend-prompt.md` — no 409 “already submitted” on repeat POST while status &lt; 4 |

---

## Automated tests

| Command | Output |
|---------|--------|
| `npm run test:vendor-forms` | Vitest: Design, Performance, Raw Materials at-least-one suites |
| `npm run test:vendor-forms:excel` | `vendor/docs/vendor-forms-test-report.xlsx` |

**Key test files:**

- `vendor/lib/vendorFormsAtLeastOneField.suite.test.ts` — cross-tab scenarios (PD-*, PP-*, RM-*)
- `vendor/lib/productDesignFormFilled.test.ts`
- `vendor/lib/productPerformanceFormFilled.test.ts`
- `vendor/lib/productPerformanceSubmit.test.ts`
- `vendor/lib/formAtLeastOneFieldMessage.test.ts`

---

## Raw Materials — parity updates (vendor)

Aligned with Design / Performance (see `vendor/docs/raw-materials-parity-backend-prompt.md` for API):

| Behavior | Implementation |
|----------|----------------|
| Shared empty-form toast only | No inline footer duplicate |
| Repeat save when docs already on URN | `shouldNoOpAdvanceRawMaterialsStep()` → *“{step} is already up to date”* + advance without POST |
| Uploads do not auto-fill product table (Step 1) | `hazardousProductRowsFromUrnForDisplay()` filters file-only stubs; hydrate once per URN |
| Formaldehyde filename in table (Step 6) | Removed `formaldehydeFileName` hydrate mapping; once per URN |
| After file-only hazardous save | Table stays empty; stub used for POST only |
| Partial rows / resave lock | `rawMaterialsStepFilled.ts`, `canVendorResaveProcessSections` |

**Backend prompt (new):** `vendor/docs/raw-materials-parity-backend-prompt.md`

---

## File index (vendor)

| Area | Path |
|------|------|
| URN page handlers | `vendor/app/urn-details/[urn]/page.tsx` |
| Shared message | `vendor/lib/formAtLeastOneFieldMessage.ts` |
| Partial cells | `vendor/lib/formPartialFieldFilled.ts` |
| Product Design filled / errors | `vendor/lib/productDesignFormFilled.ts` |
| Product Design documents | `vendor/lib/productDesignDocuments.ts` |
| Product Performance filled / errors | `vendor/lib/productPerformanceFormFilled.ts` |
| Product Performance submit | `vendor/lib/productPerformanceSubmit.ts` |
| Product Performance documents | `vendor/lib/productPerformanceDocuments.ts` |
| Review lock | `vendor/lib/urnVendorSubmitForReview.ts` |
| Raw Materials (in progress) | `vendor/lib/rawMaterialsStepFilled.ts`, `vendor/lib/rawMaterialsHazardousSubmit.ts` |

---

## Quick acceptance (manual)

### Product Design

1. Open URN → Product Design → leave everything empty → **Save & Next** → toast: *Please fill in at least one field…*
2. Fill **only** Benefits in one measures row → save → success, advance.
3. Save with only eco-vision PDF → success.
4. Save again with no changes → *already up to date*, advance.

### Product Performance

1. Empty form → same toast.
2. Fill **only** file name column in table → save → success.
3. Upload PDF only (empty table) → save → success; table must **not** gain filename rows from upload alone.
4. Upload file → table rows user typed must **not** change until user edits or saves table data.

---

*Last updated from vendor URN partial-save work — use alongside section-specific backend `.md` prompts in `vendor/docs/`.*
