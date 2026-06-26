/**
 * Manual + automated test catalog for un-certified products, EOI actions, and URN workflow.
 * Run from admin/: npm run report:uncertified:excel
 */
import path from "node:path";
import xlsx from "xlsx";

const ROOT = process.cwd();
const OUTPUT_PATH = path.join(
  ROOT,
  "playwright-report",
  "uncertified-products-test-cases.xlsx"
);

const INCLUDE_STATUS = process.argv.includes("--with-status");

let n = 0;
function id(prefix = "UP") {
  n += 1;
  return `${prefix}-${String(n).padStart(3, "0")}`;
}

/** @type {Array<{ id: string; module: string; scenario: string; preconditions: string; testData: string; steps: string; expectedResult: string; priority: string; type: string }>} */
const cases = [
  // —— Un-certified listing (admin) ——
  {
    id: id(),
    module: "Un-certified Products",
    scenario: "Load manufacturer → URN → EOI hierarchy list",
    preconditions:
      "Admin authenticated; POST /api/admin/products/list returns 200 with manufacturer-grouped or URN-grouped data",
    testData: "productStatus: 1; page 1; limit 10",
    steps:
      "Open Dashboard → Products → Un-certified; wait for list; verify manufacturer rows with total URNs and EOIs",
    expectedResult:
      "Hierarchy table renders; pagination reflects API total; no duplicate React key warnings in console",
    priority: "High",
    type: "Positive",
  },
  {
    id: id(),
    module: "Un-certified Products",
    scenario: "Expand manufacturer accordion",
    preconditions: "List loaded with at least one manufacturer",
    testData: "First manufacturer row",
    steps: "Click manufacturer row chevron; observe nested URN rows",
    expectedResult: "URN sub-table visible; only one manufacturer expanded at a time per design",
    priority: "High",
    type: "UIBehavior",
  },
  {
    id: id(),
    module: "Un-certified Products",
    scenario: "Expand URN row to show EOI list",
    preconditions: "Manufacturer expanded; URN has EOIs",
    testData: "URN with totalEoi > 0",
    steps: "Click URN row; verify nested EOI columns (EOI No, product, category, status, actions)",
    expectedResult: "EOI table visible; client-side EOI search/pagination works within URN",
    priority: "High",
    type: "UIBehavior",
  },
  {
    id: id(),
    module: "Un-certified Products",
    scenario: "Search filters manufacturers, URNs, and EOIs",
    preconditions: "List API supports search query param",
    testData: 'search: partial manufacturer name, URN, or EOI number',
    steps: "Enter search text; wait for debounced reload; verify filtered results",
    expectedResult: "Only matching manufacturers/URNs/EOIs shown; page resets to 1",
    priority: "Medium",
    type: "Positive",
  },
  {
    id: id(),
    module: "Un-certified Products",
    scenario: "URN status and date filters",
    preconditions: "Filters popover available on list page",
    testData: "status: Pending; fromDate/toDate range",
    steps: "Apply filters; confirm POST payload includes status and dates",
    expectedResult: "List refreshes with filtered data; clearing filters restores full list",
    priority: "Medium",
    type: "Positive",
  },
  {
    id: id(),
    module: "Un-certified Products",
    scenario: "Export un-certified products",
    preconditions: "POST /api/admin/products/export authorized",
    testData: "Same filters as current list view",
    steps: "Click Export; wait for blob download",
    expectedResult: "File downloads (xlsx/csv per API); no unhandled error toast",
    priority: "Medium",
    type: "Positive",
  },
  // —— EOI view / edit / delete ——
  {
    id: id(),
    module: "EOI Actions",
    scenario: "View EOI details drawer",
    preconditions: "EOI row visible under expanded URN",
    testData: "Any EOI with product name and details",
    steps: 'Click "View" on EOI row',
    expectedResult:
      "Drawer shows EOI number, product name, description, category, status, and linked URN",
    priority: "High",
    type: "UIBehavior",
  },
  {
    id: id(),
    module: "EOI Actions",
    scenario: "Edit EOI — validation blocks invalid name/description",
    preconditions: "Edit modal open",
    testData: "Product name > max length or invalid characters per productNameValidation",
    steps: "Enter invalid values; click Save",
    expectedResult: "Inline errors shown; PUT not sent until valid",
    priority: "High",
    type: "Negative",
  },
  {
    id: id(),
    module: "EOI Actions",
    scenario: "Edit EOI — successful update",
    preconditions: "PUT /product-registration/{id} returns success",
    testData: "Valid productName and productDetails",
    steps: "Open Edit; change fields; Save; wait for list reload",
    expectedResult: "Toast success; modal closes; list shows updated product name/details",
    priority: "High",
    type: "Positive",
  },
  {
    id: id(),
    module: "EOI Actions",
    scenario: "Delete EOI — confirmation and API",
    preconditions: "DELETE /product/{id} authorized",
    testData: "MongoDB product id on EOI row",
    steps: 'Click Delete; confirm in modal',
    expectedResult:
      "Soft-delete succeeds; EOI removed from nested table; view/edit modals close if same EOI",
    priority: "High",
    type: "Positive",
  },
  {
    id: id(),
    module: "EOI Actions",
    scenario: "Delete EOI — cancel confirmation",
    preconditions: "Delete modal open",
    testData: "N/A",
    steps: "Click Cancel on delete confirmation",
    expectedResult: "EOI remains; no API call",
    priority: "Low",
    type: "UIBehavior",
  },
  // —— URN details navigation ——
  {
    id: id(),
    module: "URN Details",
    scenario: "Navigate to URN details from list",
    preconditions: "URN row expanded or actions visible",
    testData: "URN e.g. URN-2024-001",
    steps: 'Click "URN Details" (or equivalent) on URN row',
    expectedResult:
      "Router navigates to /dashboard/products/un-certified/urn/{urn}; UrnProcessDetail loads",
    priority: "High",
    type: "Positive",
  },
  {
    id: id(),
    module: "URN Details",
    scenario: "URN details page loads product and workflow state",
    preconditions: "GET /api/admin/products/details/{urn} returns 200",
    testData: "Valid urn in URL",
    steps: "Open URN details directly; wait for tabs and timeline",
    expectedResult: "Product summary, workflow timeline, and tabs render without error",
    priority: "High",
    type: "Contract",
  },
  // —— Approve / Reject URN ——
  {
    id: id(),
    module: "URN Workflow",
    scenario: "Approve proposal — status 0 → 1",
    preconditions: "URN at proposal pending (urnStatus 0); PATCH urn-status allowed",
    testData:
      "Body: { updateStatusType: urn_status, updateStatusTo: 1 }",
    steps: 'On URN details click Approve on proposal section; confirm SweetAlert',
    expectedResult:
      "PATCH succeeds; success message; details reload; Payment tab may open for registration fees",
    priority: "High",
    type: "Positive",
  },
  {
    id: id(),
    module: "URN Workflow",
    scenario: "Approve at final milestone — no further transition",
    preconditions: "URN at last workflow milestone (e.g. status 10)",
    testData: "N/A",
    steps: "Attempt Approve when no next milestone",
    expectedResult: "Info toast: already at latest stage; no PATCH sent",
    priority: "Medium",
    type: "Negative",
  },
  {
    id: id(),
    module: "URN Workflow",
    scenario: "Reject URN submission",
    preconditions: "URN details loaded; reject button visible for current stage",
    testData:
      "Body: { updateStatusType: product_status, updateStatusTo: 3 }",
    steps: 'Click Reject; confirm "Proceed to reject this submission?"',
    expectedResult:
      "PATCH succeeds; redirect to un-certified list; product marked rejected",
    priority: "High",
    type: "Positive",
  },
  {
    id: id(),
    module: "URN Workflow",
    scenario: "Reject URN — user cancels confirmation",
    preconditions: "Reject button visible",
    testData: "N/A",
    steps: "Click Reject; dismiss SweetAlert",
    expectedResult: "No PATCH; user remains on URN details page",
    priority: "Medium",
    type: "UIBehavior",
  },
  {
    id: id(),
    module: "URN Workflow",
    scenario: "Approve registration / certification payment (Payment tab)",
    preconditions: "URN at registration fee verification stage; payment rows present",
    testData: "Payment approve PATCH with status 2",
    steps: "Open Payment tab; Approve or Reject payment per row",
    expectedResult: "Payment status updates; toast reflects approve/reject outcome",
    priority: "High",
    type: "Positive",
  },
  // —— Vendor EOI list (reference) ——
  {
    id: id("VE"),
    module: "Vendor EOI List",
    scenario: "Vendor EOI list URN-grouped view",
    preconditions: "Vendor logged in; GET /product-registration/list returns URN groups",
    testData: "Grouped response: urnNo, totalEoi, eois[]",
    steps: "Open vendor EOI List; expand URN row",
    expectedResult:
      "Parent URN rows with nested EOI table; pagination on URN count; search by URN",
    priority: "High",
    type: "Positive",
  },
  {
    id: id("VE"),
    module: "Vendor EOI List",
    scenario: "Vendor list fallback to flat products when API not grouped",
    preconditions: "API returns flat product array without urnNo groups",
    testData: "Legacy flat list payload",
    steps: "Load EOI list with flat API mock",
    expectedResult: "Flat table still renders; grouped flag false; export uses products array",
    priority: "Medium",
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
    Module: t.module,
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
  { wch: 24 },
  { wch: 44 },
  { wch: 52 },
  { wch: 48 },
  { wch: 56 },
  { wch: 56 },
  { wch: 10 },
  { wch: 14 },
  ...(INCLUDE_STATUS ? [{ wch: 10 }] : []),
];
xlsx.utils.book_append_sheet(wb, ws, "Un-certified Test Cases");
xlsx.writeFile(wb, OUTPUT_PATH);

console.log(`Excel written: ${OUTPUT_PATH}`);
console.log(`Rows: ${rows.length}`);
