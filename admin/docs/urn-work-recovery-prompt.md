# URN Workflow Recovery Notes (No-Loss Backup)

This document captures the recent URN/admin workflow changes so you can recreate them with one prompt if local changes are lost.

## Scope Implemented

### 1) Un-certified URN Process page (`UrnProcessDetail`)

File: `components/products/uncertified/UrnProcessDetail.tsx`

- Added **status-driven Quick View action panel** behavior:
  - `urnStatus = 0` -> `Approve` / `Reject`
  - `urnStatus = 4` -> `Resend to Vendor` / `Submit for Final Review`
  - `urnStatus = 6` -> `Assign Certification Fees`
  - `urnStatus = 8` -> `Approve Certification Fee` (redirects to Payment tab, no popup)
  - other statuses -> status text only
- Removed header-level `Reject` and `Approve URN` buttons (kept `Download All`).
- Updated URN status patch payload to backend DTO:
  - `updateStatusType` is string (`"urn_status"` or `"product_status"`)
- Added strict status transition calls:
  - resend -> status `5`
  - submit final review -> status `6`
  - assign certification stage -> status `7`
- Added confirmation popups (SweetAlert2) for URN status-changing actions, and success popup.
- Fixed error handling in `toastPatchUrnError` to support non-string backend `message` values.

### 2) Payment tab behavior

File: `components/products/uncertified/UrnProcessDetail.tsx`

- Payment cards are dynamic from API payload (`payments`).
- Registration and certification cards shown conditionally based on available payment type.
- Payment status badges and approve/reject actions from `paymentStatus`.
- **Certification assignment form** added in Payment tab for certification stage:
  - product selection (including Select All)
  - quote/gst/tds/total inputs
  - submit creates payment with `paymentType: "certification"` via `POST /payments`
- Auto-calculate certification GST/TDS from quoted amount (same behavior style as registration):
  - GST = 8%
  - TDS = 18%
- Certification approval flow updates all 3 statuses:
  - payment status -> `2`
  - product status -> `2`
  - urn status -> `11`

### 3) Process comments integration

Files:
- `components/products/uncertified/UrnProcessDetail.tsx`
- `components/products/uncertified/AdminRichReviewSection.tsx`
- `components/products/uncertified/ImperativeQuillEditor.tsx`

- Review section replaced with functional rich text editor (imperative Quill wrapper).
- Removed credits/max credits fields as requested.
- Added `Submit` button for section comments.
- Integrated APIs:
  - `GET /process-comments/{urn_no}` (prefill existing comments)
  - `POST /process-comments` (create/update section comment)
- Section field mapping used for payload:
  - `productDesign`, `productPerformance`, `rawMaterials31`, `manufacturingProcess`,
    `wasteManagement`, `lifeCycleApproach`, `productStewardship`, `productInnovation`

### 4) Dynamic section rendering across tabs

File: `components/products/uncertified/UrnProcessDetail.tsx`

- Product Design, Product Performance, Raw Materials, Manufacturing Process,
  Waste Management, Life Cycle Approach, Product Stewardship, Innovation
  now render data from API response fields and corresponding document arrays.
- Added generic document table mapping helper to render section docs by
  `documentForm` and `documentFormSubsection`.

### 5) Certified list inclusion fix

File: `app/dashboard/products/certified/page.tsx`

- Removed `validTillYear` request filter from certified list payload (could hide newly certified URNs).
- Added fallback mapping from numeric `productStatus` when `statusLabel` missing:
  - `2 -> Approved`
  - `3 -> Rejected`
  - else `Pending`

### 6) Supporting files/dep updates

- Added docs:
  - `docs/submit-final-review-api.md`
- Added/updated editor helpers:
  - `components/products/uncertified/AdminRichReviewSection.tsx`
  - `components/products/uncertified/ImperativeQuillEditor.tsx`
  - `components/products/uncertified/urn-process-blocks.tsx` (read-only docs table helper)
- Added type declaration:
  - `global.d.ts` (`declare module "*.css";`)
- Dependency updates:
  - removed: `react-quill`
  - added: `quill`, `sweetalert2`
  - added dev dep: `@types/quill`

---

## Single Recovery Prompt (Copy/Paste)

```text
Re-implement the full admin URN workflow changes in this Next.js repo with no placeholders:

1) In components/products/uncertified/UrnProcessDetail.tsx:
   - Keep header only with Download All (remove header Reject/Approve URN).
   - Build quick-view action panel by urnStatus:
     - 0: show Approve/Reject.
     - 4: show Resend to Vendor and Submit for Final Review.
     - 6: show Assign Certification Fees (with confirmation modal) and set urn_status to 7 on confirm.
     - 8: show Approve Certification Fee button that only navigates to Payment tab (no popup/API call on this click).
     - otherwise: show status text only.
   - Use PATCH /api/admin/products/urn-status with payload:
     { urnNo, updateStatusType: "urn_status" | "product_status", updateStatusTo }.
   - Ensure status actions include:
     - resend -> 5
     - submit final review -> 6
     - assign certification stage -> 7
   - Add SweetAlert confirmation + success popup for URN status-changing actions.
   - In Payment tab:
     - render registration/certification cards dynamically from payments API.
     - show approve/reject for paymentStatus=1.
     - for certification approve, do:
       a) PATCH /payments/{urnNo} paymentStatus=2
       b) PATCH urn-status with updateStatusType:"product_status", updateStatusTo:2
       c) PATCH urn-status with updateStatusType:"urn_status", updateStatusTo:11
   - Add certification fee assignment form in Payment tab:
     - show form when certification payment doesn’t exist and urnStatus >= 7.
     - allow product selection (select all + individual).
     - auto-calc GST (8%) and TDS (18%) from quoted amount.
     - submit to POST /payments with paymentType:"certification", productsToBeCertified, quoteAmount, quoteGstAmount, quoteTdsAmount, quoteTotal, urnNo, vendorId.

2) Implement process comments integration:
   - GET /process-comments/{urn_no} to prefill section comments.
   - POST /process-comments on submit.
   - Use section keys:
     productDesign, productPerformance, rawMaterials31, manufacturingProcess,
     wasteManagement, lifeCycleApproach, productStewardship, productInnovation.
   - Review section should have Comment + Technical Advise rich text editors and Submit button (no credits fields).

3) Replace react-quill usage with an imperative Quill wrapper compatible with newer React/Next (no findDOMNode issue):
   - components/products/uncertified/ImperativeQuillEditor.tsx
   - use it in AdminRichReviewSection.tsx.

4) Ensure all main process tabs are dynamic from API response:
   Product Design, Product Performance, Raw Materials, Manufacturing Process,
   Waste Management, Life Cycle Approach, Product Stewardship, Innovation.
   Also map document arrays by documentForm/documentFormSubsection for display.

5) In app/dashboard/products/certified/page.tsx:
   - remove validTillYear from list payload.
   - keep status [2] for certified filtering.
   - map eoi status from statusLabel or fallback productStatus (2=>Approved, 3=>Rejected, else Pending).

6) Keep robust error handling:
   - normalize backend error message when it can be string/array/object before trim().

Return exact file changes and run lint checks on touched files.
```

