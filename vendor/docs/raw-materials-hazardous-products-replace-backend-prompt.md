# Backend prompt: `raw_materials_hazardous_products` — full replace on save (stop append)

The **vendor portal** saves Raw Materials **Step 1 — Elimination of Hazardous Substances** with correct row data in the request, but after delete + submit + refresh, **old rows reappear** because the API **inserts** on every save instead of **replacing** the URN’s product table snapshot.

> **Cross-module audit (required):** The same append/merge bug may exist on other URN endpoints. Backend must inventory and fix **all** affected APIs — see **`replace-not-append-api-audit-backend-prompt.md`** (Steps 6, 10, 11, Product Design, Product Performance, Waste Management units, etc.).

**Vendor client today:**

- `vendor/services/rawMaterials.service.ts` → `submitHazardousDetails()`, `submitHazardousProduct()`
- `vendor/app/urn-details/[urn]/page.tsx` → `handleSaveRawMaterialsNext` (step `hazardous-substances`)

**Related:** `vendor/docs/product-performance-api-backend-prompt.md` (same **replace** pattern for `testReports`).

---

## Problem summary (confirmed in UI)

| Step | Vendor action | Expected GET after refresh | Actual GET today |
|------|---------------|----------------------------|------------------|
| 1 | 5 rows saved | 5 rows | 5 rows |
| 2 | User deletes 4 rows in UI, saves **1** row | **1** row | **6** rows (5 old + 1 new) |
| 3 | Network payload for product POST | 1 row: `productsName`, `productsTestReport`, … | Correct |
| 4 | `GET /products/details/{urnNo}` | `raw_materials_hazardous_products.length === 1` | Length grows every save |

**Root cause:** `POST /raw-materials-hazardous-products` always **creates** a new DB row. It does **not** delete rows removed in the UI and does **not** treat the form table as a **full snapshot** for that URN.

**Not a frontend hydration issue** when payload is correct but GET grows — that is **server-side merge/insert-only** behavior.

---

## How the vendor sends data today (do not break field names)

On **Save & Next Form** for step `hazardous-substances`:

### A) Test details (optional)

`POST /raw-materials-hazardous` — `multipart/form-data`

| Field | Example |
|--------|---------|
| `urnNo` | `URN-20260520013725` |
| `eoiNo` | `GPPMI003011` |
| `details` | `sfsdfsdf` |

Upsert one `raw_materials_hazardous` record per URN (object or single-element array on GET).

### B) Product metadata table — **one HTTP request per visible row**

`POST /raw-materials-hazardous-products` — `multipart/form-data` — called **in a loop** (`for (i = 0; i < rowsToSubmit.length; i++)`).

| Field | Required | Notes |
|--------|----------|--------|
| `urnNo` | Yes | |
| `eoiNo` | No | Sent when known |
| `productsName` | Yes | From “Product name” column; may be EOI default if blank |
| `productsTestReport` | No | From “File name of the test report”; partial row allowed |
| `productsTestReportFileName` | Yes | Usually same string as `productsTestReport` |
| `productsTestReportFile` | No | Repeatable; **only attached on `i === 0`** when vendor added new files in dropzone |

**Example (user deleted extra rows, only one left):**

```http
POST /raw-materials-hazardous-products
Content-Type: multipart/form-data

urnNo=URN-20260520013725
eoiNo=GPPMI003011
productsName=food product kjkjk
productsTestReport=uncertified-products-test-cases
productsTestReportFileName=uncertified-products-test-cases
```

There is **no** `rawMaterialsHazardousProductsId`, **no** `replaceAll` flag, and **no** JSON array of all rows in a single request today.

### C) Upload documents (optional)

Files go with the **first** product POST (`i === 0`) as `productsTestReportFile` (repeatable). Stored in **`raw_materials_hazardous_products_documents`** — separate from the metadata table.

---

## Required server behavior — **REPLACE, not append**

Align with **Product Performance `testReports`** and **Product Design `measuresAndBenefits`**: the vendor table is a **full snapshot** for that URN on each save.

### Option 1 (recommended): batch replace endpoint

Add:

```http
POST /raw-materials-hazardous-products/replace
Content-Type: multipart/form-data
```

| Field | Type | Description |
|--------|------|-------------|
| `urnNo` | string | Required |
| `eoiNo` | string | Optional |
| `products` | string (JSON) | **Full replace list** — see shape below |
| `productsTestReportFile` | file (repeat) | New uploads only (max per existing rules) |
| `existingDocumentIds` | string (JSON array) | `productDocumentId` values to **keep** for this URN (same pattern as product design) |

**`products` JSON shape:**

```json
[
  {
    "productsName": "food product kjkjk",
    "productsTestReport": "uncertified-products-test-cases",
    "productsTestReportFileName": "uncertified-products-test-cases"
  }
]
```

- Empty array `[]` = **delete all** product metadata rows for this URN (vendor cleared the table).
- Partial cells allowed: `productsName` or `productsTestReport` may be empty string if the other is set.

**Server logic (transaction):**

1. Validate vendor owns `urnNo`; respect `urn_status < 4` edit lock (see `vendor-resave-until-review-backend-prompt.md`).
2. **Delete** (or soft-delete) **all** existing `raw_materials_hazardous_products` rows for this `urnNo` that are not in the incoming list (or delete **all** then insert fresh — same outcome).
3. **Insert** one row per JSON element.
4. Handle new files → `raw_materials_hazardous_products_documents`; apply `existingDocumentIds` retain semantics.
5. **Do not** auto-create product rows from upload filenames when `products` is `[]` (files-only → documents only).

**GET after replace:**

`GET /products/details/{urnNo}` must return:

```json
{
  "raw_materials_hazardous": { "details": "sfsdfsdf", "urnNo": "URN-20260520013725" },
  "raw_materials_hazardous_products": [
    {
      "rawMaterialsHazardousProductsId": 71,
      "urnNo": "URN-20260520013725",
      "productsName": "food product kjkjk",
      "productsTestReport": "uncertified-products-test-cases",
      "productsTestReportFileName": "uncertified-products-test-cases"
    }
  ],
  "raw_materials_hazardous_products_documents": []
}
```

**Length of `raw_materials_hazardous_products` must equal length of `products` JSON sent**, not previous count + new.

---

### Option 2 (minimal change): keep per-row POST, add replace handshake

If you must keep `POST /raw-materials-hazardous-products` without a new route, support **snapshot replace** across the vendor’s sequential calls:

| Field | When | Server action |
|--------|------|----------------|
| `replaceTable` | `true` on **first** row only (`rowIndex === 0`) | **Delete all** `raw_materials_hazardous_products` for `urnNo` before insert |
| `rowIndex` | `0 … totalRows-1` | Optional but recommended for logging |
| `totalRows` | count of rows in this save | Optional |

**Vendor will add** (small follow-up PR):

```typescript
form.append('replaceTable', i === 0 ? 'true' : 'false');
form.append('rowIndex', String(i));
form.append('totalRows', String(rowsToSubmit.length));
```

**Without `replaceTable` on row 0**, per-row POST will **continue to append** — document this clearly in Swagger.

**Edge cases:**

| Save | `replaceTable` | `totalRows` | Expected rows after save |
|------|----------------|-------------|-------------------------|
| 1 row | `true` | `1` | 1 |
| 0 rows (details only) | N/A — no product POSTs | 0 | **0** product rows (delete orphans from old saves) |
| 3 rows | `true` on row 0, then 2 more inserts | `3` | 3 |

When vendor saves **details only** and **zero** product POSTs run, either:

- `POST /raw-materials-hazardous` clears `raw_materials_hazardous_products` for that URN, **or**
- Document that vendor must call replace with `products: []` — prefer auto-clear on details-only save if old product rows were upload stubs.

---

## Anti-patterns (current bugs)

| Wrong | Correct |
|-------|---------|
| Every `POST /raw-materials-hazardous-products` → `INSERT` | Replace snapshot for URN (Option 1 or 2) |
| GET returns 4 rows after vendor saved 1 | GET returns **exactly** 1 |
| Orphan rows from deleted UI rows remain forever | Deleted rows removed on save |
| Each save adds duplicate `productsName` + `productsTestReport` pairs | Idempotent table state per URN |
| Merging old GET rows with new POST rows | **Full replace** from latest save |

---

## Acceptance tests (backend)

### Replace / delete

- [ ] URN has 5 `raw_materials_hazardous_products` → vendor replace with **1** row → GET returns **1** (same `productsTestReport` as POST).
- [ ] URN has 5 rows → vendor replace with **`products: []`** (or 0 product POSTs + details-only policy) → GET returns **0** product rows (not 5).
- [ ] URN has 0 rows → vendor replace with **3** rows → GET returns **3**.
- [ ] Second save with same 3 rows (no UI change) → GET still **3** (not 6).

### Partial rows

- [ ] Replace with `[{ "productsName": "", "productsTestReport": "TR-1" }]` → **200**, GET shows one row with empty name and `TR-1`.

### Documents

- [ ] File upload on save does **not** increase product row count unless vendor typed a table row (files in `raw_materials_hazardous_products_documents` only).
- [ ] `existingDocumentIds` retains listed docs; omitted ids removed when replace runs.

### Resave / review lock

- [ ] Repeat replace while `urn_status === 3` → **200**.
- [ ] Replace while `urn_status === 4` → **403** / **400** with review lock message.

### Details endpoint

- [ ] `POST /raw-materials-hazardous` with new `details` does not leave stale product rows from uploads unless vendor also saved product rows (define one consistent rule and test it).

---

## Example GET contract (after fix)

**Before (bug):** 5 POSTs over time → GET `raw_materials_hazardous_products.length === 5+`

**After (fix):** Last save sent 1 row → GET:

```json
"raw_materials_hazardous_products": [
  {
    "rawMaterialsHazardousProductsId": 88,
    "urnNo": "URN-20260520013725",
    "productsName": "food product kjkjk",
    "productsTestReport": "uncertified-products-test-cases",
    "productsTestReportFileName": "uncertified-products-test-cases"
  }
]
```

---

## Swagger / DTO updates

1. Document **replace semantics** on hazardous products (not “create only”).
2. Add Option 1 route or Option 2 fields (`replaceTable`, `rowIndex`, `totalRows`).
3. Mark `productsName` / `productsTestReport` as optional individually; require **at least one** non-empty per row if the row is present.
4. Remove validation that forces a new row on every POST without deleting siblings.

---

## Optional vendor follow-up (after API is ready)

| API delivers | Vendor change |
|--------------|----------------|
| Option 1 `.../replace` | One POST with `products` JSON + files; remove per-row loop |
| Option 2 `replaceTable` | Append fields on first row in existing loop |

Until then, **Option 2** is the smallest coordinated change; **Option 1** is the cleanest long-term contract.

---

## Related docs

| File | Purpose |
|------|---------|
| `raw-materials-parity-backend-prompt.md` | Step 1 parity overview |
| `raw-materials-hazardous-backend-fix-prompt.md` | `POST /raw-materials-hazardous` multipart / `urnNo` validation |
| `product-performance-api-backend-prompt.md` | Replace pattern reference |
| `vendor-partial-field-save-backend-prompt.md` | Partial column saves |
