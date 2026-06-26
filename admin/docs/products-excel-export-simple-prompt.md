# Simple Backend Prompt: Products Excel Export

Please implement product export in the same simple style used in other modules.

## Endpoint

Use this endpoint:

- `POST /api/admin/products/export`

## Request Body

Use the same filters as listing API (no extra fields like `format` or `includeSheets`):

```json
{
  "status": [0, 1],
  "product_type": 0,
  "categoryId": "",
  "manufacturerId": "",
  "search": "",
  "page": 1,
  "limit": 10,
  "sortBy": "createdAt"
}
```

## Response

Return a direct file download response (Excel), similar to other module exports.

- Content-Type: Excel file
- Content-Disposition: attachment filename

## Mandatory Export Columns

Please make sure EOI number is exported correctly per row.

Columns required:

1. URN No (`urnNo`)
2. EOI No (`eoiNo`)  <-- important
3. Product Name (`productName`)
4. Category Name (`categoryName`)
5. Manufacturer Name (`manufacturerName`)
6. Product Status Label (`statusLabel`)
7. Created Date (`createdDate`)

## Important

- Do not group multiple EOIs into one row.
- Export one row per EOI record.
- `eoiNo` must come from each EOI item directly (not from URN-level object).
- Keep sorting same as listing when `sortBy` is passed.

