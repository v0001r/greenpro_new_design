# Backend prompt: Raw Materials — parity with Product Design & Product Performance

The **vendor portal** was updated to match Product Design / Product Performance behavior on Raw Materials (especially **Step 1 — Hazardous Substances**). The API must align so repeat saves, file-only uploads, and empty-form responses work correctly.

**Vendor reference (implemented):**

- `vendor/docs/product-design-performance-vendor-implementation-summary.md`
- `vendor/lib/rawMaterialsStepFilled.ts` — `hasAnyRawMaterialsStepFieldFilled`, `hasRawMaterialsStepActionableSubmit`, `shouldNoOpAdvanceRawMaterialsStep`
- `vendor/lib/rawMaterialsHazardousSubmit.ts` — file-only stub for POST only; display rows exclude stubs
- `vendor/app/urn-details/[urn]/page.tsx` → `handleSaveRawMaterialsNext`

---

## Required API behavior

### 1. Shared empty-form message

When the **entire step** has nothing to save (no text, no partial rows, no files, no retained documents), return **400** with:

```text
Please fill in at least one field in the form before continuing.
```

**Do not** return step-specific text, for example:

- `Nothing was saved for hazardous substances. Add test details, a product row, or upload a file.`

### 2. Repeat save / resave until review (`urn_status` &lt; 4)

| Rule | Detail |
|------|--------|
| Allow repeat POST | Same URN, same step — return **200** (idempotent), not 409 “already submitted” |
| Lock after review | When `urn_status === 4`, reject edits: `This URN is submitted for review and cannot be edited.` |
| Client no-op | If step already has saved docs/data and vendor clicks **Save & Next** with no new input, client advances with *“{step label} is already up to date”* **without** requiring a failing POST |

See: `vendor/docs/vendor-resave-until-review-backend-prompt.md`

### 3. Uploads must not auto-fill product metadata tables

**Step 1 — Hazardous (`POST /raw-materials-hazardous-products`, hazardous documents)**

| Correct | Wrong |
|---------|--------|
| Files stored in `raw_materials_hazardous_products_documents` (or equivalent) | Creating/updating `raw_materials_hazardous_products` rows whose `productsTestReport` / `productsTestReportFileName` are copied from uploaded filenames when the vendor left the table empty |
| Optional stub product row **only** for multipart attach (server-side) if required | Returning stub rows on GET that the vendor hydrates into “Product name” / “File name of test report” fields |

**Vendor UI:** Product name + file name table is **independent** of the upload table. File-only save may POST one stub row internally; GET must not force the vendor table to show filename/product defaults unless the vendor typed them.

**GET after details-only save:** If the vendor saved only `raw_materials_hazardous.details`, do **not** return orphan rows in `raw_materials_hazardous_products` from old file uploads (or clear them on details POST). The vendor UI hydrates the product table from `raw_materials_hazardous_products` on every GET (file-only attach stubs are still hidden).

**Step 6 — Formaldehyde:** Do not map `formaldehydeFileName` (or upload name) into `productsTestReport` on GET unless the vendor saved that reference explicitly.

### 4. Full replace for product / unit tables

`POST` body `units` / product rows must be a **full replace** from the form snapshot — **do not** merge with prior GET rows on the client or server.

If the vendor clears **UNIT_NAME**, the next save must send an empty `unitName` (or omit that row if all cells are empty), not the previous API value.

| Step | Endpoint family | Replace doc |
|------|-----------------|-------------|
| **1 — Hazardous** | `POST /raw-materials-hazardous-products` (per-row today) | **`raw-materials-hazardous-products-replace-backend-prompt.md`** — **bug:** each POST appends; delete in UI does not remove DB rows |
| 2–4, 7, 6, 10 | recycled, regional, recovery, formaldehyde, solvents | Same full-replace rule |

**Hazardous symptom:** Vendor sends 1 row after deleting 4; GET still returns 5+ rows. Payload is correct; server must **replace** all `raw_materials_hazardous_products` for `urnNo`, not insert only.

### 5. Partial rows (one column filled)

Accept saves when **any one** cell in a row is non-empty (same as Product Design measures / Product Performance test reports).

| Endpoint family | Partial row example |
|-----------------|---------------------|
| `POST /raw-materials-hazardous-products` | `{ "productName": "", "productsTestReport": "TR-1" }` → **200** |
| `POST /raw-materials-hazardous` | `details` text only → **200** |
| Recycled / regional / recovery units | Any one of `unitName`, `year`, `unit1`, `yeardata1`, etc. → **200** |
| Green supply | Only `awarenessAndEducation` or only `measuresImplemented` → **200** |
| Ozone GWP | File-only POST → **200** |

See: `vendor/docs/vendor-partial-field-save-backend-prompt.md`

### 5. Persisted data detection (GET URN details)

So the vendor “at least one field” and “already up to date” logic works:

| Step | Treat as saved when |
|------|---------------------|
| Hazardous | Non-empty `raw_materials_hazardous.details` **or** hazardous **documents** array has items **or** product rows with non-empty `productsName` / `productsTestReport` (not empty `{}` placeholders) |
| Recycled / regional / etc. | Meaningful unit rows or step documents — not zero-length placeholder arrays |
| Ozone | Step documents present |

**Do not** return `raw_materials_hazardous_products: [{ productsName: "", productsTestReport: "" }]` as the only “saved” signal after file upload.

---

## Remove on the API (all 15 raw-material steps)

- Mandatory “all columns per row” rules
- Mandatory minimum row counts when another field or document exists
- Long multi-line empty-form validation paragraphs
- 409 duplicate submission before `urn_status === 4`
- Auto-creating product rows from upload filenames in GET responses

---

## Keep on the API

- Auth + `urnNo` / `eoiNo` ownership
- PDF/Excel-only validation on uploads (if server validates MIME)
- Document retention / `existingDocumentIds` patterns per step
- Multipart field names expected by `vendor/services/rawMaterials.service.ts`
- Step-specific replace semantics where already documented (`vendor/RAW_MATERIALS_NEXTJS_IMPLEMENTATION.md`)

---

## Acceptance tests (backend)

### Hazardous — Step 1

- [ ] POST with only `details` text → **200**
- [ ] POST product with only `productsTestReport` set → **200**
- [ ] POST with only valid PDF in `productsTestReportFiles` → **200**; GET shows file in **documents**; GET does **not** require vendor metadata table to show filename
- [ ] GET after file-only save: either no product rows, or stub rows flagged/omitted from display contract above
- [ ] Second POST with no changes while docs exist → **200** or safe no-op (client advances without error)
- [ ] All empty, no docs → **400** with shared one-line message

### Resave

- [ ] Repeat `POST /raw-materials-hazardous` with same body → **200** while `urn_status` is 3
- [ ] POST while `urn_status === 4` → **403** or **400** with review lock message

### Formaldehyde — Step 6

- [ ] GET does not set `productsTestReport` from upload filename field alone
- [ ] Partial product row → **200**

### All steps

- [ ] Empty step → **400** message exactly: `Please fill in at least one field in the form before continuing.`

---

## Swagger / DTO

1. Mark step fields optional where the vendor allows partial save.
2. Document: *“At least one of: text, partial table row, new PDF/Excel upload, or existing step documents on the URN.”*
3. Remove “all fields required” and step-specific empty messages from examples.

---

## Related vendor docs

| Doc | Purpose |
|-----|---------|
| `raw-materials-remove-backend-validation-prompt.md` | Remove mandatory validations (15 steps) |
| `raw-materials-hazardous-backend-fix-prompt.md` | Step 1 multipart / `urnNo` 400 fixes |
| `raw-materials-hazardous-products-replace-backend-prompt.md` | Step 1 product table append → full replace on save |
| `replace-not-append-api-audit-backend-prompt.md` | **Audit all modules** for append-vs-replace; fix every failing endpoint |
| `vendor-partial-field-save-backend-prompt.md` | Partial column saves |
| `vendor-resave-until-review-backend-prompt.md` | Repeat save until status 4 |
