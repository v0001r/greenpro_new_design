# Backend prompt: `POST /raw-materials-reduce-environmental` — accept multiple mine rows (full replace)

Copy this into your NestJS/API codebase. Raw Materials **Step 11 — Reduce Environmental Impact due to Quarrying** (`quarrying-impact-reduction`).

**Cross-module audit:** `vendor/docs/replace-not-append-api-audit-backend-prompt.md`  
**Same bug class as:** `vendor/docs/raw-materials-hazardous-products-replace-backend-prompt.md` (per-row POST → append only)

---

## Problem summary

| Vendor action | Expected after refresh | Actual today |
|---------------|------------------------|--------------|
| User adds **3** mine rows (locations) and saves | `GET` returns **3** records | Often **1** (or count grows on every save) |
| User deletes rows in UI, saves **1** mine | `GET` returns **1** | Old mines still present |

**Root cause:** Swagger describes **`units` / `mines` arrays that replace all rows for the URN**, but implementation likely treats each `POST` as **insert one flat row** (`location`, `enhancementOfMinesLife`, …) without deleting removed siblings.

---

## Swagger contract (target behavior)

From your OpenAPI text:

> Accepts multipart or JSON. **`units` / `mines` arrays replace rows for the URN**, flat `location` (or `locations`) is used when arrays are empty.

Implement that contract literally:

- **Multiple mines** = **one save** sends an **array**; server **replaces** all quarrying rows for `urnNo`.
- **Single flat fields** = legacy / one mine only when arrays omitted.

---

## How the vendor portal sends data today

**File:** `vendor/services/rawMaterials.service.ts` → `submitReduceEnvironmental()`  
**UI:** `vendor/app/urn-details/[urn]/page.tsx` → `handleSaveRawMaterialsNext` when `currentForm.id === 'quarrying-impact-reduction'`

### Current client behavior (important)

The vendor sends **one `POST`** with **`units` as a JSON string** (full snapshot). Legacy per-row flat multipart is no longer used from the portal.

```http
POST /raw-materials-reduce-environmental
Content-Type: multipart/form-data

urnNo=URN-20260520013725
location=Mine A
enhancementOfMinesLife=...
topsoilConservation=...
waterTableManagement=...
restorationOfSpentMines=...
greenBeltDevelopmentAndBioDiversity=...
```

- New uploads: `reduceEnvironmentalFile` (repeatable) attached only on **`i === 0`** (first row).
- Fallback URL typo: client may try `POST /raw-materials-reduce-enviromental` first, then `POST /raw-materials-reduce-environmental`.

The API must **parse `units` (or `mines`) and replace all rows** for `urnNo`. Option 2 (`replaceTable` per-row) is only for non-portal clients.

---

## Required server behavior

### Option 1 (preferred): `units` / `mines` JSON — full replace (matches Swagger)

**Endpoint:** `POST /raw-materials-reduce-environmental` (keep alias `POST /raw-materials-reduce-enviromental` if needed)

**Content-Type:** `multipart/form-data` or `application/json`

| Field | Type | Required | Description |
|--------|------|----------|-------------|
| `urnNo` | string | Yes | URN |
| `units` | string (JSON array) | No* | **Authoritative list** — see shape below |
| `mines` | string (JSON array) | No | Alias for `units` (some vendor builds) |
| `reduceEnvironmentalFile` | file (repeat) | No | Supporting docs (max per existing rules) |
| `existingDocumentIds` | string (JSON array) | No | Retain uploaded docs on resave |

\*When the vendor sends `units` / `mines`, that array is the **full snapshot** (may be `[]` to clear all mines).

**`units` / `mines` JSON shape (one object per mine / manufacturing unit row):**

```json
[
  {
    "location": "Mine North",
    "enhancementOfMinesLife": "Measure A",
    "topsoilConservation": "Measure B",
    "waterTableManagement": "Measure C",
    "restorationOfSpentMines": "Measure D",
    "greenBeltDevelopmentAndBioDiversity": "Measure E"
  },
  {
    "location": "Mine South",
    "enhancementOfMinesLife": "",
    "topsoilConservation": "Topsoil plan only",
    "waterTableManagement": "",
    "restorationOfSpentMines": "",
    "greenBeltDevelopmentAndBioDiversity": ""
  }
]
```

**Partial row:** Accept a row when **any** of the six text fields is non-empty (same as other raw-material steps).

**Server logic (transaction per `urnNo`):**

1. Parse `units` or `mines` (if both sent, prefer `units`).
2. **Delete** (or soft-delete) **all** existing reduce-environmental rows for this `urnNo` not represented in the new list — or delete all then insert (same outcome).
3. **Insert** one DB row per array element.
4. Store files on `raw_materials_reduce_environmental_documents` / `raw_materials_reduce_enviromental_documents` (support **both** spellings on GET).
5. If `units`/`mines` is `[]` and flat fields are empty → **zero** mine rows on GET (documents may still exist if `existingDocumentIds` / new files say so).

**GET `GET /products/details/{urnNo}` must return:**

```json
{
  "raw_materials_reduce_environmental": [
    {
      "_id": "...",
      "urnNo": "URN-20260520013725",
      "location": "Mine North",
      "enhancementOfMinesLife": "Measure A",
      "topsoilConservation": "Measure B",
      "waterTableManagement": "Measure C",
      "restorationOfSpentMines": "Measure D",
      "greenBeltDevelopmentAndBioDiversity": "Measure E"
    },
    {
      "_id": "...",
      "location": "Mine South",
      "enhancementOfMinesLife": "",
      "topsoilConservation": "Topsoil plan only",
      ...
    }
  ],
  "raw_materials_reduce_environmental_documents": [ ... ]
}
```

Also expose the same array under legacy key `raw_materials_reduce_enviromental` if older clients still read it.

**Length rule:** `raw_materials_reduce_environmental.length` === length of last `units`/`mines` POST (not cumulative).

---

### Option 2: Legacy per-row multipart (until vendor sends `units`)

If you keep one HTTP call per mine row, add:

| Field | When | Server action |
|--------|------|----------------|
| `replaceTable` | `true` on **first** row only (`rowIndex === 0`) | Delete **all** reduce-environmental rows for `urnNo` before insert |
| `rowIndex` | `0 … totalRows-1` | Optional logging |
| `totalRows` | count of rows in this save | Optional |

Without `replaceTable` on row 0, **every save appends** — this is the current production bug.

---

### Flat single-row fields (legacy)

When **`units` / `mines` absent** and flat fields present:

| Field |
|--------|
| `location` |
| `locations` (alias) |
| `enhancementOfMinesLife` |
| `topsoilConservation` |
| `waterTableManagement` |
| `restorationOfSpentMines` |
| `greenBeltDevelopmentAndBioDiversity` |

Treat as **one mine row** only if you do not also receive `units`/`mines`. Do **not** merge flat POSTs with prior rows unless `replaceTable` is used.

---

## Anti-patterns

| Wrong | Correct |
|-------|---------|
| Each `POST` → new row, never delete | Replace snapshot for URN |
| Swagger documents `units[]` but handler ignores it | Parse `units`/`mines` and replace |
| GET returns 1 row after vendor saved 3 | GET returns 3 |
| Only `raw_materials_reduce_enviromental` OR only `raw_materials_reduce_environmental` out of sync | Same array on both keys or one canonical + alias |
| Reject second mine because “location already exists” | Multiple locations per URN allowed |

---

## Acceptance tests

### Multiple rows (array — primary)

- [ ] POST `units` with **3** objects → GET `raw_materials_reduce_environmental.length === 3`.
- [ ] POST `units` with **1** object after DB had 3 → GET length === **1**.
- [ ] POST `units: []` → GET length === **0** (mines cleared).
- [ ] Row with only `topsoilConservation` set → **200**, returned on GET.

### Per-row legacy (if still supported)

- [ ] 3 sequential POSTs with `replaceTable=true` on first → GET length === 3.
- [ ] 3 POSTs without replace → **fail test** (documents append bug) — fix before release.

### Documents

- [ ] Files on first save appear under `*_reduce_environmental_documents` / `*_reduce_enviromental_documents`.
- [ ] Resave with `existingDocumentIds` retains listed docs.

### Vendor integration check

After API fix, vendor can either:

- Keep per-row loop **if** `replaceTable` on row 0 is implemented, **or**
- Switch to **one POST** with `form.append('units', JSON.stringify(minesArray))` (recommended; matches Swagger).

---

## Example multipart (Option 1 — recommended vendor follow-up)

```http
POST /raw-materials-reduce-environmental
Content-Type: multipart/form-data

urnNo=URN-20260520013725
units=[{"location":"Mine A","enhancementOfMinesLife":"a",...},{"location":"Mine B",...}]
reduceEnvironmentalFile=<file1>
reduceEnvironmentalFile=<file2>
```

---

## Swagger updates

1. Document **`units`** and **`mines`** as JSON **string** (multipart) or JSON body field with **full replace** semantics.
2. Document **`replaceTable`** if legacy per-row POST remains supported.
3. Clarify: **multiple locations per URN** are expected.
4. List GET keys: `raw_materials_reduce_environmental` **array**, plus documents array.
5. Note typo route: `raw-materials-reduce-enviromental` → same handler as `reduce-environmental`.

---

## Related docs

| File | Topic |
|------|--------|
| `replace-not-append-api-audit-backend-prompt.md` | All modules |
| `raw-materials-hazardous-products-replace-backend-prompt.md` | Step 1 per-row products |
| `raw-materials-parity-backend-prompt.md` | Raw materials overview |
| `vendor/RAW_MATERIALS_STEP11_DOCUMENT_DELETE_BACKEND_PROMPT.md` | Document delete keys / spelling |
