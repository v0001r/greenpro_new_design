# Backend prompt: Remove Product Design mandatory validations (`POST /product-design`)

Copy this into your API/back-end task. The **vendor portal** enforces **“at least one field filled”** on the client only. The API must **stop rejecting** partial saves and must **not require** every section to be complete.

Related: `vendor/docs/product-design-api-backend-prompt.md` (replace semantics for measures/documents — keep those).

---

## Client behavior (vendor — do not duplicate on server)

On **Save & Next Section** (`handleSaveProductDesignNext` in `vendor/app/urn-details/[urn]/page.tsx`):

1. **Block submit** when **all** of the following are empty:
   - Eco-Vision new uploads **and** no saved eco-vision documents on the URN
   - Supporting Documents new uploads **and** no saved supporting documents on the URN
   - Strategies text (trimmed)
   - Every Measures row (both columns empty)
2. **Allow submit** when **any one** of the above has content (saved server documents count as filled fields).
3. **No submit** when the form is completely empty (toast — see message below).
4. **Eco-Vision is not required** by itself — vendor may save with only Strategies, only Measures, only Supporting files, etc.
5. If saved data already exists and nothing changed → client shows *“Product Design is already up to date”* and advances without POST.

Helpers:

- `vendor/lib/formAtLeastOneFieldMessage.ts` — shared empty-form copy (also used by Product Performance and Raw Materials)
- `vendor/lib/productDesignFormFilled.ts` — `hasAnyProductDesignFormFieldFilled`, `hasPersistedProductDesignData`, `normalizeProductDesignApiErrorMessage`
- `vendor/lib/productDesignDocuments.ts` — flexible `documentFormSubsection` matching for eco-vision vs supporting files

**Vendor toast (empty form):**

```text
Please fill in at least one field in the form before continuing.
```

Do **not** return long multi-line validation text for the same rule.

---

## Remove on the API (mandatory / strict validations)

Remove or disable any server rules that **require**:

| Remove | Notes |
|--------|--------|
| Mandatory **Eco-Vision** file on every POST | Eco-vision optional if strategies/measures/supporting provided |
| Mandatory **Supporting Documents** | Optional |
| Mandatory **Strategies** text / min length / max length | Optional string; empty allowed if another field present |
| Mandatory **Measures** rows (min count, both columns required, duplicate checks) | Optional; empty `[]` allowed if another field present |
| HTML/script/special-character-only checks on strategies | Not used on vendor |
| “All fields required before save” composite validation | Replaced by client “≥ 1 field” rule |
| Long error messages listing every section | Use short message below |

---

## Keep on the API (do not remove)

| Keep | Notes |
|------|--------|
| Auth (vendor JWT) | |
| `urnNo` required and must belong to vendor | |
| **Measures replace** semantics | `measuresAndBenefits` JSON = full list for URN (see main product-design prompt) |
| **Document retention** | `existingEcoVisionDocumentIds` / `existingSupportingDocumentIds` |
| Separate **`ecoVisionFile`** vs **`supportingDesignFile`** | Do not mis-route by file order |
| **Eco-Vision & supporting file type** (if implemented server-side) | PDF + Excel only; reject images/ZIP/Word — aligns with vendor `productDesignSupportingDocumentUpload.ts` |
| Multipart size / max file count limits | e.g. 20 per type |

---

## Optional server mirror (recommended, not required)

If you want defense-in-depth matching the vendor:

```text
Reject POST with 400 only when ALL are true:
- no ecoVisionFile / supportingDesignFile parts
- no existing eco-vision or supporting documents retained for this URN (after applying existing*DocumentIds)
- strategies missing or blank after trim
- measuresAndBenefits missing, [], or every row has blank measures and benefits
```

**Response body `message` (exact copy for vendor UX):**

```text
Please fill in at least one field in the form before continuing.
```

Do **not** use messages like: *“Please fill at least one field (Eco-Vision upload, Strategies, Measures, or Supporting Documents) before saving.”*

Do **not** add back per-field mandatory rules (eco-vision always required, strategies min 10 chars, etc.).

---

## Swagger / DTO updates

1. Mark **`strategies`**, **`measuresAndBenefits`**, **`ecoVisionFile`**, **`supportingDesignFile`** as **optional**.
2. Document: *“At least one of strategies, measuresAndBenefits (non-empty row), ecoVisionFile, supportingDesignFile, or existing product_design_documents for this URN should be present.”*
3. Remove descriptions like “Eco-Vision required” or “Minimum 10 characters for strategies” if present.

---

## Acceptance tests

- [ ] POST with **only** `strategies` (non-empty) → **200**, no eco-vision required.
- [ ] POST with **only** one `ecoVisionFile` → **200**.
- [ ] POST with **only** one measure row (one column filled) → **200**.
- [ ] POST with **only** `supportingDesignFile` (valid PDF) → **200**.
- [ ] POST with **only** `existingSupportingDocumentIds` (files already on URN, no new parts) → **200** or no-op advance on client.
- [ ] POST with **all** fields empty / omitted and no retained documents → **400** with short message above (if server mirror enabled).
- [ ] POST strategies + measures update with `existingEcoVisionDocumentIds` → prior eco-vision docs **not deleted**.
- [ ] Invalid supporting file type (e.g. `.png`) → **400** if server validates MIME/extension.
- [ ] Empty-body **400** `message` is the short single sentence, not a paragraph listing every field.

---

## Reference (vendor)

- Submit handler: `vendor/app/urn-details/[urn]/page.tsx` → `handleSaveProductDesignNext`
- Service: `vendor/services/productDesign.service.ts`
- At-least-one-field: `vendor/lib/productDesignFormFilled.ts`
- Document subsection helpers: `vendor/lib/productDesignDocuments.ts`
- Supporting file types: `vendor/lib/productDesignSupportingDocumentUpload.ts`
