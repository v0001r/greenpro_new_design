/**
 * Manual test catalog for admin Registration Fee form (URN Payment tab).
 * Run from admin/: npm run report:registration-fee:excel
 */
import fs from "node:fs";
import path from "node:path";
import xlsx from "xlsx";

const ROOT = process.cwd();
const OUTPUT_PATH = path.join(
  ROOT,
  "playwright-report",
  "registration-fee-test-cases.xlsx"
);

let n = 0;
function id(prefix = "RF") {
  n += 1;
  return `${prefix}-${String(n).padStart(3, "0")}`;
}

const cases = [
  {
    id: id(),
    module: "Registration Fee",
    scenario: "Form visible when URN status is registration pending and no registration payment",
    preconditions: "Admin on URN process → Payment tab; urnStatus = registration pending; no registration payment row",
    testData: "URN with vendor id present",
    steps: "Open Payment tab; confirm Registration Fee card with proposal upload and amount fields",
    expectedResult: "Registration Fee form shown; Submit disabled until valid",
    priority: "High",
    type: "UIBehavior",
  },
  {
    id: id(),
    module: "Registration Fee",
    scenario: "Proposal file upload accepts PDF, images, Word",
    preconditions: "Registration assign form visible",
    testData: "proposal.pdf, photo.jpg, GreenCo_SMTP_Issue.docx",
    steps: "Upload each allowed type via Proposal file input",
    expectedResult: "File name shown; accept attribute allows .pdf,.png,.jpg,.jpeg,.webp,.doc,.docx",
    priority: "High",
    type: "Positive",
  },
  {
    id: id(),
    module: "Registration Fee",
    scenario: "Quoted amount placeholder and numeric validation",
    preconditions: "Form visible",
    testData: "Empty, abc, 0, 1000, 100.99, 100.999",
    steps: "Enter values in Quoted amount; observe Submit state and toasts on submit",
    expectedResult: "Only positive numbers with max 2 decimals enable valid submit; invalid shows error toast",
    priority: "High",
    type: "Validation",
  },
  {
    id: id(),
    module: "Registration Fee",
    scenario: "Auto-fill GST (8%) and TDS (18%) when quote length > 2",
    preconditions: "Form visible",
    testData: "Quoted amount: 1000",
    steps: "Enter 1000 in Quoted amount; observe GST and TDS fields",
    expectedResult: "GST = 80, TDS = 180 (read-only auto calculation per product rules)",
    priority: "High",
    type: "Calculation",
  },
  {
    id: id(),
    module: "Registration Fee",
    scenario: "Total amount = Quoted + GST − TDS",
    preconditions: "Quote 1000, GST 80, TDS 180",
    testData: "As above",
    steps: "Verify Total amount read-only field",
    expectedResult: "Total displays 900; cannot edit Total directly",
    priority: "High",
    type: "Calculation",
  },
  {
    id: id(),
    module: "Registration Fee",
    scenario: "Submit disabled without proposal file",
    preconditions: "Valid amounts entered; no file selected",
    testData: "quote 5000, gst/tds auto",
    steps: "Leave proposal empty; check Submit button",
    expectedResult: "Submit remains disabled",
    priority: "High",
    type: "Validation",
  },
  {
    id: id(),
    module: "Registration Fee",
    scenario: "Successful submit creates registration payment",
    preconditions: "Valid form; POST /api/admin/payments succeeds",
    testData: "proposal.pdf, quote 5000",
    steps: "Click Submit; wait for success",
    expectedResult: "Success alert; form clears; registration fee card appears; tab stays on Payment",
    priority: "High",
    type: "Positive",
  },
  {
    id: id(),
    module: "Registration Fee",
    scenario: "Submit payload includes multipart fields",
    preconditions: "Network tab or API mock",
    testData: "urnNo, vendorId, paymentType=registration, quoteAmount, quoteGstAmount, quoteTdsAmount, quoteTotal, proposal_file",
    steps: "Submit valid form; inspect request body",
    expectedResult: "FormData contains all fields with numeric amounts as strings",
    priority: "Medium",
    type: "Integration",
  },
  {
    id: id(),
    module: "Registration Fee",
    scenario: "Negative GST or TDS blocked",
    preconditions: "Manual override of GST/TDS fields if editable",
    testData: "GST -1",
    steps: "Attempt submit with negative GST",
    expectedResult: "Toast: GST cannot be negative; submit blocked",
    priority: "Medium",
    type: "Validation",
  },
  {
    id: id(),
    module: "Registration Fee",
    scenario: "Re-upload proposal after vendor rejection",
    preconditions: "Registration payment exists; vendor rejected proposal",
    testData: "New proposal file and revised quote",
    steps: "Use re-upload flow on Payment tab",
    expectedResult: "PATCH with new proposal and amounts succeeds",
    priority: "Medium",
    type: "Positive",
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
  "AutomatedUnitTest",
];

const rows = cases.map((c) => ({
  ...c,
  AutomatedUnitTest: "See registration-fee-unit-test-report.xlsx",
}));

const wb = xlsx.utils.book_new();
const ws = xlsx.utils.json_to_sheet(rows, { header });
ws["!cols"] = [
  { wch: 10 },
  { wch: 18 },
  { wch: 42 },
  { wch: 36 },
  { wch: 28 },
  { wch: 36 },
  { wch: 40 },
  { wch: 10 },
  { wch: 14 },
  { wch: 36 },
];
xlsx.utils.book_append_sheet(wb, ws, "Manual Test Cases");

const summary = [
  { Metric: "Total manual cases", Value: cases.length },
  { Metric: "Module", Value: "Admin → URN Process → Payment → Registration Fee" },
  { Metric: "Unit test file", Value: "lib/registrationFeeForm.test.ts" },
];
xlsx.utils.book_append_sheet(wb, xlsx.utils.json_to_sheet(summary), "Summary");

fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
xlsx.writeFile(wb, OUTPUT_PATH);
console.log(`Excel written: ${OUTPUT_PATH}`);
