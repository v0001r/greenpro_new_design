# Backend prompt: Product Design API (`POST /product-design` + GET URN details)

Copy this into your API/back-end task. The **vendor portal** (`POST /product-design`, `GET /products/details/{urnNo}`) depends on the behavior below.

---

## Problem summary (current bugs)

1. **Measures** — Vendor sends **3** rows in `measuresAndBenefits`; after save, GET returns **4** (deleted row still in `product_design_measures`). Root cause: **merge/append** instead of **replace**.
2. **Eco-vision vs supporting files** — Multiple files uploaded only in eco-vision; the **2nd file** is stored as **supporting_documents** when all parts use one `files` field. Root cause: order-based split without separate field names or counts.
3. **Strategies field** — Swagger uses `strategies`; older code used typo `statergies`. Accept **`strategies`** on POST; GET may return both for compatibility.
4. **Documents on text-only save** — Vendor sends `existingEcoVisionDocumentIds` / `existingSupportingDocumentIds` so prior uploads are not dropped when no new files are attached.

---

## Endpoint: `POST /product-design`

**Content-Type:** `multipart/form-data`  
**Auth:** Vendor JWT (same as other process endpoints)

### Request fields (vendor sends today)

| Field | Type | Required | Description |
|--------|------|----------|-------------|
| `urnNo` | string | Yes | URN for this product process |
| `strategies` | string | No | Strategies text (do **not** require typo `statergies` only) |
| `productDesignStatus` | number | No | `0` = Pending, `1` = Completed (default `0`) |
| `measuresAndBenefits` | string (JSON) | No | **Full replace list** — see § Measures below |
| `ecoVisionFile` | file | No | Repeat **once per new** eco-vision file (max 20). Stored as `documentFormSubsection = eco_vision_upload` |
| `supportingDesignFile` | file | No | Repeat **once per new** supporting file (max 20). Stored as `documentFormSubsection = supporting_documents` |
| `ecoVisionFilesCount` | number | No | Count of **new** `ecoVisionFile` parts in this request (for legacy `files` parsing) |
| `supportingDesignFilesCount` | number | No | Count of **new** `supportingDesignFile` parts in this request |
| `existingEcoVisionDocumentIds` | string (JSON array) | No | e.g. `[168,166,164]` — document IDs to **keep** for this URN under eco-vision |
| `existingSupportingDocumentIds` | string (JSON array) | No | e.g. `[169,167,165]` — document IDs to **keep** under supporting documents |

### Legacy `files` field (if still supported)

If you still accept a single `files` multipart field:

- Use **`ecoVisionFilesCount`** = number of leading parts that are eco-vision.
- Remaining parts = supporting documents.
- **Do not** treat “second file” as supporting when `ecoVisionFilesCount` is `2` and both are eco-vision.

**Preferred:** Use **`ecoVisionFile`** and **`supportingDesignFile`** only (Swagger-aligned); do not rely on order alone.

---

## § Measures and benefits — **REPLACE, not merge**

### JSON shape

```json
[
  { "measuresImplemented": "Use of renewable energy", "benefitsAchieved": "Reduced carbon footprint" },
  { "measuresImplemented": "my name", "benefitsAchieved": "sdsdjsfere" }
]
```

### Required server logic on POST

For the given `urnNo`:

1. Parse `measuresAndBenefits` JSON array (may be empty `[]`).
2. **Delete** (or soft-delete) all existing measure rows for this URN / `productDesignId` that are **not** in the new list.
3. **Upsert** each incoming row (match by stable id if you have one, or replace entire set).
4. Persist the same list on the **`product_design`** document as embedded `measuresAndBenefits` (with `measuresImplemented` / `benefitsAchieved`).
5. Keep **`product_design_measures`** collection/table **in sync** with that list (same count, no orphans).

### GET must match POST

`GET /products/details/{urnNo}` (or equivalent) must return:

- `product_design.measuresAndBenefits` — **exactly** the saved array (same length as last POST).
- `product_design_measures[]` — same logical rows (`measures` / `benefits` fields mapped from above).

**Anti-pattern (current bug):** POST 3 rows → `product_design_measures` still has 4 DB rows → vendor shows deleted row again.

### Example

| Step | POST `measuresAndBenefits` count | Expected GET count |
|------|----------------------------------|--------------------|
| Initial save | 4 | 4 |
| User deletes 1 row | 3 | 3 |
| User adds 1 row | 4 | 4 |
| User clears all (if allowed) | 0 or 1 empty row per product rules | same |

---

## § Documents — eco-vision and supporting

### New uploads

| Multipart field | `documentForm` | `documentFormSubsection` | Max per request |
|-----------------|----------------|---------------------------|-----------------|
| `ecoVisionFile` (repeat) | `product_design` | `eco_vision_upload` | 20 |
| `supportingDesignFile` (repeat) | `product_design` | `supporting_documents` | 20 |

Store each file under `uploads/urns/{urnNo}/` (or your standard path) and create `all_product_documents` / `product_design_documents` rows.

### Update without re-uploading files

When the vendor changes **strategies** or **measures** only:

- Request includes **`existingEcoVisionDocumentIds`** and/or **`existingSupportingDocumentIds`** (JSON arrays of `productDocumentId`).
- **Keep** those documents for the URN.
- **Do not delete** unlisted eco/supporting docs unless the product rule is “full replace of documents” (vendor does not send removed IDs — only explicit delete via `DELETE /documents/{id}`).

Optional stricter rule (if you implement full document replace):

- Listed IDs = keep; eco/supporting docs for this URN **not** in the list = delete.

Clarify in Swagger which rule you implement.

### Multiple eco-vision files

- Support **multiple** `ecoVisionFile` parts in one POST (not only the first).
- All must be stored as **`eco_vision_upload`**, not as supporting.

---

## § Response shape (POST)

```json
{
  "success": true,
  "message": "Product design saved successfully",
  "data": {
    "urnNo": "URN-20260520013725",
    "strategies": "test sdghsd",
    "productDesignStatus": 0,
    "measuresAndBenefits": [
      { "measuresImplemented": "...", "benefitsAchieved": "...", "_id": "..." }
    ],
    "ecoVisionUpload": 3,
    "productDesignSupportingDocument": 3
  }
}
```

Return **`measuresAndBenefits` in `data`** with the **same** list that was persisted (so vendor can confirm without a second GET).

---

## § GET `/products/details/{urnNo}` (vendor URN details)

Ensure the payload includes:

```json
{
  "product_design": {
    "urnNo": "URN-...",
    "strategies": "...",
    "statergies": "...",
    "productDesignStatus": 0,
    "measuresAndBenefits": [
      { "measuresImplemented": "...", "benefitsAchieved": "...", "_id": "..." }
    ],
    "ecoVisionUpload": 2,
    "productDesignSupportingDocument": 1
  },
  "product_design_measures": [
    {
      "productDesignMeasureId": 1,
      "urnNo": "URN-...",
      "measures": "...",
      "benefits": "...",
      "_id": "..."
    }
  ],
  "product_design_documents": [
    {
      "productDocumentId": 168,
      "documentForm": "product_design",
      "documentFormSubsection": "eco_vision_upload",
      "documentOriginalName": "file.docx",
      "documentLink": "uploads/urns/URN-.../..."
    }
  ]
}
```

**Consistency rules:**

- `product_design.measuresAndBenefits.length` === `product_design_measures.length` (after save).
- `strategies` on GET should mirror what was saved (also accept legacy `statergies` in GET for old rows).

---

## § Swagger updates

1. Document **`strategies`** (not only `statergies`).
2. Document **`ecoVisionFile`** and **`supportingDesignFile`** as repeatable file fields.
3. Document **`existingEcoVisionDocumentIds`** / **`existingSupportingDocumentIds`**.
4. State explicitly: **`measuresAndBenefits` replaces all measures for the URN**.

---

## § Tests / acceptance checklist

- [ ] POST 3 measures → GET shows **3** in both `measuresAndBenefits` and `product_design_measures`.
- [ ] POST 3 measures after previous 4 → **deleted** measure row removed from DB.
- [ ] POST 2× `ecoVisionFile`, 0 supporting → 2 docs, both `eco_vision_upload`.
- [ ] POST 1× `ecoVisionFile`, 2× `supportingDesignFile` → correct subsections.
- [ ] POST strategies + measures only, with `existingEcoVisionDocumentIds` → document count unchanged.
- [ ] Legacy: POST `files` + `ecoVisionFilesCount=2` → both eco-vision, none supporting.

---

## § Reference: vendor implementation

- Service: `vendor/services/productDesign.service.ts`
- UI: `vendor/app/urn-details/[urn]/page.tsx` → `handleSaveProductDesignNext`
- Related doc: `vendor/docs/product-design-multi-eco-vision-backend-prompt.md`
- **Remove mandatory API validation (partial save allowed):** `vendor/docs/product-design-remove-backend-validation-prompt.md`

---

## Optional: align Product Performance the same way

Product Performance uses `POST /product-performance` with `testReports` (full JSON replace) and `ecoVisionFile`-style split via `files` / `existingDocumentIds`. Same **replace** semantics for `testReports` and document retention are recommended; see `vendor/docs/product-performance-append-files-backend-prompt.md`.
