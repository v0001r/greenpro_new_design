# Renewal process — unit test report

**Generated:** 2026-06-04  
**Command (admin):** `npx vitest run lib/renew lib/processManufacturingAggregate.test.ts`  
**Command (vendor):** `npx vitest run lib/renew` (shared renewal logic / parity)

## Summary

| Suite | Test files | Tests | Passed | Failed | Duration |
|-------|------------|-------|--------|--------|----------|
| **Admin** | 5 | 33 | **33** | 0 | ~0.8s |
| **Vendor** (renew lib) | 5 | 31 | **31** | 0 | ~0.6s |
| **Total** | 10 | **64** | **64** | **0** | ~1.4s |

**Result: All renewal-related unit tests passed.**

---

## Admin — test cases by module

### 1. `lib/renew/payments.test.ts` (2) — Payment cycle scoping

| ID | Test case | Status |
|----|-----------|--------|
| PAY-01 | Returns renew payment only when `renewalCycleId` matches active cycle | PASS |
| PAY-02 | Returns `null` when legacy payment row has no `renewalCycleId` (no bleed from prior cycle) | PASS |

### 2. `lib/renew/renewCycleContext.test.ts` (4) — Active cycle & workflow status

| ID | Test case | Status |
|----|-----------|--------|
| CYC-01 | Prefers `renewContext.renewalCycleId` when `activeRenewalCycle` is completed but context points to new cycle | PASS |
| CYC-02 | Uses open / in-progress active cycle id | PASS |
| CYC-03 | Maps global `urn_status` 11 → payment pending (12) when cycle is `in_progress` | PASS |
| CYC-04 | Detects open cycle status strings (`in_progress`, `completed`, etc.) | PASS |

### 3. `lib/renew/renewProcessBundles.test.ts` (3) — Manufacturing / certified plants

| ID | Test case | Status |
|----|-----------|--------|
| BND-01 | No duplicate MP units when `process_mp` and `process_renew` carry same plant | PASS |
| BND-02 | Uses first certified source only for MP units (vendor-aligned) | PASS |
| BND-03 | Excludes manufacturing units from rejected EOIs | PASS |

### 4. `lib/renew/productDiscontinue.test.ts` (14) — Product discontinue tab

| ID | Test case | Status |
|----|-----------|--------|
| DIS-01 | `resolveToggleTargetStatus`: certified (2) ↔ discontinued (4) | PASS |
| DIS-02 | Rejects toggle for pending / submitted / rejected (0, 1, 3) | PASS |
| DIS-03 | Toggle editable only for status 2 and 4 | PASS |
| DIS-04 | Switch checked only when status is certified (2) | PASS |
| DIS-05 | `parseProductDiscontinueListResponse` maps API rows | PASS |
| DIS-06 | `mapApiProductToDiscontinueRow` returns null without id | PASS |
| DIS-07 | `applyToggleSuccessToRows` updates matching product | PASS |
| DIS-08 | `applyBulkReactivateToRows` sets status 2 for selected ids | PASS |
| DIS-09 | `getEditableDiscontinueProductIds` and select-all helper | PASS |
| DIS-10 | Documents non-editable status codes | PASS |
| DIS-11 | UI contract: cancel keeps prior switch state | PASS |
| DIS-12 | UI contract: success path applies new status | PASS |
| DIS-13 | UI contract: failure path does not mutate without apply | PASS |

### 5. `lib/processManufacturingAggregate.test.ts` (11) — Manufacturing / waste dedupe (renew tabs)

| ID | Test case | Status |
|----|-----------|--------|
| MFG-01 | Dedupes WM units repeated with different Mongo `_id` per product row | PASS |
| MFG-02 | Stable unit dedupe key (no array index in key) | PASS |
| MFG-03 | Merges duplicate `unit1` when WM year fields differ across rows | PASS |
| MFG-04 | Dedupes units from repeated `product_details_list` rows | PASS |
| MFG-05 | Keeps latest unit when vendor resubmit creates new `processMpManufacturingUnitId` | PASS |
| MFG-06 | Keeps two units when plant names differ | PASS |
| MFG-07 | Keeps multiple distinct files in same manufacturing subsection | PASS |
| MFG-08 | Dedupes identical manufacturing document rows across list copies | PASS |
| MFG-09 | Picks latest `process_manufacturing` header | PASS |
| MFG-10 | `isRenewableEnergyUtilizationYes` matches vendor | PASS |
| MFG-11 | Recognizes both manufacturing document subsections | PASS |

---

## Vendor — renew lib tests (parity / performance)

| Module | Tests | Status | Notes |
|--------|-------|--------|-------|
| `renewDetailsShape` | 3 | PASS | Plant rows for renew details API |
| `renewQuickViewProducts` | 5 | PASS | Quick view product list / EOI |
| `renewProductPerformancePayload` | 11 | PASS | GET/POST performance payload shapes |
| `renewProductPerformanceHydration` | 8 | PASS | Includes documented **backend bug** scenarios (frontend guards) |
| `renewableEnergyUtilization` | 4 | PASS | MP renewable yes/no mapping |

---

## Coverage map (renewal process areas)

| Process area | Admin unit tests | E2E / manual |
|--------------|------------------|--------------|
| Quick view — cycle id / status | CYC-* | Manual + API |
| Quick view — certified plants / rejected EOI filter | BND-03 | Manual |
| Payment — cycle-scoped row | PAY-* | Backend + manual |
| Payment — fee create / approve | — | Manual / integration |
| Product performance | Vendor payload/hydration | Manual |
| Manufacturing process | BND-*, MFG-* | Manual |
| Waste management | MFG-01, MFG-03 | Manual |
| Innovation | — | Manual |
| Product discontinue | DIS-* | Manual |
| Test validity / new cycle | — | `BACKEND-RENEW-TEST-VALIDITY-DATE.md` |
| Admin comments / final review | — | `BACKEND-RENEW-ADMIN-PROCESS-REVIEW.md` |
| API URL / routing | — | `FRONTEND-RENEW-QUICK-VIEW-API-URL.md` |

---

## Gaps (not covered by unit tests today)

- React components (`RenewQuickViewTab`, `RenewPaymentTab`, shells) — no component tests
- `RenewalContext` / `getAdminRenewQuickView` HTTP — no mocked API integration tests in admin
- `renewTestValidity.service` / `renewUrnStatus.service` — no unit tests
- `renewAdminApiUrls` / `resolveRenewApiUrl` — no unit tests
- Playwright E2E renew flow — not in this run

---

## Re-run commands

```bash
# Admin renewal unit tests
cd admin
npx vitest run lib/renew lib/processManufacturingAggregate.test.ts --reporter=verbose

# Vendor renew lib (optional parity)
cd vendor
npx vitest run lib/renew --reporter=verbose
```
