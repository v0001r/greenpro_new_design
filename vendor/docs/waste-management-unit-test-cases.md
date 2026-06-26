# Waste Management — QA test matrix (vendor URN details)

Use this the same way as the **Manufacturing Process (Units)** pack: **Test Case**, **Module**, **Description**, and **Status** (Passed / Failed / Blocked).

**Shareable Excel for QA:** `vendor/docs/waste-management-unit-test-cases.xlsx`

Regenerate the workbook after you edit this matrix:

```bash
cd vendor
npm install
npm run report:wm:unit-cases:xlsx
```

**Prefix:** `WMU` = **W**aste **M**anagement **U**nits (vendor URN tab).

| Test Case | Module | Description | Status |
| --- | --- | --- | --- |
| WMU-01 | Waste Management (Units) | Validate URN details page loads and the WASTE MANAGEMENT tab is visible and enabled for the URN. | |
| WMU-02 | Waste Management (Units) | Validate opening the Waste Management tab shows section chrome (introduction accordion, Add Waste Management Unit, supporting documents, Previous / Save & Next). | |
| WMU-03 | Waste Management (Units) | Validate "Waste Management - Introduction" accordion expands and collapses and shows credits / criteria content when open. | |
| WMU-04 | Waste Management (Units) | Validate each waste unit header expands and collapses the unit body (chevron / open state). | |
| WMU-05 | Waste Management (Units) | Validate Add adds a second waste management unit row with its own hazardous / non-hazardous sections. | |
| WMU-06 | Waste Management (Units) | Validate Delete on a non-first unit opens confirmation; confirming removes that unit from the list (first unit uses reset behaviour when only one unit remains). | |
| WMU-07 | Waste Management (Units) | Validate unit name is mandatory and shows inline error for empty name on save. | |
| WMU-08 | Waste Management (Units) | Validate unit name min length (3) and max length (75) rules show inline errors as per validation. | |
| WMU-09 | Waste Management (Units) | Validate incomplete Hazardous Waste table shows inline alert "Table data is required" before save. | |
| WMU-10 | Waste Management (Units) | Validate incomplete Non-Hazardous Waste table shows inline alert "Table data is required" before save. | |
| WMU-11 | Waste Management (Units) | Validate hazardous waste reporting year dropdowns (Year 3 → Year 2 → Year 1 cascade) update options and stored values correctly. | |
| WMU-12 | Waste Management (Units) | Validate save with missing hazardous waste years shows toast: select valid years for the affected unit. | |
| WMU-13 | Waste Management (Units) | Validate per-unit "implementation details" textarea is required; empty value shows inline error "Please fill in the details above." | |
| WMU-14 | Waste Management (Units) | Validate any negative numeric entry in hazardous or non-hazardous waste quantity/production/water fields is rejected with a non-negative toast on save. | |
| WMU-15 | Waste Management (Units) | Validate hazardous and non-hazardous unit-of-measure dropdowns update labels and submitted payload values. | |
| WMU-16 | Waste Management (Units) | Validate calculated read-only rows (specific waste, reduction %) update when underlying numeric inputs change. | |
| WMU-17 | Waste Management (Units) | Validate supporting documents Dropzone only accepts PDF / Excel; rejected picks set the standard MP/WM supporting-doc error message. | |
| WMU-18 | Waste Management (Units) | Validate a valid PDF or Excel supporting file is listed in the upload table before save. | |
| WMU-19 | Waste Management (Units) | Validate removing a not-yet-saved supporting file via delete/confirm removes it from the pending list. | |
| WMU-20 | Waste Management (Units) | Validate existing server-side waste supporting documents (if returned on URN) appear in the documents table with correct columns. | |
| WMU-21 | Waste Management (Units) | Validate delete of an existing server document (when API succeeds) removes it from the list or shows success feedback per app behaviour. | |
| WMU-22 | Waste Management (Units) | Validate Save & Next Section with complete valid data calls process + unit APIs and shows "Waste Management saved successfully". | |
| WMU-23 | Waste Management (Units) | Validate API or network failure on save shows an error toast with the server message when available. | |
| WMU-24 | Waste Management (Units) | Validate Previous Section navigates back to the Manufacturing Process tab. | |
| WMU-25 | Waste Management (Units) | Validate Save & Next Section advances to the next process tab (e.g. Life Cycle Approach) after a successful save when navigation is enabled. | |
| WMU-26 | Waste Management (Units) | Validate while submit is in progress the save control shows a loading/disabled state (e.g. "Saving...") and cannot be double-submitted. | |
| WMU-27 | Waste Management (Units) | Validate validation errors focus or scroll to the first failing field (unit name, hazardous table, non-hazardous table, or implementation details). | |
| WMU-28 | Waste Management (Units) | Validate admin review comments block for the waste-management tab displays when comments exist (regression / review mode). | |
