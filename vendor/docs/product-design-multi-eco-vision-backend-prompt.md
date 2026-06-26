# Product Design — vendor submit (aligned with Swagger)

## `POST /product-design` (`multipart/form-data`)

| Field | Vendor sends |
|--------|----------------|
| `urnNo` | URN string |
| `strategies` | Strategies textarea (Swagger field name) |
| `productDesignStatus` | `0` or `1` |
| `measuresAndBenefits` | JSON: `[{"measuresImplemented":"...","benefitsAchieved":"..."}]` |
| `ecoVisionFile` | Repeat once per **new** eco-vision file → stored as `eco_vision_upload` |
| `supportingDesignFile` | Repeat once per **new** supporting file → stored as `supporting_documents` |
| `ecoVisionFilesCount` | Sent when new eco files uploaded (legacy `files` split hint) |
| `supportingDesignFilesCount` | Sent when new supporting files uploaded |
| `existingEcoVisionDocumentIds` | Optional JSON array — keep docs on text-only update |
| `existingSupportingDocumentIds` | Optional JSON array — keep docs on text-only update |

GET responses may still return `statergies` (legacy typo); the vendor UI reads both `strategies` and `statergies`.

## UI limits

- Eco-vision dropzone: up to 20 files (`ecoVisionFile` parts).
- Supporting dropzone: up to 20 files (`supportingDesignFile` parts).

## Measures and benefits (`measuresAndBenefits`)

On `POST /product-design`, the `measuresAndBenefits` JSON is the **full list** for that URN (replace, not merge).

- Vendor sends 3 rows → persist exactly 3; delete removed rows from DB.
- `GET /products/details/{urn}` must return the same rows on **`product_design.measuresAndBenefits`** and **`product_design_measures`** (no orphan rows).

The vendor UI loads from **`product_design.measuresAndBenefits` first**; extra stale rows only in `product_design_measures` made deleted measures reappear.

## Verification

1. Upload 2 eco-vision files only → both under `eco_vision_upload` in GET URN details.
2. Upload supporting files only → under `supporting_documents`.
3. Network payload shows `strategies`, not `statergies`.
4. Delete one measure → POST has 3 entries → UI and GET show 3, not 4.
