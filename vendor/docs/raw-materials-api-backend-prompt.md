# Backend prompt: Raw Materials APIs (parity with Product Design / Performance)

Copy into your API/back-end task. Align multipart, **replace** semantics, and GET shape with:

- `vendor/docs/product-design-api-backend-prompt.md`
- `vendor/docs/product-performance-api-backend-prompt.md`

**Validation policy:** `vendor/docs/raw-materials-remove-backend-validation-prompt.md`

---

## Principles (all steps)

| Principle | Product Design / Performance | Raw Materials |
|-----------|------------------------------|---------------|
| Partial save | ≥1 field in UI | ≥1 field or upload per step |
| Table metadata | `measuresAndBenefits` / `testReports` JSON | `units` JSON, product rows, details text — **manual entry** |
| New files | Separate multipart fields | Step-specific `*File` / `*Files` fields |
| No filename → row sync | Files do not add measure/test rows | Files do **not** add unit/product rows automatically |
| Replace rows | Full JSON replace per POST | Full `units` / product list replace per POST |
| File types | PDF + Excel | PDF + Excel (all supporting uploads) |
| GET authority | Embedded arrays match POST | Step GET payload matches last POST for that step |

---

## Multipart patterns

### Repeating unit arrays (recycled, regional, rapidly renewable, recovery, alternative, raw mix, additives)

```json
// form field `units` (stringified JSON)
[
  {
    "unitName": "Plant A",
    "year": 2024,
    "unit1": 1,
    "yeardata1": 100,
    "unit2": 2,
    "yeardata2": 25
  }
]
```

**Server:** Parse `units` as **full replace** for that URN/step. Delete DB rows not in the new array. Do not merge/append orphaned units.

### Product reference rows (hazardous, formaldehyde, prohibited solvents products)

Vendor may POST **one API call per row** (legacy) or batch — keep consistent with existing NestJS modules. Do not require both `productsName` and `productsTestReport` when only one is provided (vendor allows partial rows).

### Files

| Step | Typical multipart names |
|------|-------------------------|
| Hazardous | `productsTestReportFile` (repeat) |
| Recycled | `recycledContentFile` |
| Regional | `regionalMaterialsFile`, `reginalMaterialsFile` (typo duplicate) |
| Rapidly renewable | `rapidlyRenewableFile`, `rapdlyRenewableFile` |
| Green supply | `greenSupplyFile` |
| Formaldehyde | `formaldehydeFile` |
| Recovery | `recoveryFile` |
| Ozone | `ozoneReportFile` |
| Flame | `prohibitedFlameFile` |
| Solvents | `prohibitedFlameSolventsFile` |
| Quarrying | `reduceEnvironmentalFile` |
| Alternative | `utilizationFile` |
| Raw mix | `optimizationOfRawMixFile` |
| Additives | `additivesFile` |
| RMC | `utilizationRmcFile` |

Store under `uploads/urns/{urnNo}/` (or standard path). Return document ids on GET for vendor tables.

---

## GET `/products/details/{urnNo}`

Each configured raw-material step should expose:

- Saved **field values** (text, numbers, units array)
- **Documents** for that step (`documentForm` / subsection naming consistent)
- No duplicate rows from a secondary collection when embedded snapshot exists (same bug as product design measures / performance test reports)

Example fields (names vary by module):

- `raw_materials_recycled_content[]`
- `raw_materials_hazardous_products[]`
- `raw_materials_*_documents[]`

---

## Swagger updates

1. Mark step fields **optional** except `urnNo` (and `vendorId` where required).
2. Document **units JSON replace** behavior explicitly.
3. Document **PDF/Excel-only** uploads if validated server-side.
4. Note vendor does not send auto-generated rows from filenames.

---

## Tests / acceptance

- [ ] Partial unit row saves and returns on GET without requiring all columns.
- [ ] File-only save without units (if business allows) does not 400.
- [ ] POST replaces units; deleted row does not reappear on GET.
- [ ] New PDF upload does not create extra product/unit rows in JSON.
- [ ] Regional materials accepts both `regionalMaterialsFile` and legacy `reginalMaterialsFile` spellings if still in vendor client.

---

## Vendor reference

- UI: `vendor/app/urn-details/[urn]/page.tsx` (Raw Materials tab, `rawMaterialsForms`)
- Service: `vendor/services/rawMaterials.service.ts`
- Legacy notes: `vendor/RAW_MATERIALS_NEXTJS_IMPLEMENTATION.md`
