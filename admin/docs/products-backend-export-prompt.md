# Backend Prompt: Scalable Products Export API (Admin)

Please implement a robust export flow for Admin Products that supports large datasets (10k+ records) and reuses existing filters from:

- `POST /api/admin/products/list`

Current list endpoint already supports (request body):

```json
{
  "status": [0, 1],
  "product_type": 0,
  "categoryId": "",
  "manufacturerId": "",
  "from": "",
  "to": "",
  "search": "",
  "page": 1,
  "limit": 10,
  "sortBy": "createdDate",
  "order": "desc"
}
```

---

## Goal

Build backend export APIs that:

1. Use the same filters as products listing.
2. Export complete filtered dataset (not current page only).
3. Handle very large volume safely (10k+ rows).
4. Support export formats:
   - `xlsx` (preferred)
   - `csv` (optional)
5. Return downloadable file URL.

---

## Recommended API Design

### Option A (Recommended for scale): Async job export

#### 1) Create export job

`POST /api/admin/products/export`

Request body:

```json
{
  "status": [0, 1],
  "product_type": 0,
  "categoryId": "",
  "manufacturerId": "",
  "from": "",
  "to": "",
  "search": "",
  "sortBy": "createdDate",
  "order": "desc",
  "format": "xlsx",
  "includeSheets": ["urn_summary", "eoi_details"]
}
```

Response:

```json
{
  "success": true,
  "message": "Export job queued",
  "data": {
    "jobId": "exp_123456",
    "status": "queued"
  }
}
```

#### 2) Get export job status

`GET /api/admin/products/export/:jobId`

Response while processing:

```json
{
  "success": true,
  "data": {
    "jobId": "exp_123456",
    "status": "processing",
    "progress": 62
  }
}
```

Response when done:

```json
{
  "success": true,
  "data": {
    "jobId": "exp_123456",
    "status": "completed",
    "fileUrl": "https://.../exports/products-exp_123456.xlsx",
    "fileName": "products_export_2026-04-09.xlsx",
    "expiresAt": "2026-04-10T08:00:00.000Z"
  }
}
```

Response on failure:

```json
{
  "success": false,
  "message": "Export failed due to ...",
  "data": {
    "jobId": "exp_123456",
    "status": "failed"
  }
}
```

---

### Option B (quick fallback): Synchronous export download

`POST /api/admin/products/export/download`

- Uses same filters
- Streams file directly as attachment
- Suitable only for small/medium dataset

---

## Data Shape Required in Export

Use grouped URN structure (same as current UI response), and export:

### Sheet 1: `URN Summary`

Columns:
- S.No
- URN
- Created Date
- URN Status
- Total EOI

### Sheet 2: `EOI Details`

Columns:
- URN
- EOI Number
- Product ID
- Product Name
- Category Name
- Manufacturer Name
- Product Status
- Status Label
- Created Date

---

## Query/Performance Requirements

1. Reuse list filters exactly (status, product_type, categoryId, manufacturerId, date range, search, sorting).
2. Index suggestions:
   - `urnNo`
   - `createdDate`
   - `productStatus`
   - `manufacturerId`
   - `categoryId`
   - text-like search fields used by filter
3. Process rows in batches/streaming (avoid loading all rows into memory).
4. Apply server-side row limits/safeguards and rate limits per user.
5. Store generated files in object storage (S3/GCS/local public storage) with TTL cleanup.

---

## Security & Audit

1. Admin auth required.
2. Record audit log:
   - userId
   - filters used
   - format
   - file row count
   - createdAt
3. Signed URL or protected download endpoint.

---

## Frontend Compatibility Notes

Frontend currently has Export button in:
- `app/dashboard/products/un-certified/page.tsx`

Frontend can:
1. Call `POST /api/admin/products/export` with current filters.
2. Poll `GET /api/admin/products/export/:jobId`.
3. Download from `fileUrl` when completed.

Please keep response shape consistent:

```json
{
  "success": true,
  "message": "string",
  "data": {}
}
```

