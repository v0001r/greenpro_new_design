# Backend prompt: Fix `POST /raw-materials-hazardous` (Step 1 — hazardous details)

Copy into your NestJS/API task. The **vendor portal** calls this when the vendor saves **Raw Materials → Step 1 (Elimination of Hazardous Substances)** and fills the **“Provide the details of the test carried out”** textarea.

**Vendor client:** `vendor/services/rawMaterials.service.ts` → `submitHazardousDetails()`  
**UI:** `vendor/app/urn-details/[urn]/page.tsx` → `handleSaveRawMaterialsNext` (step `hazardous-substances`)

---

## Symptom (production)

**Request:** `POST /raw-materials-hazardous`  
**Content-Type:** `multipart/form-data`

| Field | Example value (from vendor) |
|--------|-----------------------------|
| `urnNo` | `URN-20260520013725` |
| `eoiNo` | `GPPMI003014` |
| `details` | User text (e.g. test description) |

**Response:** `400 Bad Request`

```json
{
  "success": false,
  "error": "Bad Request",
  "message": "urnNo must be shorter than or equal to 20 characters; urnNo should not be empty; urnNo must be a string"
}
```

Vendor Network tab shows the payload **is sent**; failure is **server-side validation / parsing**, not missing frontend data.

---

## Root causes to fix (check all)

### 1) Multipart body not bound (most likely)

If the controller uses `@Body()` on a DTO **without** parsing `multipart/form-data` fields, Nest may receive `urnNo` as `undefined` or a non-string. class-validator then reports **all** of:

- `urnNo should not be empty`
- `urnNo must be a string`
- `urnNo must be shorter than or equal to 20 characters`

**Fix:**

- Use the same multipart pattern as working endpoints, e.g. `POST /product-design`, `POST /raw-materials-hazardous-products`, `POST /raw-materials-recycled-content`.
- Ensure `urnNo`, `eoiNo`, and `details` are read as **strings** from FormData (not JSON body).
- Example pattern:

```typescript
@Post()
@UseInterceptors(AnyFilesInterceptor()) // or no files, FileInterceptor with zero files
async create(@Body() dto: CreateRawMaterialsHazardousDto) { ... }
```

- If you use a global validation pipe, confirm it runs **after** multipart fields are merged into the DTO.
- Log received `body` once in dev to confirm `urnNo` is a string.

### 2) `urnNo` max length too small / inconsistent

Vendor URNs look like: `URN-20260520013725` (**18 characters** in this example; format may grow).

If any DTO has:

```typescript
@MaxLength(20)
urnNo: string;
```

that is **fragile** (future formats or typos can exceed 20). Other modules already accept longer URNs on:

- `POST /product-design`
- `POST /product-performance`
- `GET /products/details/:urnNo`
- `POST /payments`

**Fix:** Align **all** raw-materials DTOs (hazardous, hazardous-products, recycled-content, etc.):

```typescript
@IsString()
@IsNotEmpty()
@MaxLength(64) // or match product_design / payments DTO exactly
urnNo: string;
```

Remove `@MaxLength(20)` unless the **database column** is truly `varchar(20)` — if so, **migrate the column** to `varchar(64)` and update Swagger; do not reject valid vendor URNs.

### 3) Wrong field name for details

Vendor sends: **`details`** (form field).

Confirm the entity/DTO property is `details`, not `hazardousDetails`, `testDetails`, or `description`. If the API expects another name, either:

- Accept `details` (preferred — matches vendor), or  
- Document the correct name and we will change the vendor client.

### 4) `eoiNo` validation

Vendor sends `eoiNo` when available. It should be **optional** (`@IsOptional()`), string, reasonable max length (e.g. 32).

---

## Expected API contract (after fix)

### `POST /raw-materials-hazardous`

| Field | Type | Required | Notes |
|--------|------|----------|--------|
| `urnNo` | string | Yes | Full URN from vendor route, e.g. `URN-20260520013725` |
| `eoiNo` | string | No | From product/EOI context |
| `details` | string | No* | Textarea content; vendor requires ≥1 field on step (details **or** products **or** files) |

\*Can be empty string if products/files are saved via other endpoints in the same session; for this endpoint alone, allow empty `details` if your flow splits saves.

**Success response:**

```json
{
  "success": true,
  "message": "Hazardous details saved successfully",
  "data": {
    "urnNo": "URN-20260520013725",
    "details": "..."
  }
}
```

### `GET /raw-materials-hazardous/:urnNo` (or via `GET /products/details/:urnNo`)

Return saved details so vendor can reload the textarea.

**Current API shape (array — vendor now supports this):**

```json
{
  "raw_materials_hazardous": [
    {
      "urnNo": "URN-20260520013725",
      "eoiNo": "GPPMI003014",
      "details": "saved text",
      "rawMaterialsHazardousId": 1
    }
  ]
}
```

**Alternative (object — also supported):**

```json
{
  "raw_materials_hazardous": {
    "urnNo": "URN-20260520013725",
    "details": "saved text"
  }
}
```

Vendor reads: `extractHazardousDetailsFromUrn(urnData)` — first array element or object `.details`.

---

## Related endpoint (same step)

Step 1 also uses:

**`POST /raw-materials-hazardous-products`** — product rows + `productsTestReportFile` uploads.

Apply the **same `urnNo` length and multipart rules** there. If hazardous-products works but hazardous does not, diff the two controllers/DTOs and make them consistent.

---

## Acceptance tests

- [ ] `POST /raw-materials-hazardous` with FormData `urnNo=URN-20260520013725`, `eoiNo=GPPMI003014`, `details=test` → **200**, not 400.
- [ ] Same request with `details` only (minimal) → **200**.
- [ ] `urnNo` with 18–30 characters (all real vendor formats) → **200**.
- [ ] `GET /products/details/URN-20260520013725` includes `raw_materials_hazardous.details` after save.
- [ ] Swagger documents `multipart/form-data` fields `urnNo`, `eoiNo`, `details` (not JSON-only body).
- [ ] Compare with `POST /raw-materials-recycled-content` — same `urnNo` must not fail on one module and pass on another.

---

## Optional: duplicate POST

Vendor may show **two** `raw-materials-hazardous` calls in DevTools (React Strict Mode / double click). Backend should tolerate duplicate saves (upsert by `urnNo`) or return 200 idempotently with the same stored `details`.

---

## Vendor reference (no backend change needed if API fixed)

```typescript
// vendor/services/rawMaterials.service.ts
submitHazardousDetails: async (dto) => {
  const form = new FormData();
  form.append('urnNo', dto.urnNo);
  if (dto.eoiNo) form.append('eoiNo', dto.eoiNo);
  form.append('details', dto.details);
  return api.post('/raw-materials-hazardous', form, { headers: { 'Content-Type': 'multipart/form-data' } });
};
```

Related docs:

- `vendor/docs/raw-materials-remove-backend-validation-prompt.md`
- `vendor/docs/raw-materials-api-backend-prompt.md`
