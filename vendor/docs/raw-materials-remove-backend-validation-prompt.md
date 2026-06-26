# Backend prompt: Raw Materials — remove mandatory validations (all 15 steps)

 The **vendor portal** Raw Materials tab follows the same rules as **Product Design** and **Product Performance**.

Related:

- `vendor/docs/product-design-remove-backend-validation-prompt.md`
- `vendor/docs/product-performance-remove-backend-validation-prompt.md`
- `vendor/docs/raw-materials-hazardous-backend-fix-prompt.md` (Step 1 multipart / `urnNo` 400)
- `vendor/RAW_MATERIALS_NEXTJS_IMPLEMENTATION.md`
- `vendor/services/rawMaterials.service.ts`

---

## Client behavior (vendor — per step on Save & Next Form)

Implemented in `handleSaveRawMaterialsNext` (`vendor/app/urn-details/[urn]/page.tsx`):

- `vendor/lib/rawMaterialsStepFilled.ts` — at-least-one-field (includes **saved URN data** and **uploaded documents**)
- `vendor/lib/rawMaterialsDocumentUpload.ts` — PDF/Excel only on new uploads
- `vendor/lib/formAtLeastOneFieldMessage.ts` — shared empty-form copy

### Rules (every configured step)

1. **Block save** when the step has **no** user input, **no** new PDF/Excel upload, and **no** previously saved data for that step on the URN.
2. **Allow save** when **any one** applies:
   - Any text/number/select/table cell filled (partial rows OK)
   - At least one new PDF/Excel upload in the step dropzone
   - **Documents already saved** on the URN for that step (shown in document table)
   - Manufacturing units / product rows / details text already persisted
3. **No front-end real-time mandatory validation** (no per-row “required” errors while typing).
4. **File types:** PDF and Excel only on upload; reject images/Word/ZIP server-side if validated.
5. **Uploads do not auto-create table rows** from filenames.

**Vendor toast (empty step) and preferred API `message`:**

```text
Please fill in at least one field in the form before continuing.
```

The vendor maps long API validation strings to this message via `normalizeRawMaterialsApiErrorMessage`.

**Do not** return step-specific empty messages (e.g. `Nothing was saved for hazardous substances...`). Use the shared line above so the portal matches Product Design / Product Performance.

---

## Remove on the API (per endpoint)

Remove or disable rules that **require**:

| Pattern | Examples across steps |
|--------|------------------------|
| Mandatory file on every POST | “Please upload supporting document”, ozone report required, etc. |
| All table rows complete | Both product name + test report reference on every row; all unit columns |
| Minimum row count when any field touched | Require ≥1 complete row instead of ≥1 filled cell |
| Mandatory text blocks | Green supply both fields; alternative utilization details + file together |
| Composite “all sections required” | Replaced by optional fields + “≥1 field” rule |
| Long multi-line empty-form errors | Use short message below |

### Step-specific (legacy messages to drop)

| Step | Remove |
|------|--------|
| Hazardous substances | Per-row product name + test report reference required; mandatory details textarea |
| Recycled / regional / rapidly renewable / solar recovery | Full unit row validation |
| Green supply | Both awareness and measures required |
| Formaldehyde / prohibited solvents | All product rows both columns required |
| Ozone GWP / flame / quarrying / alternative / raw mix / additives / RMC | Upload-only gate when text or units could satisfy save |
| Alternative raw materials | Requiring utilization `details` when manufacturing `units` or files exist |

---

## Keep on the API (do not remove)

| Keep | Notes |
|------|--------|
| Vendor JWT + `urnNo` ownership | |
| **JSON array replace** for `units` / product lists | Full snapshot per step |
| Multipart file fields per Swagger | Separate field names per step |
| Document retention | `existingDocumentIds` or equivalent where implemented |
| `vendorId` on steps that require it | Recycled, regional, rapidly renewable, recovery |
| File count limits | Align with vendor dropzone max |
| **PDF/Excel MIME/extension** validation | Match `rawMaterialsDocumentUpload.ts` |
| `POST /raw-materials-utilization` + `POST /raw-materials-utilization-manufacturing-units` | Step 12 uses both; do not require non-empty `details` when `units` or files exist |

---

## Endpoints (reference)

| Step (vendor id) | POST endpoint (examples) |
|------------------|---------------------------|
| hazardous-substances | `POST /raw-materials-hazardous` + `POST /raw-materials-hazardous-products` |
| recycled-content | `POST /raw-materials-recycled-content` |
| regional-materials | `POST /raw-materials-regional-materials` |
| rapidly-renewable-materials | `POST /raw-materials-rapdly-renewable-materials` (typo) or `...-rapidly-renewable-materials` |
| green-supply-chain-management | `POST /raw-materials-green-supply` |
| formaldehyde-elimination | `POST /raw-materials-elimination-of-formaldehyde` |
| solar-recovery | `POST /raw-materials-recovery` |
| ozone-gwp-elimination | `POST /raw-materials-elimination-of-ozone-...` |
| flame-retardants-elimination | `POST /raw-materials-elimination-of-prohibited-flame` |
| prohibited-solvents-elimination | `POST /raw-materials-elimination-of-prohibited-flame-solvents` (+ products) |
| quarrying-impact-reduction | `POST /raw-materials-reduce-environmental` |
| alternative-raw-materials | `POST /raw-materials-utilization` + `POST /raw-materials-utilization-manufacturing-units` |
| raw-mix-optimization | `POST /raw-materials-optimization-of-raw-mix` |
| additives | `POST /raw-materials-additives` |
| rmc-alternative-materials | `POST /raw-materials-utilization-rmc` |

Mark optional fields in Swagger; document vendor “≥1 field” rule.

---

## Optional server mirror (per step POST)

Return **400** only when **all** are true for that step:

- No file parts
- No non-empty text/JSON fields (after trim)
- No JSON rows with any non-empty property
- No existing documents retained for that step on the URN

**Response `message` (exact copy):**

```text
Please fill in at least one field in the form before continuing.
```

---

## Acceptance tests

- [ ] Hazardous: POST with **only** `details` text → **200**
- [ ] Hazardous: POST with **only** one product row (product name only) → **200**
- [ ] Recycled: POST with **only** `recycledContentFile` (PDF) → **200**
- [ ] Green supply: POST with **only** `awarenessAndEducation` → **200**
- [ ] Alternative materials: POST with **only** manufacturing `units` (unit name only), empty `details` → **200**
- [ ] Ozone: POST with **only** file → **200**; GET retains file
- [ ] All steps: POST completely empty → **400** with short message
- [ ] Upload `.png` → **400** when server validates types
- [ ] Replace `units` JSON: POST 2 rows after 3 → GET shows **2**

---

## Urgent: Step 1 details save returns 400

If `POST /raw-materials-hazardous` fails with `urnNo must be shorter than or equal to 20 characters`, use **`vendor/docs/raw-materials-hazardous-backend-fix-prompt.md`**.

---

## Vendor reference

- Save handler: `vendor/app/urn-details/[urn]/page.tsx` → `handleSaveRawMaterialsNext`
- Services: `vendor/services/rawMaterials.service.ts`
- Step fill checks: `vendor/lib/rawMaterialsStepFilled.ts`
- Upload types: `vendor/lib/rawMaterialsDocumentUpload.ts`
- Shared message: `vendor/lib/formAtLeastOneFieldMessage.ts`
