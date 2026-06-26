# Manufacturing Process — QA test matrix (vendor URN details)

Use this table the same way as your **Sectors** sheet: track **Test Case**, **Module**, **Description**, and **Status** (Passed / Failed / Blocked).

An Excel file with the same rows can be regenerated anytime:

```bash
cd vendor
npm install
npm run report:mp:unit-cases:xlsx
```

**Shareable Excel for QA:** `vendor/docs/manufacturing-process-unit-test-cases.xlsx`

Automated checks for this module live in Playwright:

```bash
cd vendor
npm install
npx playwright install chromium
npm run test:mp
```

| Test Case | Module | Description | Status |
| --- | --- | --- | --- |
| MPR-01 | Manufacturing Process (Units) | Validate URN details page loads and the Manufacturing Process tab is available. | |
| MPR-02 | Manufacturing Process (Units) | Validate selecting the Manufacturing Process tab shows the section (Add Manufacturing Unit, accordions, footer actions). | |
| MPR-03 | Manufacturing Process (Units) | Validate introduction accordions (Energy / Water / Renewable) expand and collapse. | |
| MPR-04 | Manufacturing Process (Units) | Validate manufacturing unit panel can expand and collapse (unit header control). | |
| MPR-05 | Manufacturing Process (Units) | Validate Add control adds another manufacturing unit row. | |
| MPR-06 | Manufacturing Process (Units) | Short unit name does not block save (client validation removed). | |
| MPR-07 | Manufacturing Process (Units) | Incomplete energy/water tables do not block save (client validation removed). | |
| MPR-08 | Manufacturing Process (Units) | Validate Save & Next Section persists manufacturing process with success feedback when data is valid (API success). | |
| MPR-09 | Manufacturing Process (Units) | Validate duplicate or conflicting save from API surfaces an error message to the user. | |
| MPR-10 | Manufacturing Process (Units) | Validate editing unit name and numeric fields updates the form state before save. | |
| MPR-11 | Manufacturing Process (Units) | Validate Renewable Energy Utilization selector toggles visibility of renewable energy detail tables (Yes vs No). | |

**Prefix note:** `MPR` = **M**anufacturing **P**rocess (vendor **R**egistration / URN flow), numbered like your `SEC-01` style examples.
