# Backend prompt: Audit & fix all “append instead of replace” APIs (URN process modules)

Copy this into your NestJS/API **epic or sprint**. Use it together with step-specific docs (hazardous products, product design, product performance, etc.).

**Triggering bug (Step 1 — Hazardous):** Vendor deletes rows in the UI, saves **1** row; Network payload is correct; after refresh `GET /products/details/{urnNo}` still returns **old rows + new row** because each `POST` **inserts** without deleting removed siblings.

**This is not a one-off.** Any endpoint that **creates child rows per save** without **replacing the URN snapshot** can show the same behavior.

---

## Anti-pattern class (what to find in the codebase)

| Pattern | Symptom on GET after save | Typical server bug |
|---------|---------------------------|-------------------|
| **A — Insert-only per row** | User deletes rows in UI → count **does not decrease** | `POST` always `INSERT`; no delete of rows not in payload |
| **B — Merge / upsert without delete** | User saves N rows → GET returns **N + previous** | Server merges by partial key or appends to array |
| **C — Orphan secondary collection** | Embedded JSON correct but `*_measures[]` / `*_products[]` longer | Two stores; only one updated on POST |
| **D — Filename / upload stubs** | Upload-only save adds product rows vendor did not type | Server copies upload names into product table on GET |
| **E — Per-row loop, no replace handshake** | Vendor sends M sequential POSTs for M rows | Each call insert-only; no “row 0 clears table” rule |

**Correct contract (vendor expectation):**

> **Last successful save = full snapshot** for that URN + step (or module).  
> `GET` must return **exactly** that snapshot (plus retained documents per `existingDocumentIds` rules).  
> **Deletes in the UI must delete on the server** on the next save.

Reference implementations (documented and/or fixed on vendor side):

- `vendor/docs/product-design-api-backend-prompt.md` — `measuresAndBenefits` **REPLACE**
- `vendor/docs/product-performance-api-backend-prompt.md` — `testReports` **REPLACE**
- `vendor/docs/raw-materials-hazardous-products-replace-backend-prompt.md` — Step 1 hazardous products **REPLACE**

---

## Required audit process (backend team)

### Phase 1 — Inventory (all URN-scoped write endpoints)

1. List every `POST` / `PUT` / `PATCH` under process modules that accept `urnNo` (or `urn_no`).
2. For each endpoint, classify:
   - **Snapshot replace** (JSON array or `units[]` replaces all children for URN) ✅
   - **Single parent upsert** (one row per URN, e.g. `details` text) ✅
   - **Insert-only child row** ⚠️ **audit required**
   - **Unknown** — run Phase 2 test

3. Map each endpoint to **GET** path(s) in `GET /products/details/{urnNo}` (field names returned to vendor/admin).

### Phase 2 — Reproduce (one test per high-risk endpoint)

For each **insert-only** or **per-row** endpoint:

| Step | Action |
|------|--------|
| 1 | Seed URN with **3** child rows (via API or DB) |
| 2 | `GET` → confirm length **3** |
| 3 | Save **1** row (same fields as vendor UI after delete) — use the **same** multipart/JSON shape the vendor sends |
| 4 | `GET` → **must be 1** |
| 5 | Save **0** rows (empty table / `[]`) → `GET` **must be 0** (not 1, not 3) |
| 6 | Save **2** new rows → `GET` **must be 2** (not 3, not 5) |

**Fail** if count increases when user reduced rows, or deleted rows reappear.

### Phase 3 — Fix (standard patterns)

Apply **one** of these per endpoint family:

| Fix | When to use |
|-----|-------------|
| **F1 — Batch replace route** | `POST /.../replace` with JSON array + transaction: delete all children for `urnNo`, insert payload |
| **F2 — Replace flag on first row** | Keep per-row POST; `replaceTable=true` on `rowIndex === 0` deletes all siblings before inserts |
| **F3 — Single POST with embedded array** | Same request carries full `units` / `products` / `measures` JSON (preferred for new work) |
| **F4 — Sync secondary collection** | After replace, mirror embedded array to `*_measures` / `*_products` / `*_test_reports` tables |

**Transaction rule:** Delete + insert for a URN must be **atomic** (rollback on failure).

**Document retention:** Follow `existingDocumentIds` / step document patterns from Product Design — do not delete files the vendor did not remove unless replace semantics say so.

### Phase 4 — Regression suite

Add automated API tests (or Postman collection) for every row in **§ Module checklist** below.

---

## Vendor portal map (what the client sends today)

Use this to reproduce exact payloads. Source: `vendor/app/urn-details/[urn]/page.tsx` → `handleSaveRawMaterialsNext` and other save handlers.

### Legend

| Risk | Meaning |
|------|---------|
| 🔴 **HIGH** | Per-row `for` loop → multiple POSTs; **append bug likely** unless server replaces |
| 🟡 **MEDIUM** | Single POST with `units[]` / JSON — replace **expected**; verify server does not merge |
| 🟢 **LOW** | Single parent record or replace already documented |

---

### Raw Materials (15 steps)

| Step | Vendor step id | Save pattern | Endpoint(s) | GET field(s) | Risk |
|------|----------------|--------------|-------------|--------------|------|
| 1 | `hazardous-substances` | Details POST + **loop** product POSTs | `POST /raw-materials-hazardous`, `POST /raw-materials-hazardous-products` | `raw_materials_hazardous`, `raw_materials_hazardous_products`, `raw_materials_hazardous_products_documents` | 🔴 **FIX** → `raw-materials-hazardous-products-replace-backend-prompt.md` |
| 2 | `recycled-content` | Single POST + `units` JSON | `POST /raw-materials-recycled-content` | `raw_materials_recycled_content`, `*_documents` | 🟡 Verify `units` full replace |
| 3 | `regional-materials` | Single POST + `units` | `POST /raw-materials-regional-materials` | `raw_materials_regional_materials` | 🟡 |
| 4 | `rapidly-renewable-materials` | Single POST + `units` | `POST /raw-materials-rapidly-renewable-materials` | `raw_materials_rapidly_renewable_materials` | 🟡 |
| 5 | `green-supply-chain-management` | Single POST (text fields) | `POST /raw-materials-green-supply` (typo alias `green-suply`) | `raw_materials_green_supply` | 🟢 |
| 6 | `formaldehyde-elimination` | **Loop** product POSTs | `POST /raw-materials-elimination-of-formaldehyde` | `raw_materials_elimination_of_formaldehyde` (+ products if separate) | 🔴 Same class as Step 1 |
| 7 | `solar-recovery` | Single POST + `units` | `POST /raw-materials-recovery` | `raw_materials_recovery` | 🟡 |
| 8 | `ozone-gwp-elimination` | File-only POST | `POST /raw-materials-elimination-of-ozone-depleting-global-warming-substances` | `raw_materials_elimination_of_ozone_*`, documents | 🟢 |
| 9 | `flame-retardants-elimination` | Text + files | `POST /raw-materials-elimination-of-prohibited-flame` | `raw_materials_elimination_of_prohibited_flame` | 🟢 |
| 10 | `prohibited-solvents-elimination` | Details POST + **loop** product POSTs | `POST /raw-materials-elimination-of-prohibited-flame-solvents`, `POST /raw-materials-elimination-of-prohibited-flame-solvents-products` | `raw_materials_*_solvents*`, products array | 🔴 Same class as Step 1 |
| 11 | `quarrying-impact-reduction` | **Single POST** + `units` JSON | `POST /raw-materials-reduce-enviromental` / `reduce-environmental` | `raw_materials_reduce_environmental` (or similar) | 🟡 Backend must replace rows from `units` array |
| 12 | `alternative-raw-materials` | `units` POST + details POST | `POST /raw-materials-utilization-manufacturing-units`, `POST /raw-materials-utilization` | `raw_materials_utilization*`, units | 🟡 Two calls — ensure combined snapshot consistent |
| 13 | `raw-mix-optimization` | Single POST + `units` | `POST /raw-materials-optimization-of-raw-mix` | `raw_materials_optimization_of_raw_mix` | 🟡 |
| 14 | `additives` | Single POST + `units` | `POST /raw-materials-additives` | `raw_materials_additives` | 🟡 |
| 15 | `rmc-alternative-materials` | Single POST (field map) | `POST /raw-materials-utilization-rmc` | `raw_materials_utilization_rmc` | 🟢 |

---

### Product Design & Product Performance

| Module | Save pattern | Endpoint | GET fields | Risk | Doc |
|--------|--------------|----------|------------|------|-----|
| Product Design | Single POST; `measuresAndBenefits` JSON | `POST /product-design` | `product_design`, `product_design_measures`, documents | 🔴 Known append bug | `product-design-api-backend-prompt.md` |
| Product Performance | Single POST; `testReports` JSON | `POST /product-performance` | `product_performance`, `product_performance_test_reports`, documents | 🔴 Known append bug | `product-performance-api-backend-prompt.md` |

---

### Manufacturing Process, Waste Management, Life Cycle, Stewardship, Innovation

| Module | Save pattern | Endpoint(s) | Notes | Risk |
|--------|--------------|-------------|-------|------|
| Manufacturing Process | Units payload + delete API | `POST /process-mp-manufacturing-units`, delete by id | Vendor uses batch submit + explicit delete | 🟡 Verify delete + submit = snapshot |
| Waste Management | **Loop** per unit (2 places in page) | `POST /process-waste-management`, `POST /process-wm-manufacturing-units` | Same per-row risk as raw materials | 🔴 Audit |
| Life Cycle Approach | Single POST | `POST /process-life-cycle-approach` | | 🟢 |
| Product Stewardship | Single POST | `POST /process-product-stewardship` | | 🟢 |
| Innovation | Single POST | `POST /process-innovation` | | 🟢 |

---

### Payments, Site visits, Documents (out of scope unless row tables exist)

Skip unless you store **repeatable user-edited rows** per URN on these modules.

---

## Module checklist (sign-off)

Backend owner: tick each row after Phase 2 pass and Phase 3 fix deployed.

### Raw Materials

- [ ] Step 1 — `raw_materials_hazardous_products` replace
- [ ] Step 2 — recycled `units` replace
- [ ] Step 3 — regional `units` replace
- [ ] Step 4 — rapidly renewable `units` replace
- [ ] Step 6 — formaldehyde product rows replace
- [ ] Step 7 — recovery `units` replace
- [ ] Step 10 — prohibited solvents products replace
- [ ] Step 11 — quarrying / reduce environmental rows replace (`raw-materials-reduce-environmental-replace-backend-prompt.md`)
- [ ] Step 12 — utilization units + details consistent snapshot
- [ ] Step 13 — raw mix `units` replace
- [ ] Step 14 — additives `units` replace

### Product Design / Performance

- [ ] `measuresAndBenefits` + `product_design_measures` in sync, replace
- [ ] `testReports` + `product_performance_test_reports` in sync, replace
- [ ] Eco-vision vs supporting document field separation (no mis-bucketed files)

### Manufacturing / Waste

- [ ] `process_mp_manufacturing_units` snapshot after save/delete
- [ ] `process_wm_manufacturing_units` snapshot (no append on unit save loop)

---

## Standard GET contract (all modules)

After any fix, for a given `urnNo` and module:

1. **Child row count** on GET equals **last POST snapshot count** (not cumulative history).
2. **No orphan rows** in secondary collections (`*_products`, `*_measures`, `*_test_reports`).
3. **Empty snapshot** `[]` or zero rows → GET returns **empty array**, not placeholders or upload stubs (unless documented stub flag).
4. **Partial row** allowed: one column filled → row persisted and returned on GET.
5. **Repeat save** unchanged while `urn_status < 4` → **200**, same GET (idempotent).
6. **`urn_status === 4`** → reject edits with review lock message.

---

## Shared implementation template (NestJS pseudocode)

```typescript
async replaceChildrenForUrn(urnNo: string, incoming: ChildRowDto[]) {
  await this.dataSource.transaction(async (manager) => {
    await manager.delete(ChildEntity, { urnNo });
    if (incoming.length === 0) return;
    await manager.insert(
      ChildEntity,
      incoming.map((row) => ({ urnNo, ...row }))
    );
    await this.syncEmbeddedSnapshot(urnNo, incoming);
  });
}
```

For **per-row POST** legacy routes until batch exists:

```typescript
if (dto.replaceTable === true) {
  await this.deleteAllChildrenForUrn(dto.urnNo);
}
await this.insertOneChild(dto);
```

---

## Deliverables (what we expect from backend)

1. **Spreadsheet or table** — every audited endpoint with Pass/Fail and fix version.
2. **PR(s)** — replace semantics per failing family (prefer F1 batch route or F3 single JSON POST).
3. **Migration** (optional) — dedupe orphan rows per URN for production data created by append bug.
4. **Swagger** — document replace behavior; remove “create only” wording.
5. **Tests** — Phase 4 automated tests checked into API repo.

---

## Related vendor docs (per-module detail)

| File | Topic |
|------|--------|
| `raw-materials-hazardous-products-replace-backend-prompt.md` | Step 1 hazardous — detailed payload & acceptance tests |
| `raw-materials-reduce-environmental-replace-backend-prompt.md` | Step 11 quarrying — `units`/`mines` array replace |
| `raw-materials-parity-backend-prompt.md` | Raw materials parity overview |
| `raw-materials-api-backend-prompt.md` | Multipart field names |
| `product-design-api-backend-prompt.md` | Measures replace + documents |
| `product-performance-api-backend-prompt.md` | Test reports replace + documents |
| `vendor-partial-field-save-backend-prompt.md` | Partial column saves |
| `vendor-resave-until-review-backend-prompt.md` | Repeat save until `urn_status === 4` |

---

## Optional vendor follow-up (after API ships)

| API change | Vendor change |
|------------|----------------|
| Batch `.../replace` routes | One POST per step instead of per-row loops |
| `replaceTable` on row 0 | Append fields in `rawMaterials.service.ts` loops |

Coordinate release: **backend replace first**, then vendor can simplify clients.
