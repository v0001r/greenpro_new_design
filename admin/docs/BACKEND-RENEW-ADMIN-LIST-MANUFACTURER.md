# Backend prompt: `GET /renew/admin/renew-list` — include manufacturer name

**Symptom:** Admin **Products → Renew Products** shows **"Unknown Manufacturer"** for every group.

**Cause:** The admin UI reads manufacturer from each list row. If the API omits `manufacturer_name` / `manufacturerName` (and nested `manufacturer` / `vendor`), the frontend falls back to `"Unknown Manufacturer"`.

---

## Required response shapes (pick one)

### Option A — Manufacturer-grouped (preferred, same as un-certified list)

```json
{
  "success": true,
  "data": [
    {
      "manufacturer_id": "507f1f77bcf86cd799439011",
      "manufacturer_name": "prabha vendor",
      "total_urns": 1,
      "total_eois": 1,
      "urns": [
        {
          "urnNo": "URN-20260528142848",
          "createdDate": "2026-05-28T00:00:00.000Z",
          "urnStatus": 14,
          "totalEoi": 1,
          "eois": [
            {
              "_id": "...",
              "eoiNo": "EOI-...",
              "productName": "...",
              "productStatus": 2,
              "manufacturerName": "prabha vendor",
              "categoryName": "Steel TMT Bars"
            }
          ]
        }
      ]
    }
  ],
  "total": 1
}
```

### Option B — Flat product rows (each row must include manufacturer)

On **every** product/EOI row in `data[]`, include at least one of:

| Field | Example |
|-------|---------|
| `manufacturer_name` | `"prabha vendor"` |
| `manufacturerName` | `"prabha vendor"` |
| `manufacturer` | `{ "manufacturerName": "prabha vendor", "_id": "..." }` |
| `vendor` | `{ "companyName": "prabha vendor" }` |
| `companyName` | `"prabha vendor"` |

Also include `manufacturer_id` / `manufacturerId` when available so rows group under one manufacturer.

---

## Join rule

When building the renew list, **join** product → manufacturer (or vendor user → company name) the same way as:

- `GET /renew/admin/details/:urnNo` → `manufacturer.manufacturerName`
- Vendor renew quick view → `manufacturerName` on details

Do not return renew-eligible products without resolving the manufacturer display name.

---

## Acceptance

- [ ] `GET /renew/admin/renew-list` returns real manufacturer names (not empty).
- [ ] Admin UI shows manufacturer name instead of **Unknown Manufacturer** for test URN `URN-20260528142848`.
- [ ] Rejected products (`productStatus === 3`) still excluded per `BACKEND-RENEW-EXCLUDE-REJECTED-PRODUCTS.md`.
