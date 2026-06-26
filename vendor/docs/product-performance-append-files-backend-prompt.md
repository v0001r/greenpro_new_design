# Product Performance — vendor + API (summary)

Full backend spec: **`product-performance-api-backend-prompt.md`**

## Vendor behavior (aligned with Product Design)

| Action | Behavior |
|--------|----------|
| Test report table | Full snapshot sent as `testReports` JSON (form only — deletions included) |
| New files | Only dropzone blobs in `files` (max 20 per save) |
| Existing files | Kept via `existingDocumentIds`; not re-downloaded in browser |
| Load after GET | Prefer `product_performance.testReports`; avoid orphan `product_performance_test_reports` rows |

## API must implement

1. **`testReports`** — replace all rows for URN (not merge).
2. **`existingDocumentIds`** — retain listed docs when no new `files`.
3. **`files`** — append new performance documents (or documented replace policy).
4. **GET** — `testReports` and `product_performance_test_reports` stay in sync.
