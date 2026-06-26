# Backend prompt: Renew Product Performance — `eoiNo` should be optional when `urnNo` is sent

## Problem

`POST /renew/process-product-performance` returns **400** with `"eoiNo is required"` even though the vendor UI is URN-scoped (`/renew-process/{urnNo}/product-performance`) and already sends `urnNo`.

Uncertified `POST /product-performance` does **not** require top-level `eoiNo` in the vendor contract — only `urnNo`.

## Expected behavior

1. **`urnNo` is sufficient** to load all products on the URN and persist performance data at URN level (same as uncertified flow).
2. If `eoiNo` is sent (vendor now forwards it from quick-view for compatibility), treat it as **optional** — validate it belongs to `urnNo`, do not require it when `urnNo` is present.
3. If `testReports[]` includes `eoiNo` per row, use it to attach rows to the correct product when multiple EOIs exist; otherwise map by `productName` or apply to all products on the URN.

## Frontend (already updated)

Vendor/admin renew tabs now send:

- `urnNo` (required)
- `renewalCycleId` (from active renewal cycle on quick-view — **required for renew storage** if data is scoped per cycle)
- `eoiNo` (top-level, from quick-view primary product)
- `testReports` / `test_reports` JSON with optional `eoiNo` per row when product name matches quick-view

## GET response shape

Return saved rows so the UI can reload after save:

```json
{
  "success": true,
  "data": {
    "testReports": [ { "productName": "...", "testReportFileName": "..." } ],
    "product_performance": {
      "testReports": [ { "productName": "...", "testReportFileName": "..." } ]
    }
  }
}
```

Either top-level `testReports` or nested `product_performance.testReports` is fine.

Prefer removing the mandatory `eoiNo` validator on the renew controller so future clients are not blocked.
