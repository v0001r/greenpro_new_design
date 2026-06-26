## Backend API Modification Prompt: Raw Materials (All 15 Steps) Section Keys

### Context
- Raw Materials tab has **15 steps**.
- Document delete API uses: `DELETE /documents/{documentId}?urnNo=...&sectionKey=...`
- Current backend validation whitelist is incomplete, causing delete failure for some steps (already seen in Step 11).
- Requirement: backend must support **15 raw-material section keys** (plus legacy aliases where applicable).

### Required Backend Changes

1. Update `sectionKey` validation enum/DTO to include all 15 raw-material section keys:
   1. `raw_materials_hazardous_products`
   2. `raw_materials_recycled_content`
   3. `raw_materials_regional_materials`
   4. `raw_materials_rapidly_renewable_materials`
   5. `raw_materials_green_supply`
   6. `raw_materials_elimination_of_formaldehyde`
   7. `raw_materials_recovery`
   8. `raw_materials_elimination_of_ozone_depleting_global_warming_substances`
   9. `raw_materials_elimination_of_prohibited_flame`
   10. `raw_materials_elimination_of_prohibited_flame_solvents`
   11. `raw_materials_reduce_enviromental` (legacy spelling)
   12. `raw_materials_alternative_raw_materials`
   13. `raw_materials_raw_mix_optimization`
   14. `raw_materials_additives`
   15. `raw_materials_rmc_alternative_raw_materials`

2. Add compatibility alias for Step 11:
   - accept `raw_materials_reduce_environmental`
   - normalize to canonical DB key (`raw_materials_reduce_enviromental`) OR support both in query.

3. Ensure upload/list/delete all use same normalized key policy:
   - upload document form
   - URN details document array generation
   - document delete authorization/filter logic

4. Keep backward compatibility:
   - do not break existing steps 1-10 behavior
   - do not break existing stored Step 11 documents.

### Example Patch Direction (NestJS)

```ts
export enum DocumentSectionKey {
  RAW_MATERIALS_HAZARDOUS_PRODUCTS = 'raw_materials_hazardous_products',
  RAW_MATERIALS_RECYCLED_CONTENT = 'raw_materials_recycled_content',
  RAW_MATERIALS_REGIONAL_MATERIALS = 'raw_materials_regional_materials',
  RAW_MATERIALS_RAPIDLY_RENEWABLE_MATERIALS = 'raw_materials_rapidly_renewable_materials',
  RAW_MATERIALS_GREEN_SUPPLY = 'raw_materials_green_supply',
  RAW_MATERIALS_ELIMINATION_OF_FORMALDEHYDE = 'raw_materials_elimination_of_formaldehyde',
  RAW_MATERIALS_RECOVERY = 'raw_materials_recovery',
  RAW_MATERIALS_ELIMINATION_OF_OZONE_DEPLETING_GLOBAL_WARMING_SUBSTANCES = 'raw_materials_elimination_of_ozone_depleting_global_warming_substances',
  RAW_MATERIALS_ELIMINATION_OF_PROHIBITED_FLAME = 'raw_materials_elimination_of_prohibited_flame',
  RAW_MATERIALS_ELIMINATION_OF_PROHIBITED_FLAME_SOLVENTS = 'raw_materials_elimination_of_prohibited_flame_solvents',
  RAW_MATERIALS_REDUCE_ENVIROMENTAL = 'raw_materials_reduce_enviromental',
  RAW_MATERIALS_ALTERNATIVE_RAW_MATERIALS = 'raw_materials_alternative_raw_materials',
  RAW_MATERIALS_RAW_MIX_OPTIMIZATION = 'raw_materials_raw_mix_optimization',
  RAW_MATERIALS_ADDITIVES = 'raw_materials_additives',
  RAW_MATERIALS_RMC_ALTERNATIVE_RAW_MATERIALS = 'raw_materials_rmc_alternative_raw_materials',
}
```

```ts
function normalizeDocumentSectionKey(sectionKey: string): string {
  if (sectionKey === 'raw_materials_reduce_environmental') {
    return 'raw_materials_reduce_enviromental';
  }
  return sectionKey;
}
```

### Acceptance Criteria
- All 15 raw-material section keys are accepted by delete validation.
- Step 11 delete works with both key variants:
  - `raw_materials_reduce_enviromental`
  - `raw_materials_reduce_environmental`
- No regression for previously working section deletes.

### QA Checklist
- For each raw-material step (1..15), upload one test document and delete it via UI.
- Verify backend returns success and soft-delete is applied.
- Verify URN details no longer returns deleted documents.
- Verify Step 11 works for both section-key variants.
