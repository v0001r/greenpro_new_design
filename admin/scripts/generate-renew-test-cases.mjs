/**
 * Renewal process — scenario catalog (manual + coverage matrix).
 * Run from admin/: npm run report:renew:excel
 */
import fs from "node:fs";
import path from "node:path";
import xlsx from "xlsx";

const ROOT = process.cwd();
const OUTPUT_PATH = path.join(ROOT, "playwright-report", "renew-test-cases.xlsx");

let n = 0;
function id(prefix = "REN") {
  n += 1;
  return `${prefix}-${String(n).padStart(3, "0")}`;
}

const cases = [
  {
    id: id(),
    module: "Quick View",
    scenario: "Workflow shows correct step for urn_status 12–17 and 11",
    preconditions: "URN in renew flow; admin renew shell loaded",
    testData: "URN-20260528142848",
    steps: "Open Quick View; verify workflow bar matches urn_status",
    expectedResult: "Badge and stepper align with payment pending / review / completed",
    priority: "High",
    type: "UI",
    automated: "Partial (renewCycleContext unit)",
  },
  {
    id: id(),
    module: "Quick View",
    scenario: "Certified products only in list; rejected EOI hidden from plants",
    preconditions: "URN has certified + rejected EOIs",
    testData: "GPPMI003030 rejected, GPPMI003026 certified",
    steps: "Open Quick View products and manufacturing plants",
    expectedResult: "Rejected EOI not in plants list",
    priority: "High",
    type: "Data filter",
    automated: "Yes (renewProcessBundles)",
  },
  {
    id: id(),
    module: "Quick View",
    scenario: "Resend to vendor (status 15 → 16)",
    preconditions: "urn_status 15",
    testData: "Active renewalCycleId",
    steps: "Click Resend to vendor; confirm",
    expectedResult: "PATCH /renew/urn-status with 16; panel stays visible",
    priority: "High",
    type: "API + UI",
    automated: "Manual E2E",
  },
  {
    id: id(),
    module: "Quick View",
    scenario: "Submit for final review redirects to Certified Products",
    preconditions: "urn_status 15; all tabs reviewed",
    testData: "renewalCycleId on PATCH",
    steps: "Submit for final review",
    expectedResult: "Success toast; redirect /dashboard/products/certified",
    priority: "High",
    type: "API + UI",
    automated: "Manual E2E",
  },
  {
    id: id(),
    module: "Payment",
    scenario: "New cycle shows create fee form (no prior cycle payment)",
    preconditions: "Test renewal started cycle 2+; backend returns payments: []",
    testData: "renewalCycleId on GET quick-view",
    steps: "Open Payment tab after test validity update",
    expectedResult: "Empty fee form; not cycle-1 Payment Approved",
    priority: "Critical",
    type: "Regression",
    automated: "Partial (payments.test.ts)",
  },
  {
    id: id(),
    module: "Payment",
    scenario: "Create renewal fee with renewalCycleId",
    preconditions: "urn_status 12; no payment row for cycle",
    testData: "POST /payments multipart",
    steps: "Upload proposal; submit quoted/GST/TDS",
    expectedResult: "Payment row created for active cycle only",
    priority: "High",
    type: "API",
    automated: "Manual",
  },
  {
    id: id(),
    module: "Payment",
    scenario: "Approve payment moves urn_status to 14",
    preconditions: "Payment status 1 (pending)",
    testData: "PATCH /payments + PATCH /renew/urn-status",
    steps: "Approve payment",
    expectedResult: "Payment Approved; urn_status 14",
    priority: "High",
    type: "API",
    automated: "Manual",
  },
  {
    id: id(),
    module: "Product Performance",
    scenario: "Performance tab loads cycle-scoped testReports",
    preconditions: "Vendor saved performance for cycle",
    testData: "GET with renewalCycleId",
    steps: "Open Product Performance tab",
    expectedResult: "Rows match GET /renew/process-product-performance",
    priority: "High",
    type: "API",
    automated: "Vendor hydration tests",
  },
  {
    id: id(),
    module: "Manufacturing",
    scenario: "Single manufacturing unit accordion (no duplicate units)",
    preconditions: "One certified plant",
    testData: "process_mp + process_renew same plant",
    steps: "Open Manufacturing tab",
    expectedResult: "One unit card",
    priority: "High",
    type: "UI",
    automated: "Yes (bundles + MFG dedupe)",
  },
  {
    id: id(),
    module: "Waste Management",
    scenario: "WM metrics and documents for active cycle only",
    preconditions: "Prior cycle had WM docs",
    testData: "renewalCycleId on details",
    steps: "Open Waste Management tab after new test cycle",
    expectedResult: "Empty or new-cycle docs only",
    priority: "High",
    type: "Regression",
    automated: "Partial",
  },
  {
    id: id(),
    module: "Innovation",
    scenario: "Innovation documents scoped to renewalCycleId",
    preconditions: "New test cycle",
    testData: "Document stream renewalCycleId",
    steps: "Open Innovation tab",
    expectedResult: "No prior-cycle files in main table",
    priority: "Medium",
    type: "Regression",
    automated: "Manual",
  },
  {
    id: id(),
    module: "Product Discontinue",
    scenario: "Toggle certified product to discontinued",
    preconditions: "Product status 2",
    testData: "Product discontinue API",
    steps: "Toggle switch; confirm",
    expectedResult: "Status 4; switch reflects discontinued",
    priority: "Medium",
    type: "UI + API",
    automated: "Yes (productDiscontinue.test.ts)",
  },
  {
    id: id(),
    module: "Test Renewal (admin)",
    scenario: "Update valid till starts new cycle",
    preconditions: "URN recently completed cycle 1",
    testData: "PATCH /renew/admin/test-validity",
    steps: "Test Renewal page; set date; Update",
    expectedResult: "cycleNo+1; urn_status 12; snapshot updated",
    priority: "Critical",
    type: "API",
    automated: "Manual",
  },
  {
    id: id(),
    module: "Routing",
    scenario: "Renew page URL uses single /admin prefix",
    preconditions: "basePath /admin",
    testData: "/admin/dashboard/products/renew/urn/.../quick-view",
    steps: "Navigate from Renew Products list",
    expectedResult: "HTML page loads; not Nest JSON 404",
    priority: "Critical",
    type: "Regression",
    automated: "Manual",
  },
  {
    id: id(),
    module: "API URL",
    scenario: "Quick-view XHR hits /renew/admin/quick-view not dashboard path",
    preconditions: "NEXT_PUBLIC_API_URL=3000",
    testData: "DevTools Network",
    steps: "Load renew Quick View",
    expectedResult: "Request URL contains /renew/admin/quick-view/",
    priority: "Critical",
    type: "API",
    automated: "Manual",
  },
  {
    id: id(),
    module: "Admin comments",
    scenario: "Submit process comment per section with renewalCycleId",
    preconditions: "urn_status 15",
    testData: "POST /renew/admin/process-comments",
    steps: "Enter comment; Submit on Performance tab",
    expectedResult: "200; comment persists on refresh",
    priority: "High",
    type: "API",
    automated: "Manual",
  },
];

const coverage = [
  { Area: "Quick view — cycle / status", AdminUnit: "renewCycleContext", VendorUnit: "—", ManualE2E: "Yes" },
  { Area: "Quick view — certified / rejected filter", AdminUnit: "renewProcessBundles", VendorUnit: "—", ManualE2E: "Yes" },
  { Area: "Payment — cycle scope", AdminUnit: "payments", VendorUnit: "—", ManualE2E: "Yes" },
  { Area: "Product performance", AdminUnit: "—", VendorUnit: "renewProductPerformance*", ManualE2E: "Yes" },
  { Area: "Manufacturing / WM dedupe", AdminUnit: "bundles + MFG aggregate", VendorUnit: "renewDetailsShape", ManualE2E: "Yes" },
  { Area: "Product discontinue", AdminUnit: "productDiscontinue", VendorUnit: "—", ManualE2E: "Yes" },
  { Area: "Test validity new cycle", AdminUnit: "—", VendorUnit: "—", ManualE2E: "Yes" },
  { Area: "Final review completion", AdminUnit: "—", VendorUnit: "—", ManualE2E: "Yes" },
  { Area: "API routing / proxy", AdminUnit: "—", VendorUnit: "—", ManualE2E: "Yes" },
];

const wb = xlsx.utils.book_new();
xlsx.utils.book_append_sheet(wb, xlsx.utils.json_to_sheet(cases), "Scenario Catalog");
xlsx.utils.book_append_sheet(wb, xlsx.utils.json_to_sheet(coverage), "Coverage Matrix");
xlsx.utils.book_append_sheet(
  wb,
  xlsx.utils.json_to_sheet([
    { Metric: "Scenario catalog count", Value: cases.length },
    { Metric: "Generated", Value: new Date().toISOString() },
    { Metric: "Reference", Value: "admin/docs/RENEW-UNIT-TEST-REPORT.md" },
  ]),
  "Summary"
);

fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
xlsx.writeFile(wb, OUTPUT_PATH);
console.log(`Scenario catalog Excel: ${OUTPUT_PATH} (${cases.length} cases)`);
