/**
 * Generates vendor Multiple Product Registration (bulk Excel upload) manual test cases as .xlsx
 * with columns: TestCaseID, Module, Scenario, Preconditions, TestData, Steps, ExpectedResult,
 * Priority, Type.
 *
 * Run from vendor/: npm run report:bulk-product
 */
import fs from "node:fs";
import path from "node:path";
import xlsx from "xlsx";

const ROOT = process.cwd();
const OUTPUT_DIR = path.join(ROOT, "reports");
const OUTPUT_PATH = path.join(
  OUTPUT_DIR,
  "bulk-product-upload-test-cases.xlsx"
);

const MODULE = "Multiple Product Registration (Bulk Upload)";
const INCLUDE_STATUS = process.argv.includes("--with-status");

let n = 0;
function id() {
  n += 1;
  return `BPR-${String(n).padStart(3, "0")}`;
}

const cases = [
  {
    id: id(),
    scenario: "Render multiple product registration page shell",
    preconditions:
      "Vendor user authenticated with active manufacturer and vendor status; route /vendor/product-registration/multiple reachable",
    testData: "N/A",
    steps:
      "Open Product Registration > Multiple Product from sidebar or direct URL; wait for main layout, breadcrumb, and form card",
    expectedResult:
      "Page title Multiple Product Registration, breadcrumb trail, and white form card render without error",
    priority: "High",
    type: "Positive",
  },
  {
    id: id(),
    scenario: "Category dropdown disabled until bulk upload rules are downloaded",
    preconditions: "Fresh visit to multiple product page; rules not downloaded in current session",
    testData: "N/A",
    steps:
      "Open page without clicking Download Bulk Upload Rules; attempt to open Category dropdown",
    expectedResult:
      "Category control disabled; helper text explains rules must be downloaded first",
    priority: "High",
    type: "UIBehavior",
  },
  {
    id: id(),
    scenario: "Download bulk upload rules enables category selection",
    preconditions: "Category dropdown initially disabled",
    testData: "Valid rules document URL",
    steps: "Click Download Bulk Upload Rules; wait for download; open Category dropdown",
    expectedResult:
      "Rules file downloads; category dropdown becomes enabled and searchable",
    priority: "High",
    type: "Positive",
  },
  {
    id: id(),
    scenario: "Download sample Excel file",
    preconditions: "Multiple product page loaded",
    testData: "Sample Excel asset available",
    steps: "Click Download Sample Excel",
    expectedResult: "Sample .xlsx file downloads with expected bulk upload column headers",
    priority: "Medium",
    type: "Positive",
  },
  {
    id: id(),
    scenario: "Upload section hidden until category is selected",
    preconditions: "Bulk rules downloaded; category not selected",
    testData: "N/A",
    steps: "Inspect page after enabling category without choosing a value",
    expectedResult: "Upload Excel File section is not shown until a category is selected",
    priority: "High",
    type: "UIBehavior",
  },
  {
    id: id(),
    scenario: "Upload section appears after category selection",
    preconditions: "Bulk rules downloaded; categories API returns at least one category",
    testData: "Valid categoryId",
    steps: "Select a category from dropdown",
    expectedResult:
      "Upload Excel File section appears with Choose Excel File control and accepted-format helper text",
    priority: "High",
    type: "Positive",
  },
  {
    id: id(),
    scenario: "Reject non-Excel file extension",
    preconditions: "Category selected; upload section visible",
    testData: "File named notes.txt or image.png",
    steps: "Choose a non-.xlsx/.xls file via file picker",
    expectedResult:
      "Toast Please upload a valid Excel file (.xlsx or .xls); file input cleared; preview not updated",
    priority: "High",
    type: "Negative",
  },
  {
    id: id(),
    scenario: "Reject Excel file larger than 5 MB",
    preconditions: "Category selected; upload section visible",
    testData: "Valid .xlsx file with size greater than 5 MB",
    steps: "Choose oversized Excel file",
    expectedResult:
      "Toast Excel file must be 5 MB or smaller; file input cleared; preview not updated",
    priority: "High",
    type: "Negative",
  },
  {
    id: id(),
    scenario: "Accept Excel file within 5 MB limit",
    preconditions: "Category selected; valid sample workbook under 5 MB",
    testData: "Valid .xlsx under 5 MB with at least one product row",
    steps: "Upload sample workbook",
    expectedResult:
      "File name shown beside upload button; parsing progress message appears; preview loads after validation",
    priority: "High",
    type: "Positive",
  },
  {
    id: id(),
    scenario: "Reject empty Excel workbook",
    preconditions: "Category selected",
    testData: "Workbook with no data rows",
    steps: "Upload empty sheet",
    expectedResult: "Toast Excel file is empty; parsing progress cleared; preview not shown",
    priority: "High",
    type: "Negative",
  },
  {
    id: id(),
    scenario: "Parsing progress messages during upload",
    preconditions: "Valid workbook selected",
    testData: "Sample file with multiple products and plants",
    steps: "Upload file and observe status text under upload control",
    expectedResult:
      "Progress text moves through reading, parsing, and checking countries/states before preview renders",
    priority: "Medium",
    type: "UIBehavior",
  },
  {
    id: id(),
    scenario: "Preview summary shows product and plant counts",
    preconditions: "Valid workbook uploaded successfully",
    testData: "Workbook with known product and plant counts",
    steps: "Open preview header after upload completes",
    expectedResult:
      "Preview Products section shows N products, M plants matching parsed preview rows",
    priority: "High",
    type: "Positive",
  },
  {
    id: id(),
    scenario: "Plants without country are excluded from preview",
    preconditions: "Workbook contains plant columns missing country for one or more plant indexes",
    testData: "Row with PLANT NAME 2 filled but COUNTRY 2 blank",
    steps: "Upload workbook; inspect upload helper area and preview table",
    expectedResult:
      "Excluded plant count shown under upload section; excluded plants do not appear in preview table",
    priority: "High",
    type: "Negative",
  },
  {
    id: id(),
    scenario: "Preview issue count shown separately from excluded plant message",
    preconditions: "Workbook uploaded with both excluded plants and field validation issues",
    testData: "Mixed valid and invalid rows",
    steps: "Inspect preview header and upload section after parsing",
    expectedResult:
      "Removed-plant message stays under upload section; preview header shows only reviewable validation issue count",
    priority: "Medium",
    type: "UIBehavior",
  },
  {
    id: id(),
    scenario: "Multiple plants from one Excel row are grouped under one product",
    preconditions: "Workbook uses PLANT NAME 1, PLANT NAME 2, PLANT NAME 3 columns on same row",
    testData: "One product row with three plant column sets",
    steps: "Upload workbook; inspect preview table rowSpan for product name and details",
    expectedResult:
      "Single product row group displays all plants from that Excel row under one product name",
    priority: "High",
    type: "Positive",
  },
  {
    id: id(),
    scenario: "Duplicate product name across separate Excel rows is flagged",
    preconditions: "Workbook contains two rows with the same Product Name",
    testData: "Row 1 Product A; Row 2 Product A with different plants",
    steps: "Upload workbook; inspect product name cells in preview",
    expectedResult:
      "Both products show This product name appears more than once in the uploaded file",
    priority: "High",
    type: "Negative",
  },
  {
    id: id(),
    scenario: "Product row with no plants remains in preview with plant requirement error",
    preconditions: "Workbook row has Product Name but no valid plant columns",
    testData: "Product Name filled; plant columns empty or invalid",
    steps: "Upload workbook; locate product in preview",
    expectedResult:
      "Product appears with At least one plant is required and no editable plant cells",
    priority: "High",
    type: "Negative",
  },
  {
    id: id(),
    scenario: "Product name required validation in preview",
    preconditions: "Preview contains product with blank product name if present in parsed data",
    testData: "Missing or blank Product Name column value",
    steps: "Upload workbook missing product name on a row that still reaches preview",
    expectedResult:
      "Product name is required shown on affected preview product",
    priority: "High",
    type: "Negative",
  },
  {
    id: id(),
    scenario: "Product name minimum length validation",
    preconditions: "Preview loaded with short product name",
    testData: "Product Name with fewer than 3 characters after trim",
    steps: "Upload workbook; inspect product name error in preview",
    expectedResult: "Product name must be at least 3 characters shown on affected product",
    priority: "High",
    type: "Negative",
  },
  {
    id: id(),
    scenario: "Product name maximum length validation",
    preconditions: "Preview loaded with long product name",
    testData: "Product Name longer than 75 characters",
    steps: "Upload workbook; inspect product name error in preview",
    expectedResult: "Product name must be 75 characters or less shown on affected product",
    priority: "High",
    type: "Negative",
  },
  {
    id: id(),
    scenario: "Product name rejects leading or trailing spaces",
    preconditions: "Preview loaded with padded product name",
    testData: "Product Name with spaces before or after text",
    steps: "Upload workbook; inspect product name error in preview",
    expectedResult:
      "Remove spaces from the start or end of the product name shown on affected product",
    priority: "High",
    type: "Negative",
  },
  {
    id: id(),
    scenario: "Product name rejects consecutive spaces",
    preconditions: "Preview loaded with double-space product name",
    testData: "Product Name containing two or more consecutive spaces",
    steps: "Upload workbook; inspect product name error in preview",
    expectedResult: "Only one space is allowed at a time shown on affected product",
    priority: "Medium",
    type: "Negative",
  },
  {
    id: id(),
    scenario: "Product name rejects disallowed special characters",
    preconditions: "Preview loaded with invalid product name characters",
    testData: "Product Name containing @ or other disallowed symbols",
    steps: "Upload workbook; inspect product name error in preview",
    expectedResult:
      "Per-character or charset error such as @ is not allowed or only letters, numbers, spaces, hyphen, and ampersand are allowed",
    priority: "High",
    type: "Negative",
  },
  {
    id: id(),
    scenario: "Product name rejects HTML and script content",
    preconditions: "Preview loaded with XSS-like product name",
    testData: "Product Name containing <script> or HTML tags",
    steps: "Upload workbook; inspect product name error in preview",
    expectedResult: "HTML tags are not allowed or Script content is not allowed on affected product",
    priority: "High",
    type: "Security",
  },
  {
    id: id(),
    scenario: "Product description required validation",
    preconditions: "Preview loaded with missing product details",
    testData: "Blank Product Details for a parsed product",
    steps: "Upload workbook; inspect product details error in preview",
    expectedResult: "Product description is required shown on affected product",
    priority: "High",
    type: "Negative",
  },
  {
    id: id(),
    scenario: "Product description minimum length validation",
    preconditions: "Preview loaded with short product details",
    testData: "Product Details shorter than 10 characters",
    steps: "Upload workbook; inspect product details error in preview",
    expectedResult:
      "Product description must be at least 10 characters shown on affected product",
    priority: "High",
    type: "Negative",
  },
  {
    id: id(),
    scenario: "Plant name required validation",
    preconditions: "Preview loaded with blank plant name",
    testData: "Plant row with empty PLANT NAME value",
    steps: "Upload workbook; inspect plant name cell error",
    expectedResult: "Plant name is required shown on affected plant row",
    priority: "High",
    type: "Negative",
  },
  {
    id: id(),
    scenario: "Plant name minimum length validation",
    preconditions: "Preview loaded with one-character plant name",
    testData: "Plant name shorter than 3 characters",
    steps: "Upload workbook; inspect plant name error",
    expectedResult: "Plant name must be at least 3 characters shown on affected plant row",
    priority: "High",
    type: "Negative",
  },
  {
    id: id(),
    scenario: "Duplicate plant name within same product is rejected",
    preconditions: "Preview loaded with repeated plant names under one product",
    testData: "Two plants with identical plant name on same product row group",
    steps: "Upload workbook; inspect duplicate plant rows",
    expectedResult: "Duplicate plant name is not allowed shown on affected plant row",
    priority: "High",
    type: "Negative",
  },
  {
    id: id(),
    scenario: "Plant address required validation",
    preconditions: "Preview loaded with blank plant address",
    testData: "Plant row with empty PLANT ADDRESS value",
    steps: "Upload workbook; inspect plant address error",
    expectedResult: "Plant address is required shown on affected plant row",
    priority: "High",
    type: "Negative",
  },
  {
    id: id(),
    scenario: "Plant address minimum length validation",
    preconditions: "Preview loaded with short plant address",
    testData: "Plant address shorter than 3 characters",
    steps: "Upload workbook; inspect plant address error",
    expectedResult: "Plant address must be at least 3 characters shown on affected plant row",
    priority: "High",
    type: "Negative",
  },
  {
    id: id(),
    scenario: "Plant address maximum length validation",
    preconditions: "Preview loaded with long plant address",
    testData: "Plant address longer than 100 characters",
    steps: "Upload workbook; inspect plant address error",
    expectedResult: "Plant address must be 100 characters or less shown on affected plant row",
    priority: "High",
    type: "Negative",
  },
  {
    id: id(),
    scenario: "Duplicate plant address within same product is rejected",
    preconditions: "Preview loaded with repeated plant addresses under one product",
    testData: "Two plants with identical address on same product row group",
    steps: "Upload workbook; inspect duplicate address rows",
    expectedResult: "Duplicate plant address is not allowed shown on affected plant row",
    priority: "High",
    type: "Negative",
  },
  {
    id: id(),
    scenario: "Country required validation on preview plant row",
    preconditions: "Preview loaded with blank country on an included plant row",
    testData: "Plant row present in preview with empty country cell",
    steps: "Clear or upload country as blank where row is still included; inspect country cell",
    expectedResult: "Country is required shown on affected plant row",
    priority: "High",
    type: "Negative",
  },
  {
    id: id(),
    scenario: "Unknown country is rejected with user-friendly message",
    preconditions: "Countries master loaded; preview contains invalid country text",
    testData: "Country value such as Indiaokj",
    steps: "Upload workbook; inspect country error on affected plant row",
    expectedResult:
      "Country \"<value>\" is not listed in our country list shown on affected plant row",
    priority: "High",
    type: "Negative",
  },
  {
    id: id(),
    scenario: "State required validation on preview plant row",
    preconditions: "Preview loaded with blank state",
    testData: "Plant row with empty STATE value",
    steps: "Upload workbook; inspect state error",
    expectedResult: "State is required shown on affected plant row",
    priority: "High",
    type: "Negative",
  },
  {
    id: id(),
    scenario: "State format rejects non-letter characters",
    preconditions: "Preview loaded with invalid state format",
    testData: "State value containing digits or symbols",
    steps: "Upload workbook; inspect state error",
    expectedResult: "State can contain only letters and spaces shown on affected plant row",
    priority: "High",
    type: "Negative",
  },
  {
    id: id(),
    scenario: "State cannot be validated before valid country is entered",
    preconditions: "Preview row has invalid or unknown country and state text",
    testData: "Country Indiaokj with state Odisfrrdr",
    steps: "Upload workbook; inspect state error while country remains invalid",
    expectedResult:
      "Please enter a valid country before we can check state \"<state>\" shown on affected plant row",
    priority: "High",
    type: "Negative",
  },
  {
    id: id(),
    scenario: "State must match selected country list",
    preconditions: "Valid country selected; state master loaded for that country",
    testData: "Country India with invalid state such as Maharastra typo or Odisfrrdr",
    steps: "Upload workbook; inspect state error for valid country",
    expectedResult:
      "State \"<value>\" is not listed for <country> shown on affected plant row",
    priority: "High",
    type: "Negative",
  },
  {
    id: id(),
    scenario: "City required validation",
    preconditions: "Preview loaded with blank city",
    testData: "Plant row with empty CITY value",
    steps: "Upload workbook; inspect city error",
    expectedResult: "City is required shown on affected plant row",
    priority: "High",
    type: "Negative",
  },
  {
    id: id(),
    scenario: "City rejects numbers-only values",
    preconditions: "Preview loaded with numeric-only city",
    testData: "City value 12345",
    steps: "Upload workbook; inspect city error",
    expectedResult: "City cannot contain only numbers shown on affected plant row",
    priority: "High",
    type: "Negative",
  },
  {
    id: id(),
    scenario: "City rejects special-characters-only values",
    preconditions: "Preview loaded with punctuation-only city",
    testData: "City value @@@ or ---",
    steps: "Upload workbook; inspect city error",
    expectedResult:
      "City cannot contain only special characters shown on affected plant row",
    priority: "High",
    type: "Negative",
  },
  {
    id: id(),
    scenario: "City rejects disallowed character set",
    preconditions: "Preview loaded with digits mixed into city text",
    testData: "City value such as City1",
    steps: "Upload workbook; inspect city error",
    expectedResult:
      "Only letters, spaces, hyphen, ampersand, and apostrophe are allowed shown on affected plant row",
    priority: "Medium",
    type: "Negative",
  },
  {
    id: id(),
    scenario: "Preview plant fields are editable and revalidated on blur",
    preconditions: "Preview loaded with at least one plant row",
    testData: "Valid plant row with editable cells",
    steps:
      "Edit plant name, address, country, state, or city in preview; tab or blur out of field",
    expectedResult:
      "Updated value remains in cell; field and geography validation rerun; errors clear or update accordingly",
    priority: "High",
    type: "Positive",
  },
  {
    id: id(),
    scenario: "Preview shows validating countries and states status",
    preconditions: "Workbook uploaded; geography validation in progress or rerun after edit",
    testData: "Preview with country/state master lookups",
    steps: "Upload or edit country/state and observe preview header during async validation",
    expectedResult: "Checking countries and states... message shown while validation is running",
    priority: "Medium",
    type: "UIBehavior",
  },
  {
    id: id(),
    scenario: "Submit Products disabled while preview has blocking errors",
    preconditions: "Preview issue count greater than zero",
    testData: "Workbook with one or more invalid rows",
    steps: "Inspect Submit Products button after preview validation completes",
    expectedResult:
      "Submit Products disabled or blocked; issue count remains visible in preview header",
    priority: "High",
    type: "Negative",
  },
  {
    id: id(),
    scenario: "Submit blocked with first preview error surfaced in toast",
    preconditions: "Preview appears valid visually but blocking error remains after refresh",
    testData: "Any remaining blocking validation error",
    steps: "Click Submit Products",
    expectedResult:
      "Toast shows first blocking error in product/plant context; bulk registration API not called",
    priority: "High",
    type: "Negative",
  },
  {
    id: id(),
    scenario: "Submit requires category even when preview is loaded",
    preconditions: "Preview loaded; category cleared or missing",
    testData: "Parsed products present without selected category",
    steps: "Clear category if possible or simulate missing category; click Submit Products",
    expectedResult: "Toast Please select a category; registration API not called",
    priority: "High",
    type: "Negative",
  },
  {
    id: id(),
    scenario: "Successful bulk registration resets form",
    preconditions: "All preview rows valid; bulk register API returns success",
    testData: "Clean workbook and valid categoryId",
    steps: "Upload valid workbook; click Submit Products; wait for success response",
    expectedResult:
      "Success toast with registered product count; category, file, preview, and excluded-plant count reset",
    priority: "High",
    type: "Positive",
  },
  {
    id: id(),
    scenario: "Bulk registration API failure surfaces server message",
    preconditions: "Preview valid; bulk register API returns 4xx/5xx with message body",
    testData: "HTTP error response with message field",
    steps: "Submit valid preview; observe toast or error handling",
    expectedResult:
      "User-visible failure message from API or generic Failed to register products; preview data retained",
    priority: "High",
    type: "Negative",
  },
  {
    id: id(),
    scenario: "Delete product from preview requires confirmation",
    preconditions: "Preview contains at least one product with plants",
    testData: "Any preview product row group",
    steps: "Click delete icon on a product; cancel dialog; click delete again and confirm",
    expectedResult:
      "Confirmation dialog names product and plant count; cancel keeps product; confirm removes product and shows success toast",
    priority: "High",
    type: "UIBehavior",
  },
  {
    id: id(),
    scenario: "Submission payload uses normalized product names and resolved geography IDs",
    preconditions: "Clean preview ready to submit; network tab or API mock available",
    testData: "Valid workbook with matched country and state",
    steps: "Submit preview; inspect request body",
    expectedResult:
      "Payload contains products array with normalized productName, productDetails, and plants using countryId and stateId",
    priority: "High",
    type: "Contract",
  },
  {
    id: id(),
    scenario: "Re-upload replaces previous preview and excluded-plant count",
    preconditions: "Preview already loaded from first workbook",
    testData: "Second workbook with different counts and errors",
    steps: "Choose a new Excel file after an initial upload",
    expectedResult:
      "Previous preview replaced; excluded-plant count and issue count reflect only the latest file",
    priority: "Medium",
    type: "Positive",
  },
  {
    id: id(),
    scenario: "No valid products after upload shows appropriate error",
    preconditions: "Workbook contains only excluded or unparseable rows",
    testData: "Rows with plants missing country and no remaining valid products",
    steps: "Upload workbook with no previewable products",
    expectedResult:
      "Error toast explains removed plants and that no valid products remain, or generic no valid products message when applicable",
    priority: "High",
    type: "Negative",
  },
  {
    id: id(),
    scenario: "Preview ready state when all rows are valid",
    preconditions: "Workbook with only valid rows after geography validation",
    testData: "Clean sample workbook",
    steps: "Upload valid workbook; inspect preview header",
    expectedResult:
      "All preview rows are ready to submit message shown; issue count is zero; Submit Products enabled",
    priority: "High",
    type: "Positive",
  },
  {
    id: id(),
    scenario: "Category search filters dropdown options",
    preconditions: "Multiple categories returned from API; rules downloaded",
    testData: "Category list with distinct names",
    steps: "Open Category dropdown; type partial category name in search",
    expectedResult: "Dropdown list filters to matching category names only",
    priority: "Medium",
    type: "UIBehavior",
  },
  {
    id: id(),
    scenario: "Compact multiple product page matches single product visual hierarchy",
    preconditions: "Multiple product page loaded on desktop width",
    testData: "N/A",
    steps:
      "Compare card spacing, button styles, breadcrumbs, and section labels with single product page",
    expectedResult:
      "Multiple product page uses consistent PageShell, compact card, outline/primary actions, and field label styling",
    priority: "Low",
    type: "UIBehavior",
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
  { wch: 36 },
  { wch: 48 },
  { wch: 56 },
  { wch: 52 },
  { wch: 60 },
  { wch: 60 },
  { wch: 10 },
  { wch: 14 },
  ...(INCLUDE_STATUS ? [{ wch: 10 }] : []),
];
xlsx.utils.book_append_sheet(wb, ws, "Bulk Upload Test Cases");
fs.mkdirSync(OUTPUT_DIR, { recursive: true });
xlsx.writeFile(wb, OUTPUT_PATH);

console.log(`Excel written: ${OUTPUT_PATH}`);
console.log(`Rows: ${rows.length}; columns: ${header.join(", ")}`);
if (!INCLUDE_STATUS) {
  console.log(
    'Tip: add column "Status" with: node scripts/generate-bulk-product-upload-test-cases.mjs --with-status'
  );
}
