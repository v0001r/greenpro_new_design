/**
 * Expired products — scenario catalog (manual + coverage matrix).
 * Run from admin/: npm run report:expired:excel
 */
import fs from "node:fs";
import path from "node:path";
import xlsx from "xlsx";

const ROOT = process.cwd();
const OUTPUT_PATH = path.join(ROOT, "playwright-report", "expired-products-test-cases.xlsx");

let n = 0;
function id(prefix = "EXP") {
  n += 1;
  return `${prefix}-${String(n).padStart(3, "0")}`;
}

const cases = [
  {
    id: id(),
    module: "Expired list",
    scenario: "Expired tab lists products with status filter [4]",
    preconditions: "Admin logged in; expired products exist",
    testData: "POST /api/admin/products/list { status: [4] }",
    steps: "Open Products → Expired Products",
    expectedResult: "Manufacturers/URNs/EOIs shown; Status column shows Expired",
    priority: "High",
    type: "UI + API",
    automated: "Partial (applyExpiredListStatusLabels)",
  },
  {
    id: id(),
    module: "Expired list",
    scenario: "Status label Expired even when API sends urnStatus Certified",
    preconditions: "List row has urnStatus Certified but tab is expired",
    testData: "URN-20260428123027",
    steps: "Load expired list",
    expectedResult: "URN and EOI status pills show Expired not Certified",
    priority: "High",
    type: "Regression",
    automated: "Yes (expiredProducts.test.ts)",
  },
  {
    id: id(),
    module: "Reactivate — single EOI",
    scenario: "Toggle ON on expanded EOI moves product to Certified",
    preconditions: "products.update permission; backend PATCH implemented",
    testData: "productId, urnNo, eoiNo",
    steps: "Expand URN → toggle Status OFF→ON → confirm",
    expectedResult: "PATCH /expired-reactivate/product; toast; row removed from expired list",
    priority: "Critical",
    type: "API + UI",
    automated: "Partial (service unit test)",
  },
  {
    id: id(),
    module: "Reactivate — entire URN",
    scenario: "Toggle ON on URN row reactivates all expired EOIs",
    preconditions: "URN has 1+ expired EOIs",
    testData: "urnNo",
    steps: "Toggle URN Status OFF→ON → confirm",
    expectedResult: "PATCH /expired-reactivate/urn; updatedCount matches EOI count",
    priority: "Critical",
    type: "API + UI",
    automated: "Partial (service unit test)",
  },
  {
    id: id(),
    module: "Reactivate — permissions",
    scenario: "Staff without products.update cannot toggle",
    preconditions: "Staff RBAC without update",
    testData: "Expired list",
    steps: "Open expired list",
    expectedResult: "Toggle disabled",
    priority: "Medium",
    type: "RBAC",
    automated: "Manual E2E",
  },
  {
    id: id(),
    module: "Reactivate — conflict",
    scenario: "409 when product already reactivated elsewhere",
    preconditions: "Concurrent admin action",
    testData: "productStatus already 2",
    steps: "Confirm reactivate",
    expectedResult: "Toast conflict message; list refreshes",
    priority: "Medium",
    type: "API",
    automated: "Yes (isExpiredReactivateConflictError)",
  },
  {
    id: id(),
    module: "Reactivate — missing product id",
    scenario: "EOI toggle disabled when productMongoId missing",
    preconditions: "List API omits _id",
    testData: "EOI row without id",
    steps: "Expand URN",
    expectedResult: "Toggle disabled; toast if forced",
    priority: "Medium",
    type: "UI",
    automated: "Manual",
  },
  {
    id: id(),
    module: "Certified list",
    scenario: "Reactivated product appears under Certified Products",
    preconditions: "Successful reactivate",
    testData: "Same URN/EOI",
    steps: "Open Certified Products; search URN",
    expectedResult: "Product visible with Certified status",
    priority: "High",
    type: "E2E",
    automated: "Manual",
  },
];

const coverage = [
  { Area: "List status mapping", Unit: "expiredProducts.test.ts", E2E: "Manual" },
  { Area: "applyExpiredListStatusLabels", Unit: "expiredProducts.test.ts", E2E: "—" },
  { Area: "reactivateExpiredProduct", Unit: "expiredProducts.test.ts", E2E: "Manual" },
  { Area: "reactivateExpiredUrn", Unit: "expiredProducts.test.ts", E2E: "Manual" },
  { Area: "Confirm modal", Unit: "—", E2E: "Manual" },
  { Area: "RBAC products.update", Unit: "—", E2E: "Manual" },
];

const catalogHeader = [
  "TestCaseID",
  "Module",
  "Scenario",
  "Preconditions",
  "TestData",
  "Steps",
  "ExpectedResult",
  "Priority",
  "Type",
  "Automated",
];

const catalogRows = cases.map((c) => ({
  TestCaseID: c.id,
  Module: c.module,
  Scenario: c.scenario,
  Preconditions: c.preconditions,
  TestData: c.testData,
  Steps: c.steps,
  ExpectedResult: c.expectedResult,
  Priority: c.priority,
  Type: c.type,
  Automated: c.automated,
}));

fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
const wb = xlsx.utils.book_new();
xlsx.utils.book_append_sheet(wb, xlsx.utils.json_to_sheet(catalogRows, { header: catalogHeader }), "Scenario Catalog");
xlsx.utils.book_append_sheet(wb, xlsx.utils.json_to_sheet(coverage), "Coverage Matrix");
xlsx.writeFile(wb, OUTPUT_PATH);
console.log(`Scenario catalog: ${OUTPUT_PATH} (${cases.length} cases)`);
