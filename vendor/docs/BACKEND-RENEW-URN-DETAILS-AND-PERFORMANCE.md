# Backend implementation spec (vendor + admin)

**Use this file with the backend/API team.**

The full definitive prompt lives here (single source of truth):

**[`../admin/docs/BACKEND-RENEW-URN-DETAILS-AND-PERFORMANCE.md`](../admin/docs/BACKEND-RENEW-URN-DETAILS-AND-PERFORMANCE.md)**

## Quick reference

| Portal | Details GET (join all renew tables on URN click) |
|--------|---------------------------------------------------|
| Vendor | `GET /renew/details/:urnNo?renewalCycleId=` |
| Admin | `GET /renew/admin/details/:urnNo?renewalCycleId=` |

| Portal | Product performance save / section GET |
|--------|--------------------------------------|
| Both | `POST /renew/process-product-performance` |
| Both | `GET /renew/process-product-performance/:urnNo?renewalCycleId=` |

**Required on details GET:** `data[0].product_performance.testReports[]` must match Mongo `process_renew_product_performance.testReports[]` for the active cycle.

Copy the admin doc into your backend ticket or wiki unchanged.
