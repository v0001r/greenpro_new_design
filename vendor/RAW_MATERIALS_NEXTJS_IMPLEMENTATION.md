# Raw Materials (URN Process) — Next.js Frontend Build Notes

This document captures:
- **Current/legacy workflow behavior** (from the PHP implementation you summarized)
- **Backend API endpoints available now** (NestJS)
- A **prompt-ready spec** to implement Raw Materials in the Next.js vendor portal UI, following the same design patterns used in the existing tabs (Product Design, Product Performance) inside `app/urn-details/[urn]/page.tsx`.

---

## 1) What Raw Materials is (in the URN flow)

Raw Materials is a **sub-workflow inside the vendor “process forms”** for a URN. It behaves like a multi-step wizard but is presented inside the overall URN Details screen as a tab (`raw-materials`) similar to the other process tabs.

### Key behaviors to preserve
- **Step-driven workflow**: raw materials is not a single form; it is a sequence of steps (legacy: 1–15).
- **Category-driven visibility**: steps are enabled/disabled based on category configuration (legacy: `category_raw_material_forms`).
- **Mixed data shapes per step**:
  - Some steps are **list/repeater** entries (multiple rows).
  - Some steps save a **single details object**.
  - Some steps combine **repeater + singleton details**.
  - Some steps are **upload-only**.
- **Uploads are independent from “save”** (legacy: dropzone uploads separate from step save).
- **Navigation**:
  - “Save & Next” moves to the next step within Raw Materials.
  - The last raw-material step proceeds to **Manufacturing Process** tab.
- **Workflow gating**:
  - Raw materials is part of the larger URN lifecycle (read-only/disabled based on URN status / lock states).

---

## 2) Backend Raw Materials APIs available (NestJS)

All endpoints are protected with vendor auth (`JwtAuthGuard`) and scoped to the logged-in vendor context.

Each module has:
- `POST ...` to create/upsert per URN
- `GET .../:urn_no` to list/fetch by URN

### Available endpoints (as provided)

1. Hazardous Products
- `POST /raw-materials-hazardous-products`
- `GET /raw-materials-hazardous-products/:urn_no`

2. Additives
- `POST /raw-materials-additives`
- `GET /raw-materials-additives/:urn_no`

3. Elimination Of Formaldehyde
- `POST /raw-materials-elimination-of-formaldehyde`
- `GET /raw-materials-elimination-of-formaldehyde/:urn_no`

4. Elimination Of Prohibited Flame
- `POST /raw-materials-elimination-of-prohibited-flame`
- `GET /raw-materials-elimination-of-prohibited-flame/:urn_no`

5. Elimination Of Prohibited Flame Solvents
- `POST /raw-materials-elimination-of-prohibited-flame-solvents`
- `GET /raw-materials-elimination-of-prohibited-flame-solvents/:urn_no`

6. Elimination Of Prohibited Flame Solvents Products
- `POST /raw-materials-elimination-of-prohibited-flame-solvents-products`
- `GET /raw-materials-elimination-of-prohibited-flame-solvents-products/:urn_no`

7. Green Supply
- `POST /raw-materials-green-supply`
- `GET /raw-materials-green-supply/:urn_no`

8. Hazardous (details)
- `POST /raw-materials-hazardous`
- `GET /raw-materials-hazardous/:urn_no`

9. Optimization Of Raw Mix
- `POST /raw-materials-optimization-of-raw-mix`
- `GET /raw-materials-optimization-of-raw-mix/:urn_no`

10. Rapidly Renewable Materials
- `POST /raw-materials-rapidly-renewable-materials`
- `GET /raw-materials-rapidly-renewable-materials/:urn_no`

11. Recovery
- `POST /raw-materials-recovery`
- `GET /raw-materials-recovery/:urn_no`

12. Recycled Content
- `POST /raw-materials-recycled-content`
- `GET /raw-materials-recycled-content/:urn_no`

13. Reduce Environmental
- `POST /raw-materials-reduce-environmental`
- `GET /raw-materials-reduce-environmental/:urn_no`

14. Regional Materials
- `POST /raw-materials-regional-materials`
- `GET /raw-materials-regional-materials/:urn_no`

15. Utilization
- `POST /raw-materials-utilization`
- `GET /raw-materials-utilization/:urn_no`

16. Utilization Manufacturing Units
- `POST /raw-materials-utilization-manufacturing-units`
- `GET /raw-materials-utilization-manufacturing-units/:urn_no`

17. Utilization RMC
- `POST /raw-materials-utilization-rmc`
- `GET /raw-materials-utilization-rmc/:urn_no`

---

## 3) Mapping legacy “steps” → new APIs (recommended)

Legacy had steps 1–15. The new backend has 17 endpoints that represent both “row tables” and “details tables”.

Recommended mapping layer (frontend constant) where each “step” can call 1 or more APIs:

- **Step A — Hazardous substances**:
  - List rows: `/raw-materials-hazardous-products`
  - Details: `/raw-materials-hazardous`

- **Step B — Recycled content**:
  - `/raw-materials-recycled-content`

- **Step C — Regional materials**:
  - `/raw-materials-regional-materials`

- **Step D — Rapidly renewable**:
  - `/raw-materials-rapidly-renewable-materials`

- **Step E — Green supply management**:
  - `/raw-materials-green-supply`

- **Step F — Elimination of formaldehyde**:
  - `/raw-materials-elimination-of-formaldehyde`

- **Step G — Recovery**:
  - `/raw-materials-recovery`

- **Step H — Elimination of prohibited flame**:
  - `/raw-materials-elimination-of-prohibited-flame`

- **Step I — Prohibited flame solvents** (if your legacy step combines products + details):
  - Products: `/raw-materials-elimination-of-prohibited-flame-solvents-products`
  - Details: `/raw-materials-elimination-of-prohibited-flame-solvents`

- **Step J — Reduce environmental**:
  - `/raw-materials-reduce-environmental`

- **Step K — Utilization manufacturing units + utilization details**:
  - Units: `/raw-materials-utilization-manufacturing-units`
  - Details: `/raw-materials-utilization`

- **Step L — Optimization of raw mix**:
  - `/raw-materials-optimization-of-raw-mix`

- **Step M — Additives**:
  - `/raw-materials-additives`

- **Step N — Utilization RMC**:
  - `/raw-materials-utilization-rmc`

Notes:
- This preserves the *legacy concept of “steps”* while using the *new backend resources*.
- The exact step list/labels can follow your category configuration (whatever the backend returns for “enabled steps”).

---

## 4) Next.js UI scope (match existing tabs UI)

Implement Raw Materials as a section inside the existing URN details page tab content:
- `activeTab === 'raw-materials'` should render a **wizard-like module** with:
  - **Intro / scoring guidance** panel (accordion like other tabs)
  - **Admin comments / review** panel per step (you already render comments for other tabs)
  - **Step form UI** (repeater tables + details forms)
  - **Upload block(s)** (if/when backend provides document APIs; otherwise keep UI consistent with “upload pending” placeholders)

### UX rules
- **Step navigation**:
  - Stepper header with step labels (scrollable if many)
  - “Save” and “Save & Next” buttons
  - Auto-advance to next enabled step on success
- **Form state**:
  - Use `react-hook-form` to match existing project patterns
  - Support arrays via `useFieldArray` for row/repeater steps
- **Toasts**:
  - Use `react-hot-toast` for success/error consistent with other tabs
- **Read-only gating**:
  - Disable inputs/buttons based on URN status rules you already enforce in `urn-details` (e.g., status locks)

---

## 5) Prompt-ready spec to build Raw Materials in Next.js

Paste this into a new Cursor chat to implement the module.

```md
Build the Raw Materials process module inside the existing Next.js URN Details page (`app/urn-details/[urn]/page.tsx`) as part of the `raw-materials` tab. Follow the same UI design language and component patterns used in the existing tabs (Product Design and Product Performance) in that page: card layouts, Tailwind styles, react-hook-form validation, and toast messages.

Backend APIs already exist (NestJS, vendor-auth protected). Implement service layer + UI integration for these endpoints:
- POST/GET by URN:
  - /raw-materials-hazardous-products
  - /raw-materials-hazardous
  - /raw-materials-recycled-content
  - /raw-materials-regional-materials
  - /raw-materials-rapidly-renewable-materials
  - /raw-materials-green-supply
  - /raw-materials-elimination-of-formaldehyde
  - /raw-materials-recovery
  - /raw-materials-elimination-of-prohibited-flame
  - /raw-materials-elimination-of-prohibited-flame-solvents
  - /raw-materials-elimination-of-prohibited-flame-solvents-products
  - /raw-materials-reduce-environmental
  - /raw-materials-utilization
  - /raw-materials-utilization-manufacturing-units
  - /raw-materials-optimization-of-raw-mix
  - /raw-materials-additives
  - /raw-materials-utilization-rmc

Requirements:
1) Wizard-like steps within the Raw Materials tab (stepper + Save & Next).
2) Steps must support mixed data shapes:
   - repeater rows (useFieldArray)
   - singleton details objects
   - combined (rows + details)
3) On tab open, fetch existing step data via GET /.../:urn_no and populate forms.
4) On save, submit via POST to the matching endpoint(s) for that step; show toast on success and keep the user on the same step; "Save & Next" advances to next enabled step.
5) Step enablement must be dynamic (driven by category configuration). If backend does not yet expose enabled steps, implement a temporary config map by category name/id and keep the structure ready to swap to API-driven enablement later.
6) Respect URN lifecycle gating: disable inputs and prevent saving when tabs are locked (match existing logic in the page).
7) Keep the UI consistent with other process tabs: modern cards, tables for repeaters, clear labels, and error messages.

Deliverables:
- `services/rawMaterials*.service.ts` (or extend `services/rawMaterials.service.ts`) with typed DTOs for each endpoint.
- A `RawMaterialsWizard` component (can live in `components/raw-materials/`) used inside the `raw-materials` tab content.
- Step definitions map: id, label, which API(s) it reads/writes, and how to transform form values to DTOs.
- Minimal validation per step (required fields, number coercion where needed).
```

---

## 6) Open items / assumptions (to confirm in backend later)

- **Step enablement source**: legacy used a category config field; confirm where this exists in the current URN details response or add a dedicated API.
- **Documents**: the old system had per-step uploads with documentForm names; if the new backend has document APIs, wire them into each step. If not available yet, keep the UI placeholders consistent with other tabs.
- **Upsert semantics**: confirm whether POST endpoints replace rows or append rows; for repeaters the UI should send the full list if backend is “replace-all”, or send incremental creates if backend supports it.

