# Backend API Change Prompt - Category Filter Sector Multi-Select

Please update Category backend APIs so **Category filter** supports multi-select sectors.

Important: **Category itself remains single-sector** (no schema change required for category sector field).

---

## New Requirement

In Category module:
- Only **listing filter** should allow selecting multiple sectors.
- Filter should return categories that match selected sector values.

---

## Data Model Changes

No category schema change required.

Keep:
- `sector: number`

---

## API Contract Changes

## 1) Add Category (No Change)

### Endpoint
`POST /api/categories` (or existing add endpoint)

### Request payload (unchanged)
- `category_name` (required)
- `category_status`
- `category_raw_material_forms`
- `sector` (required, single number)
- `image` (file, existing behavior)

Example:

```json
{
  "category_name": "Architectural Products",
  "category_status": 1,
  "category_raw_material_forms": "1,3,5",
  "sector": 1
}
```

Validation unchanged.

---

## 2) Edit Category (No Change)

### Endpoint
`PATCH /api/categories/:id` (or existing update endpoint)

Request payload remains single-sector (`sector: number`).

---

## 3) List Categories (Filter Enhancement)

### Endpoint
`GET /api/categories`

### Query params updates (for filtering only)

- Existing:
  - `sector=1` (single select) should continue to work.
- New:
  - `sectors=1,2,4` (multi-select filter input)

Filter behavior for `sectors` (recommended):
- **OR semantics**: return categories where `sector` is in selected IDs.

Query example:

```js
{ sector: { $in: [1, 2, 4] } }
```

If you need AND mode later, add optional:
- `sector_match=all|any` (default `any`)

---

## 4) Category Response Shape (No Change)

Keep current response (`sector` as single value).

---

## 5) Export Categories (Filter Enhancement)

### Endpoint
`GET /api/categories/export`

Support both filter inputs:
- `sector=1` (legacy)
- `sectors=1,2,4` (new)

Export should include rows where single `sector` matches any selected values.

---

## Implementation Plan

1. Keep category schema unchanged.
2. Update list/export endpoints to accept `sectors` query (comma-separated).
3. Parse `sectors` into number array and apply `$in` on existing `sector` field.
4. Keep existing `sector` query support unchanged.

---

## Error Handling Contract

Use consistent response:

```json
{
  "success": false,
  "message": "Validation error message"
}
```

For invalid multi-select query:
- `"sectors query must be comma-separated numeric ids"`

---

## Frontend Expectations

Frontend will send:
- `sector: number` in add/edit (unchanged)
- `sectors=1,2,4` in list/export filters (new)

Please confirm when list/export multi-sector filter support is ready.

