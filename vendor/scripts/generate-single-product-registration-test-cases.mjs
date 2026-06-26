/**
 * Generates vendor Single Product Registration manual test cases as .xlsx
 * with columns: TestCaseID, Module, Scenario, Preconditions, TestData,
 * Steps, ExpectedResult, Priority, Type.
 *
 * Run from vendor/: npm run report:single-product
 */
import fs from "node:fs";
import path from "node:path";
import xlsx from "xlsx";

const ROOT = process.cwd();
const OUTPUT_DIR = path.join(ROOT, "reports");
const OUTPUT_PATH = path.join(
  OUTPUT_DIR,
  "single-product-registration-test-cases.xlsx"
);

const MODULE = "Single Product Registration";
const INCLUDE_STATUS = process.argv.includes("--with-status");

let n = 0;
function id() {
  n += 1;
  return `SPR-${String(n).padStart(3, "0")}`;
}

const cases = [
  {
    id: id(),
    scenario: "Render single product registration page shell",
    preconditions:
      "Vendor user authenticated with active manufacturer and vendor status; route /vendor/product-registration/single reachable",
    testData: "N/A",
    steps:
      "Open Product Registration > Single Product from sidebar or direct URL; wait for main layout, breadcrumb, and form card",
    expectedResult:
      "Page title Single Product Registration, breadcrumb trail, and white form card render without error",
    priority: "High",
    type: "Positive",
  },
  {
    id: id(),
    scenario: "Initial reference data load success",
    preconditions: "Category and country list APIs return HTTP 200 with valid arrays",
    testData: "At least one category and one country in API responses",
    steps:
      "Open page; wait until loading state clears; open Category and Country dropdowns on Plant 1",
    expectedResult:
      "Category and country options populate; form fields are interactive",
    priority: "High",
    type: "Contract",
  },
  {
    id: id(),
    scenario: "Loading state while reference data fetches",
    preconditions: "Category or country API artificially delayed",
    testData: "Delayed GET categories/countries (1–2s)",
    steps: "Navigate to page immediately after throttle; observe UI before responses complete",
    expectedResult:
      "Loading form data message shown; full form not shown as final empty state until load completes",
    priority: "Medium",
    type: "UIBehavior",
  },
  {
    id: id(),
    scenario: "Error toast when reference data load fails",
    preconditions: "Category or country API returns HTTP 500 or network failure",
    testData: "Failed fetch for categories or countries",
    steps: "Open page with failing reference-data route mocked; wait for error handling",
    expectedResult:
      "Failed to load form data toast appears; page does not crash",
    priority: "High",
    type: "Negative",
  },
  {
    id: id(),
    scenario: "Compact layout — product name and category on one row",
    preconditions: "Form loaded on viewport width ≥768px (md breakpoint)",
    testData: "Desktop or tablet width",
    steps:
      "Inspect top product section; compare Product Name and Category field positions",
    expectedResult:
      "Product Name and Category appear side by side in one row; Product Description occupies the next full-width row",
    priority: "Medium",
    type: "UIBehavior",
  },
  {
    id: id(),
    scenario: "Default manufacturing unit row visible on first load",
    preconditions: "Form loaded after reference data success",
    testData: "N/A",
    steps:
      "Scroll to Manufacturing Unit Details; inspect first plant block without clicking Add Row",
    expectedResult:
      "Plant 1 block visible with Plant Name, Plant Address, Country, State, and City fields empty and editable",
    priority: "High",
    type: "Positive",
  },
  {
    id: id(),
    scenario: "Add Row appends additional manufacturing unit",
    preconditions: "Form loaded with default Plant 1 visible",
    testData: "N/A",
    steps: "Click + Add Row once; observe manufacturing section",
    expectedResult:
      "Plant 2 block appears with the same five fields; Plant 1 remains on screen",
    priority: "High",
    type: "Positive",
  },
  {
    id: id(),
    scenario: "Delete control hidden on first manufacturing row",
    preconditions: "At least two plant rows present after Add Row",
    testData: "Plant 1 and Plant 2 visible",
    steps: "Inspect header area of Plant 1 and Plant 2",
    expectedResult:
      "Plant 1 has no Delete control; Plant 2 and later rows show Delete",
    priority: "High",
    type: "UIBehavior",
  },
  {
    id: id(),
    scenario: "Delete removes only the selected additional row",
    preconditions: "Two or more plant rows with distinct plant names entered",
    testData: "Plant 1 name Alpha; Plant 2 name Beta",
    steps: "Click Delete on Plant 2; verify remaining rows",
    expectedResult:
      "Plant 2 removed; Plant 1 retained with entered values; at least one plant remains",
    priority: "High",
    type: "Positive",
  },
  {
    id: id(),
    scenario: "Cannot remove the only remaining manufacturing row",
    preconditions: "Exactly one plant row on form",
    testData: "N/A",
    steps: "Attempt to remove Plant 1 via any delete affordance or backend-only path if exposed",
    expectedResult:
      "No Delete on Plant 1; if removal is forced, toast At least one plant is required and row count stays 1",
    priority: "Medium",
    type: "Negative",
  },
  {
    id: id(),
    scenario: "State list loads after country selection per plant row",
    preconditions: "Countries and states APIs available; multiple plant rows may exist",
    testData: "Valid countryId with associated states",
    steps:
      "On Plant 1 select a country; open State dropdown; repeat on Plant 2 after adding a row",
    expectedResult:
      "State options populate for the selected country; state resets when country changes",
    priority: "High",
    type: "Positive",
  },
  {
    id: id(),
    scenario: "State dropdown disabled until country selected",
    preconditions: "Fresh plant row with empty country",
    testData: "countryId empty",
    steps: "Open State dropdown before choosing Country",
    expectedResult: "State control disabled or empty until a country is selected",
    priority: "Medium",
    type: "UIBehavior",
  },
  {
    id: id(),
    scenario: "Required field validation before terms acceptance",
    preconditions: "Form open; terms checkbox unchecked",
    testData: "Leave product and plant required fields empty",
    steps: "Click Submit without filling required fields",
    expectedResult:
      "Inline validation on product, category, description, and plant fields; terms error not shown before main fields pass",
    priority: "High",
    type: "Negative",
  },
  {
    id: id(),
    scenario: "Terms acceptance required on submit",
    preconditions: "All product and plant required fields valid",
    testData: "Valid product and one complete plant row; termsAccepted false",
    steps: "Fill required fields; leave terms unchecked; click Submit",
    expectedResult:
      "Please accept terms and conditions validation shown; registration API not called",
    priority: "High",
    type: "Negative",
  },
  {
    id: id(),
    scenario: "Successful single product registration",
    preconditions:
      "Vendor account active; register single product API returns success",
    testData:
      "Valid productName, categoryId, productDetails, one plant with countryId/stateId/city; terms accepted",
    steps:
      "Complete all required fields; check terms; click Submit; wait for API response",
    expectedResult:
      "Product registered successfully toast; form resets to single empty Plant 1",
    priority: "High",
    type: "Positive",
  },
  {
    id: id(),
    scenario: "Registration API failure surfaces server message",
    preconditions: "Submit with valid client-side data; API returns 4xx/5xx with message body",
    testData: "HTTP 400/500 with message field",
    steps: "Submit form; observe toast or inline error",
    expectedResult:
      "User-visible failure message from API or generic Failed to register product; form values retained",
    priority: "High",
    type: "Negative",
  },
  {
    id: id(),
    scenario: "Submit button disabled while request in flight",
    preconditions: "Valid form ready to submit; network throttled",
    testData: "Delayed register single product response",
    steps: "Click Submit; immediately attempt second click",
    expectedResult:
      "Submit shows Submitting... and is disabled until request completes",
    priority: "Medium",
    type: "UIBehavior",
  },
  {
    id: id(),
    scenario: "Cancel returns to previous route",
    preconditions: "User navigated to page from another vendor screen",
    testData: "N/A",
    steps: "Click Cancel",
    expectedResult: "Browser navigates back via router.back without submitting form",
    priority: "Low",
    type: "Positive",
  },
  {
    id: id(),
    scenario: "Category search filters dropdown options",
    preconditions: "Multiple categories returned from API",
    testData: "Category list with distinct names",
    steps: "Open Category dropdown; type partial category name in search",
    expectedResult: "Dropdown list filters to matching category names only",
    priority: "Medium",
    type: "UIBehavior",
  },
  {
    id: id(),
    scenario: "Responsive manufacturing grid on narrow viewports",
    preconditions: "Form loaded with Plant 1 visible",
    testData: "Viewport ~375px mobile width",
    steps: "Resize to mobile; inspect product row and plant field layout",
    expectedResult:
      "Product Name and Category stack vertically; plant fields stack without horizontal clipping of labels or inputs",
    priority: "Medium",
    type: "UIBehavior",
  },
  {
    id: id(),
    scenario: "Submission payload includes all plant rows",
    preconditions: "Two plant rows filled; network tab or API mock available",
    testData: "Two plants with distinct names and locations",
    steps: "Complete form with two plants; submit; inspect request body",
    expectedResult:
      "POST/registration payload contains plants array with two objects including plantName, plantLocation, countryId, stateId, city",
    priority: "High",
    type: "Contract",
  },
];

const header = [
  "TestCaseID",
  "Module",
  "Scenario",
  "Preconditions",
  "TestData",
  "Steps",
  "ExpectedResult",
  "Priority",
  "Type",
];

const rows = cases.map((t) => {
  const row = {
    TestCaseID: t.id,
    Module: MODULE,
    Scenario: t.scenario,
    Preconditions: t.preconditions,
    TestData: t.testData,
    Steps: t.steps,
    ExpectedResult: t.expectedResult,
    Priority: t.priority,
    Type: t.type,
  };
  if (INCLUDE_STATUS) row.Status = "Not Run";
  return row;
});

if (INCLUDE_STATUS) header.push("Status");

const wb = xlsx.utils.book_new();
const ws = xlsx.utils.json_to_sheet(rows, { header });
ws["!cols"] = [
  { wch: 10 },
  { wch: 28 },
  { wch: 44 },
  { wch: 52 },
  { wch: 48 },
  { wch: 56 },
  { wch: 56 },
  { wch: 10 },
  { wch: 14 },
  ...(INCLUDE_STATUS ? [{ wch: 10 }] : []),
];
xlsx.utils.book_append_sheet(wb, ws, "Single Product Test Cases");
fs.mkdirSync(OUTPUT_DIR, { recursive: true });
xlsx.writeFile(wb, OUTPUT_PATH);

console.log(`Excel written: ${OUTPUT_PATH}`);
console.log(`Rows: ${rows.length}; columns: ${header.join(", ")}`);
if (!INCLUDE_STATUS) {
  console.log(
    'Tip: add column "Status" with: node scripts/generate-single-product-registration-test-cases.mjs --with-status'
  );
}
