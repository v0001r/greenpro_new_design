# Renew process — why tabs feel slow (and what we did)

## Why CMS feels fast, renew feels slow (15s+)

| CMS (articles, banners, etc.) | Renew process (vendor/admin) |
|--------------------------------|------------------------------|
| Usually **one** list or record API | **Many** APIs per URN |
| Small JSON payloads | Large `GET /renew/details` + quick-view |
| No per-tab enrichment | Was: **4 extra section GETs** on every details load |
| Page renders when one call returns | Shell waited for **details + quick-view + enrichment** |

## What the renew shell was doing (before)

On **every** tab navigation (shared `RenewalProvider`):

1. `GET /renew/details/{urn}` (or admin variant)
2. `enrich*RenewUrnDetails` — up to **4 parallel** calls if details omit joined data:
   - `GET /renew/process-product-performance/{urn}`
   - `GET /renew/process-manufacturing/{urn}`
   - `GET /renew/process-waste-management/{urn}`
   - `GET /renew/process-innovation/{urn}`
3. `GET /renew/.../quick-view/{urn}` (often **after** details — sequential on vendor)
4. Each tab may call **another** section GET on mount (e.g. manufacturing + MP units list)
5. Quick View also loads **activity logs**
6. Admin adds **urn-tab-review** + **process-comments** on review screens

So wall-clock time ≈ slowest backend call × **waterfall**, often **5–7 round trips** before the shell stops showing “Loading…”.

## What we changed (frontend)

1. **Shell waits on details only** — uncertified has no second “quick-view” GET; renew quick-view loads in the background.
2. **Skip enrichment when join is present** — `shouldEnrichRenewDetails()` detects `product_performance`, `process_manufacturing`, etc. on `data[0]` and avoids 4 extra section GETs after backend join.
3. **Tabs use details first** — e.g. Product Performance no longer calls section GET when details already include the perf block.
4. **`get*RenewUrnDetails(..., { enrich: false })`** by default on load.

## Long-term fix (backend — best)

Return full joined `process_renew_*` + documents on **one** `GET /renew/details` / `GET /renew/admin/details` (same as uncertified `GET /products/details`). Then frontend can drop enrichment entirely.

See: `renew-urn-details-join-backend-prompt.md`, `BACKEND-RENEW-URN-DETAILS-AND-PERFORMANCE.md`.
