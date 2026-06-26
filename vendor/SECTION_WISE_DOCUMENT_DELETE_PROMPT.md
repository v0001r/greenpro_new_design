# Section-wise Document Delete — Prompt & Frontend Handling Notes

Use this file as a ready prompt to implement document delete by **individual section** (Product Design / Product Performance / Raw Materials / etc.), and as a fallback frontend strategy if backend API changes are pending.

---

## 1) Prompt to create backend delete API (recommended)

Copy this prompt into your backend task/chat:

```md
Implement a secure section-wise document delete API in NestJS for vendor process forms.

Context:
- We have a vendor portal with URN-based process tabs (product-design, product-performance, raw-materials, manufacturing-process, etc.).
- Documents are uploaded and currently listed per section.
- We need delete to work per section so one section cannot delete another section's document.

Requirements:
1) Create API:
   - DELETE /documents/:documentId
   OR
   - DELETE /documents/:documentId?urnNo=...&sectionKey=...
2) Use JwtAuthGuard and enforce vendor ownership.
3) Validate all of:
   - document exists
   - belongs to same vendor (from token)
   - belongs to given URN
   - belongs to given sectionKey (e.g., product_design, product_performance, raw_materials_step_1, etc.)
4) Soft-delete preferred:
   - set isDeleted=true, deletedAt, deletedBy
   - do not physically remove DB row unless hard-delete is explicitly needed
5) File handling:
   - remove physical file from storage if policy allows
   - if file missing, still mark record deleted (do not fail entire request)
6) Return response:
   {
     success: true,
     message: "Document deleted successfully",
     data: { documentId, urnNo, sectionKey }
   }
7) Add proper error responses:
   - 400 bad input
   - 403 unauthorized ownership
   - 404 not found / mismatched section
8) Update list APIs so deleted docs are excluded by default.
9) Add swagger docs and DTO validation.
10) Add unit/integration tests for:
   - happy path
   - wrong vendor
   - wrong sectionKey
   - wrong URN
   - already deleted document

Also add a sectionKey enum/constants shared across upload/list/delete to avoid typo bugs.
```

---

## 2) Recommended API contract

If you want strict section safety, use:

- `DELETE /documents/:documentId`
- Body or query:
  - `urnNo: string`
  - `sectionKey: string`

Server checks all three together:
- `documentId` + `urnNo` + `sectionKey` + `vendorId`

This prevents accidental cross-section delete.

---

## 3) Frontend prompt (service + UI integration)

Copy this prompt into your frontend task/chat:

```md
Implement section-wise document delete integration in Next.js URN details page.

Requirements:
1) Add service method:
   - deleteDocument(documentId, urnNo, sectionKey)
   - call backend DELETE API
2) In each section table (Product Design, Product Performance, Raw Materials, etc.):
   - pass correct sectionKey in delete handler
   - show confirmation modal before delete
3) On success:
   - remove only that row from the same section state
   - show success toast
4) On failure:
   - keep row unchanged
   - show backend error toast
5) Prevent duplicate clicks:
   - per-row loading state for delete button
6) Keep UI pattern consistent with existing tabs in app/urn-details/[urn]/page.tsx.
```

---

## 4) If backend is not ready — frontend-only workaround

You can still handle section-wise delete behavior in UI safely (temporary):

1) Keep a local mapping for each row:
   - `{ documentId, urnNo, sectionKey }`
2) On delete click:
   - only remove item from the active section list in state
   - do **not** touch other section arrays
3) If no real delete API:
   - mark row as `isDeletedLocal: true` and hide from table
   - show note/toast: "Will sync after API is enabled"
4) On next fetch:
   - backend rows may reappear (because not actually deleted), so clearly mark this as temporary only.

Important:
- This is UX-only masking, not real deletion.
- Use only as short-term patch until backend delete endpoint is available.

---

## 5) Section key examples (suggested)

Use constants to avoid string mistakes:

- `product_design_eco_vision`
- `product_design_supporting_docs`
- `product_performance_reports`
- `raw_materials_step_1`
- `raw_materials_step_2`
- `manufacturing_process_energy`
- `waste_management_general`

Keep the exact set aligned with your backend enum.

