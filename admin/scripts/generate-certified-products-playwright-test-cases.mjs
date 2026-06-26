/**
 * QA-ready Playwright test catalog: Certified Products, Name Change, Passport, Summit.
 * Run from admin/: npm run report:certified-products:excel
 */
import fs from "node:fs";
import path from "node:path";
import xlsx from "xlsx";

const ROOT = process.cwd();
const REPORT_DIRS = [
  path.join(ROOT, "playwright-report"),
  path.join(ROOT, "..", ".git-pull-backup", "reports"),
];

/** One Excel workbook per QA module (Admin + Vendor tabs where applicable). */
const MODULE_WORKBOOKS = [
  {
    fileBase: "playwright-certified-products-test-cases",
    title: "Certified Products Management",
    adminRows: () => adminCertified,
    vendorRows: () => vendorCertified,
    adminSheet: "Admin_Test_Cases",
    vendorSheet: "Vendor_Test_Cases",
    automation: "admin/tests/certified-products-management.spec.ts; vendor/tests/certified-products-vendor.spec.ts",
  },
  {
    fileBase: "playwright-product-name-change-test-cases",
    title: "Product Name Change Workflow",
    adminRows: () => adminNameChange,
    vendorRows: () => vendorNameChange,
    adminSheet: "Admin_Test_Cases",
    vendorSheet: "Vendor_Test_Cases",
    automation: "admin/tests/product-name-change-workflow.spec.ts; vendor/tests/certified-products-vendor.spec.ts",
  },
  {
    fileBase: "playwright-product-passport-test-cases",
    title: "Product Passport Management",
    adminRows: () => adminPassport,
    vendorRows: () => vendorPassport,
    adminSheet: "Admin_Test_Cases",
    vendorSheet: "Vendor_Test_Cases",
    automation: "admin/tests/product-passport-management.spec.ts; vendor/tests/certified-products-vendor.spec.ts",
  },
  {
    fileBase: "playwright-summit-test-cases",
    title: "Summit CMS",
    adminRows: () => adminSummit,
    vendorRows: null,
    adminSheet: "Admin_Test_Cases",
    vendorSheet: null,
    automation: "admin/tests/summit-management.spec.ts",
  },
];

const COLUMNS = [
  "TC_ID",
  "Module",
  "Panel",
  "Title",
  "Preconditions",
  "Test Steps",
  "Expected Result",
  "Playwright Automation Notes",
  "Priority",
  "Test Type",
];

/** @param {Omit<Record<string,string>, 'TC_ID'> & { id: string }} row */
function tc(row) {
  return {
    TC_ID: row.id,
    Module: row.module,
    Panel: row.panel,
    Title: row.title,
    Preconditions: row.preconditions,
    "Test Steps": row.steps,
    "Expected Result": row.expected,
    "Playwright Automation Notes": row.automation,
    Priority: row.priority,
    "Test Type": row.type,
  };
}

const adminCertified = [
  tc({
    id: "CP-ADM-001",
    module: "Certified Products Management",
    panel: "Admin",
    title: "Load certified products hierarchy list",
    preconditions: "Staff user logged in; GET list API returns manufacturer-grouped certified products (productStatus 2).",
    steps: "Open Dashboard → Products → Certified Products; wait for list.",
    expected: "Page title 'Certified Products' visible; manufacturer rows with URN/EOI counts render.",
    automation: "admin/tests/certified-products-management.spec.ts — CP-ADM-001",
    priority: "High",
    type: "Positive",
  }),
  tc({
    id: "CP-ADM-002",
    module: "Certified Products Management",
    panel: "Admin",
    title: "Expand manufacturer and URN to show EOI table",
    preconditions: "List contains at least one manufacturer with one URN and EOI.",
    steps: "Click manufacturer row; click URN row; verify nested EOI columns.",
    expected: "EOI number, product name, category, status, and action icons visible.",
    automation: "admin/tests/certified-products-management.spec.ts — CP-ADM-002",
    priority: "High",
    type: "UIBehavior",
  }),
  tc({
    id: "CP-ADM-003",
    module: "Certified Products Management",
    panel: "Admin",
    title: "Search sends debounced query to list API",
    preconditions: "List page search input available.",
    steps: "Enter URN/EOI/product text in search; wait for reload.",
    expected: "POST /api/admin/products/list includes search param; table reflects filtered data.",
    automation: "admin/tests/certified-products-management.spec.ts — CP-ADM-003",
    priority: "Medium",
    type: "Positive",
  }),
  tc({
    id: "CP-ADM-004",
    module: "Certified Products Management",
    panel: "Admin",
    title: "View EOI opens read-only details modal",
    preconditions: "EOI row visible under expanded URN.",
    steps: 'Click "View EOI" action on EOI row.',
    expected: "Modal shows EOI number, product name, description, category, URN, and status.",
    automation: "admin/tests/certified-products-management.spec.ts — CP-ADM-004",
    priority: "High",
    type: "UIBehavior",
  }),
  tc({
    id: "CP-ADM-005",
    module: "Certified Products Management",
    panel: "Admin",
    title: "Edit certified product drawer opens with current values",
    preconditions: "Certified EOI row with valid Mongo product id.",
    steps: 'Click "Edit product"; verify drawer fields.',
    expected: "Edit Product Form shows product name, category, valid till, description prefilled.",
    automation: "admin/tests/certified-products-management.spec.ts — CP-ADM-005",
    priority: "High",
    type: "UIBehavior",
  }),
  tc({
    id: "CP-ADM-006",
    module: "Certified Products Management",
    panel: "Admin",
    title: "Edit certified product — validation blocks empty product name",
    preconditions: "Edit drawer open.",
    steps: "Clear product name; click Save.",
    expected: "Validation error; PATCH not sent; drawer remains open.",
    automation: "admin/tests/certified-products-management.spec.ts — CP-ADM-006",
    priority: "High",
    type: "Negative",
  }),
  tc({
    id: "CP-ADM-007",
    module: "Certified Products Management",
    panel: "Admin",
    title: "Edit certified product — successful PATCH multipart update",
    preconditions: "PATCH /api/admin/products/certified/{id} returns success.",
    steps: "Change name and valid till; Save.",
    expected: "Success toast; drawer closes; list reloads with updated values.",
    automation: "admin/tests/certified-products-management.spec.ts — CP-ADM-007",
    priority: "High",
    type: "Positive",
  }),
  tc({
    id: "CP-ADM-008",
    module: "Certified Products Management",
    panel: "Admin",
    title: "Navigate to read-only certified URN process page",
    preconditions: "URN details API returns product workflow data.",
    steps: 'Click "Go to URN Details" on URN row.',
    expected: "URL is /dashboard/products/certified/urn/{urn}; read-only process view loads.",
    automation: "admin/tests/certified-products-management.spec.ts — CP-ADM-008",
    priority: "High",
    type: "Positive",
  }),
  tc({
    id: "CP-ADM-009",
    module: "Certified Products Management",
    panel: "Admin",
    title: "Export certified products downloads spreadsheet",
    preconditions: "List total > 0; export API authorized.",
    steps: 'Click "Export"; wait for file download.',
    expected: ".xlsx file downloads without error toast.",
    automation: "admin/tests/certified-products-management.spec.ts — CP-ADM-009",
    priority: "Medium",
    type: "Positive",
  }),
  tc({
    id: "CP-ADM-010",
    module: "Certified Products Management",
    panel: "Admin",
    title: "Certified filters — category, country, state, city",
    preconditions: "Filters popover on certified list.",
    steps: "Open Filters; select category/country/state/city; Apply.",
    expected: "List POST payload includes filter fields; results refresh.",
    automation: "Manual / extend certified-products-management.spec.ts",
    priority: "Medium",
    type: "Positive",
  }),
];

const vendorCertified = [
  tc({
    id: "CP-VEN-001",
    module: "Certified Products Management",
    panel: "Vendor",
    title: "Vendor certified products page loads",
    preconditions: "Vendor logged in; certified list API returns products.",
    steps: "Open Certified Products from vendor menu.",
    expected: "Certified products heading and URN-grouped list visible.",
    automation: "vendor/tests/certified-products-vendor.spec.ts — CP-VEN-001",
    priority: "High",
    type: "Positive",
  }),
  tc({
    id: "CP-VEN-002",
    module: "Certified Products Management",
    panel: "Vendor",
    title: "Expand URN row shows nested EOI list",
    preconditions: "At least one certified URN in list.",
    steps: "Click URN row chevron/row.",
    expected: "Nested EOI table with product name and actions.",
    automation: "vendor/tests/certified-products-vendor.spec.ts — CP-VEN-002",
    priority: "High",
    type: "UIBehavior",
  }),
  tc({
    id: "CP-VEN-003",
    module: "Certified Products Management",
    panel: "Vendor",
    title: "View EOI opens details drawer",
    preconditions: "EOI row expanded.",
    steps: 'Click "View EOI".',
    expected: "Drawer shows product details, certificate preview, passport section.",
    automation: "vendor/tests/certified-products-vendor.spec.ts — CP-VEN-003",
    priority: "High",
    type: "UIBehavior",
  }),
  tc({
    id: "CP-VEN-004",
    module: "Certified Products Management",
    panel: "Vendor",
    title: "Edit certified product (vendor) — validation and save",
    preconditions: "Vendor edit allowed for certified EOI.",
    steps: "Open Edit; change name/description/image; Save.",
    expected: "Valid data saves; invalid name blocked per productNameValidation.",
    automation: "Manual / extend vendor certified-products-vendor.spec.ts",
    priority: "High",
    type: "Positive",
  }),
  tc({
    id: "CP-VEN-005",
    module: "Certified Products Management",
    panel: "Vendor",
    title: "Download single EOI certificate PDF",
    preconditions: "Certificate download API available.",
    steps: "Open View EOI; click certificate download.",
    expected: "PDF downloads or preview opens without error.",
    automation: "Manual",
    priority: "Medium",
    type: "Positive",
  }),
  tc({
    id: "CP-VEN-006",
    module: "Certified Products Management",
    panel: "Vendor",
    title: "Download all certificates for URN as combined PDF",
    preconditions: "URN has multiple certified EOIs.",
    steps: "Use URN-level download certificates action.",
    expected: "Combined PDF generated for all EOIs under URN.",
    automation: "Manual",
    priority: "Medium",
    type: "Positive",
  }),
  tc({
    id: "CP-VEN-007",
    module: "Certified Products Management",
    panel: "Vendor",
    title: "Search and date filters on certified list",
    preconditions: "Vendor certified list with filters popover.",
    steps: "Apply search and from/to date filters.",
    expected: "List reloads with matching certified products only.",
    automation: "Manual",
    priority: "Medium",
    type: "Positive",
  }),
];

const adminNameChange = [
  tc({
    id: "PNC-ADM-001",
    module: "Product Name Change Workflow",
    panel: "Admin",
    title: "Product name change requests page loads",
    preconditions: "GET /api/admin/products/requests returns rows.",
    steps: "Open Products → Request (name change requests).",
    expected: "Table shows URN, EOI, current name, requested name, reason, status.",
    automation: "admin/tests/product-name-change-workflow.spec.ts — PNC-ADM-001",
    priority: "High",
    type: "Positive",
  }),
  tc({
    id: "PNC-ADM-002",
    module: "Product Name Change Workflow",
    panel: "Admin",
    title: "Pending request shows Approve and Reject actions",
    preconditions: "At least one request with status pending.",
    steps: "Locate pending row in table.",
    expected: "Approve and Reject icon buttons visible and enabled.",
    automation: "admin/tests/product-name-change-workflow.spec.ts — PNC-ADM-002",
    priority: "High",
    type: "UIBehavior",
  }),
  tc({
    id: "PNC-ADM-003",
    module: "Product Name Change Workflow",
    panel: "Admin",
    title: "Search filters requests client-side",
    preconditions: "Multiple requests loaded.",
    steps: "Search for non-matching text.",
    expected: '"No matching requests found." message shown.',
    automation: "admin/tests/product-name-change-workflow.spec.ts — PNC-ADM-003",
    priority: "Medium",
    type: "Positive",
  }),
  tc({
    id: "PNC-ADM-004",
    module: "Product Name Change Workflow",
    panel: "Admin",
    title: "Approve opens confirmation modal",
    preconditions: "Pending request row.",
    steps: 'Click "Approve request".',
    expected: "Confirmation modal references product and requested name.",
    automation: "admin/tests/product-name-change-workflow.spec.ts — PNC-ADM-004",
    priority: "High",
    type: "UIBehavior",
  }),
  tc({
    id: "PNC-ADM-005",
    module: "Product Name Change Workflow",
    panel: "Admin",
    title: "Approve request — PATCH status approved",
    preconditions: "PATCH .../requests/{id}/status authorized.",
    steps: "Confirm approve in modal.",
    expected: "API body { status: approved }; success toast; row status updated.",
    automation: "admin/tests/product-name-change-workflow.spec.ts — PNC-ADM-005",
    priority: "High",
    type: "Positive",
  }),
  tc({
    id: "PNC-ADM-006",
    module: "Product Name Change Workflow",
    panel: "Admin",
    title: "Reject modal shows remarks field",
    preconditions: "Pending request row.",
    steps: 'Click "Reject request".',
    expected: "Reject modal with optional remarks textarea.",
    automation: "admin/tests/product-name-change-workflow.spec.ts — PNC-ADM-006",
    priority: "Medium",
    type: "UIBehavior",
  }),
  tc({
    id: "PNC-ADM-007",
    module: "Product Name Change Workflow",
    panel: "Admin",
    title: "Reject request — PATCH with adminRemarks",
    preconditions: "Reject API accepts adminRemarks.",
    steps: "Enter remarks; confirm reject.",
    expected: "PATCH { status: rejected, adminRemarks }; success toast.",
    automation: "admin/tests/product-name-change-workflow.spec.ts — PNC-ADM-007",
    priority: "High",
    type: "Positive",
  }),
  tc({
    id: "PNC-ADM-008",
    module: "Product Name Change Workflow",
    panel: "Admin",
    title: "View EOI details from request row",
    preconditions: "Request has valid URN; list API returns matching EOI.",
    steps: 'Click "View EOI details".',
    expected: "EOI details modal opens with product context.",
    automation: "admin/tests/product-name-change-workflow.spec.ts — PNC-ADM-008",
    priority: "Medium",
    type: "Positive",
  }),
  tc({
    id: "PNC-ADM-009",
    module: "Product Name Change Workflow",
    panel: "Admin",
    title: "Approved/rejected requests hide Approve/Reject",
    preconditions: "Request status is approved or rejected.",
    steps: "Open requests list; inspect actions column.",
    expected: "No Approve/Reject buttons for non-pending rows.",
    automation: "admin/tests/product-name-change-workflow.spec.ts — PNC-ADM-009",
    priority: "Medium",
    type: "Negative",
  }),
  tc({
    id: "PNC-ADM-010",
    module: "Product Name Change Workflow",
    panel: "Admin",
    title: "Pagination on requests table",
    preconditions: "More than 10 requests.",
    steps: "Navigate pages using pagination controls.",
    expected: "Correct slice of rows per page; page indicators accurate.",
    automation: "Manual",
    priority: "Low",
    type: "UIBehavior",
  }),
];

const vendorNameChange = [
  tc({
    id: "PNC-VEN-001",
    module: "Product Name Change Workflow",
    panel: "Vendor",
    title: "Open product name change request drawer",
    preconditions: "Certified EOI visible on vendor list.",
    steps: 'Click "Request product name change" on EOI row.',
    expected: "Drawer titled Product Name Change Request opens.",
    automation: "vendor/tests/certified-products-vendor.spec.ts — PNC-VEN-001",
    priority: "High",
    type: "UIBehavior",
  }),
  tc({
    id: "PNC-VEN-002",
    module: "Product Name Change Workflow",
    panel: "Vendor",
    title: "Submit name change request to admin",
    preconditions: "POST vendor name-change request API authorized.",
    steps: "Enter requested name and reason; Submit.",
    expected: "Success toast; drawer closes; admin sees pending request.",
    automation: "vendor/tests/certified-products-vendor.spec.ts — PNC-VEN-002",
    priority: "High",
    type: "Positive",
  }),
  tc({
    id: "PNC-VEN-003",
    module: "Product Name Change Workflow",
    panel: "Vendor",
    title: "Validation blocks empty requested name or reason",
    preconditions: "Name change drawer open.",
    steps: "Leave required fields empty; Submit.",
    expected: "Inline validation; no API call.",
    automation: "Manual",
    priority: "High",
    type: "Negative",
  }),
  tc({
    id: "PNC-VEN-004",
    module: "Product Name Change Workflow",
    panel: "Vendor",
    title: "Product name validation rules on requested name",
    preconditions: "Drawer open.",
    steps: "Enter invalid characters or over-max-length name.",
    expected: "Error per productNameValidation; submit blocked.",
    automation: "Manual",
    priority: "Medium",
    type: "Negative",
  }),
  tc({
    id: "PNC-VEN-005",
    module: "Product Name Change Workflow",
    panel: "Vendor",
    title: "Cancel name change request drawer",
    preconditions: "Drawer open with partial input.",
    steps: "Click Cancel or close.",
    expected: "Drawer closes; no API call; list unchanged.",
    automation: "Manual",
    priority: "Low",
    type: "UIBehavior",
  }),
];

const adminPassport = [
  tc({
    id: "PSP-ADM-001",
    module: "Product Passport Management",
    panel: "Admin",
    title: "Open passport upload drawer from certified EOI",
    preconditions: "Certified list expanded to EOI with valid product id.",
    steps: 'Click "Passport upload" on EOI row.',
    expected: "Passport Upload drawer shows URN, EOI, product name (read-only).",
    automation: "admin/tests/product-passport-management.spec.ts — PSP-ADM-001",
    priority: "High",
    type: "UIBehavior",
  }),
  tc({
    id: "PSP-ADM-002",
    module: "Product Passport Management",
    panel: "Admin",
    title: "Load existing passport from public API into editor",
    preconditions: "GET /website/public/products/certified/{id}/passport returns HTML/text.",
    steps: "Open passport drawer; wait for load.",
    expected: "Rich text editor prefilled with existing passport content.",
    automation: "admin/tests/product-passport-management.spec.ts — PSP-ADM-002",
    priority: "High",
    type: "Positive",
  }),
  tc({
    id: "PSP-ADM-003",
    module: "Product Passport Management",
    panel: "Admin",
    title: "Empty passport blocks save",
    preconditions: "Passport drawer open with empty content.",
    steps: 'Click "Save Passport".',
    expected: "Toast: Passport text is required; drawer stays open.",
    automation: "admin/tests/product-passport-management.spec.ts — PSP-ADM-003",
    priority: "High",
    type: "Negative",
  }),
  tc({
    id: "PSP-ADM-004",
    module: "Product Passport Management",
    panel: "Admin",
    title: "Save passport — PATCH admin certified passport endpoint",
    preconditions: "Valid passport text (non-empty, ≤5000 non-whitespace chars).",
    steps: "Edit passport; Save Passport.",
    expected: "PATCH /api/admin/products/certified/{id}/passport succeeds; success toast.",
    automation: "admin/tests/product-passport-management.spec.ts — PSP-ADM-004",
    priority: "High",
    type: "Positive",
  }),
  tc({
    id: "PSP-ADM-005",
    module: "Product Passport Management",
    panel: "Admin",
    title: "Close passport drawer without saving",
    preconditions: "Passport drawer open.",
    steps: "Click Cancel or Close.",
    expected: "Drawer closes; no PATCH call.",
    automation: "admin/tests/product-passport-management.spec.ts — PSP-ADM-005",
    priority: "Low",
    type: "UIBehavior",
  }),
  tc({
    id: "PSP-ADM-006",
    module: "Product Passport Management",
    panel: "Admin",
    title: "Passport exceeds 5000 non-whitespace characters",
    preconditions: "Passport drawer open.",
    steps: "Paste content exceeding PASSPORT_NON_WHITESPACE_MAX; Save.",
    expected: "Validation error; save blocked.",
    automation: "Manual / unit: passportValidation.ts",
    priority: "Medium",
    type: "Negative",
  }),
];

const vendorPassport = [
  tc({
    id: "PSP-VEN-001",
    module: "Product Passport Management",
    panel: "Vendor",
    title: "View passport read-only in EOI details drawer",
    preconditions: "Public passport API returns content for product id.",
    steps: "View EOI on certified products; scroll to passport section.",
    expected: "Passport HTML/text displayed; vendor cannot edit.",
    automation: "vendor/tests/certified-products-vendor.spec.ts — PSP-VEN-001",
    priority: "High",
    type: "Positive",
  }),
  tc({
    id: "PSP-VEN-002",
    module: "Product Passport Management",
    panel: "Vendor",
    title: "Passport loading state while fetching",
    preconditions: "Slow or delayed passport API.",
    steps: "Open View EOI immediately after expand.",
    expected: "Loading indicator then content or graceful error message.",
    automation: "Manual",
    priority: "Low",
    type: "UIBehavior",
  }),
  tc({
    id: "PSP-VEN-003",
    module: "Product Passport Management",
    panel: "Vendor",
    title: "Passport missing shows not available message",
    preconditions: "API returns empty passport.",
    steps: "View EOI for product without passport.",
    expected: "User-friendly message that passport is not available.",
    automation: "Manual",
    priority: "Medium",
    type: "Negative",
  }),
  tc({
    id: "PSP-VEN-004",
    module: "Product Passport Management",
    panel: "Vendor",
    title: "Public passport reflects admin updates",
    preconditions: "Admin saved passport for same product id.",
    steps: "Admin saves passport; vendor refreshes View EOI.",
    expected: "Vendor sees updated passport content from public endpoint.",
    automation: "Manual E2E cross-panel",
    priority: "High",
    type: "Integration",
  }),
];

const adminSummit = [
  tc({
    id: "SUM-ADM-001",
    module: "Summit CMS",
    panel: "Admin",
    title: "Summit listing page loads with table",
    preconditions: "GET /admin/summits returns summit rows.",
    steps: "Open CMS → Summit.",
    expected: "Summit heading, search, Add Summit, table with title/year/date/location/status.",
    automation: "admin/tests/summit-management.spec.ts — SUM-ADM-001",
    priority: "High",
    type: "Positive",
  }),
  tc({
    id: "SUM-ADM-002",
    module: "Summit CMS",
    panel: "Admin",
    title: "Search filters summit rows client-side",
    preconditions: "Multiple summits in list.",
    steps: "Enter non-matching search text.",
    expected: "No summits found matching your search.",
    automation: "admin/tests/summit-management.spec.ts — SUM-ADM-002",
    priority: "Medium",
    type: "Positive",
  }),
  tc({
    id: "SUM-ADM-003",
    module: "Summit CMS",
    panel: "Admin",
    title: "Add Summit navigates to create form",
    preconditions: "User has summit create permission.",
    steps: 'Click "Add Summit".',
    expected: "Full-bleed create form at /dashboard/summit/new.",
    automation: "admin/tests/summit-management.spec.ts — SUM-ADM-003",
    priority: "High",
    type: "Positive",
  }),
  tc({
    id: "SUM-ADM-004",
    module: "Summit CMS",
    panel: "Admin",
    title: "Create form validates required basic fields",
    preconditions: "New summit form open.",
    steps: "Submit without title, slug, year, or date.",
    expected: "Field errors per summitFormValidation (title 3–75 chars, etc.).",
    automation: "admin/tests/summit-management.spec.ts — SUM-ADM-004; vitest summitFormValidation",
    priority: "High",
    type: "Negative",
  }),
  tc({
    id: "SUM-ADM-005",
    module: "Summit CMS",
    panel: "Admin",
    title: "Edit summit opens existing record form",
    preconditions: "Summit id exists.",
    steps: 'Click "Edit" on list row.',
    expected: "Navigate to /dashboard/summit/{id} with data loaded.",
    automation: "admin/tests/summit-management.spec.ts — SUM-ADM-005",
    priority: "High",
    type: "Positive",
  }),
  tc({
    id: "SUM-ADM-006",
    module: "Summit CMS",
    panel: "Admin",
    title: "Delete summit confirmation and API",
    preconditions: "DELETE /admin/summits/{id} authorized.",
    steps: 'Click Delete; confirm.',
    expected: "Summit removed from list; success toast.",
    automation: "admin/tests/summit-management.spec.ts — SUM-ADM-006",
    priority: "High",
    type: "Positive",
  }),
  tc({
    id: "SUM-ADM-007",
    module: "Summit CMS",
    panel: "Admin",
    title: "Activate/deactivate summit status toggle",
    preconditions: "Publish API available.",
    steps: "Toggle status switch; confirm modal.",
    expected: "Status updates active/inactive; list reflects change.",
    automation: "admin/tests/summit-management.spec.ts — SUM-ADM-007",
    priority: "High",
    type: "Positive",
  }),
  tc({
    id: "SUM-ADM-008",
    module: "Summit CMS",
    panel: "Admin",
    title: "View opens public summit preview in new tab",
    preconditions: "Summit has saved content.",
    steps: 'Click "View" on row.',
    expected: "New tab opens /admin/summit-preview/{id} with rendered public body.",
    automation: "admin/tests/summit-management.spec.ts — SUM-ADM-008",
    priority: "Medium",
    type: "UIBehavior",
  }),
  tc({
    id: "SUM-ADM-009",
    module: "Summit CMS",
    panel: "Admin",
    title: "Summit form — banners, speakers, sponsors sections",
    preconditions: "Edit summit form.",
    steps: "Add partial banner/speaker/sponsor; save section.",
    expected: "Section-level validation when started; PATCH section API succeeds.",
    automation: "Manual",
    priority: "Medium",
    type: "Positive",
  }),
  tc({
    id: "SUM-ADM-010",
    module: "Summit CMS",
    panel: "Admin",
    title: "Summit rich text and PDF sections",
    preconditions: "Edit summit form.",
    steps: "Fill rich text section title/content; attach PDF with title.",
    expected: "PDF title 3–50 chars; content required when section started.",
    automation: "Manual; lib/summitFormValidation.ts",
    priority: "Medium",
    type: "Positive",
  }),
];

function readmeRowsForModule(mod) {
  const adminCount = mod.adminRows().length;
  const vendorCount = mod.vendorRows ? mod.vendorRows().length : 0;
  return [
    [`Playwright Test Cases — ${mod.title}`],
    [""],
    [`Module: ${mod.title}`],
    ["Panels: Admin (port 3004, /admin) and Vendor (port 3001, /vendor) where applicable."],
    [`Test cases in this file: Admin ${adminCount}${vendorCount ? `, Vendor ${vendorCount}` : ""}.`],
    [""],
    ["Column guide:"],
    ["TC_ID", "Unique id; matches Playwright test title prefix where automated."],
    ["Playwright Automation Notes", "Spec file path and test name for automation traceability."],
    [""],
    ["Automation:"],
    [`  ${mod.automation}`],
    [""],
    ["Regenerate all module workbooks:"],
    ["  cd admin && npm run report:certified-products:excel"],
  ];
}

function colWidths() {
  return [
    { wch: 12 },
    { wch: 32 },
    { wch: 10 },
    { wch: 48 },
    { wch: 52 },
    { wch: 56 },
    { wch: 56 },
    { wch: 52 },
    { wch: 10 },
    { wch: 14 },
  ];
}

function writeSheet(wb, name, rows) {
  const ws = xlsx.utils.json_to_sheet(rows, { header: COLUMNS });
  ws["!cols"] = colWidths();
  xlsx.utils.book_append_sheet(wb, ws, name);
}

function writeReadme(wb, mod) {
  const ws = xlsx.utils.aoa_to_sheet(readmeRowsForModule(mod));
  ws["!cols"] = [{ wch: 100 }];
  xlsx.utils.book_append_sheet(wb, ws, "README");
}

function buildModuleWorkbook(mod) {
  const wb = xlsx.utils.book_new();
  writeReadme(wb, mod);
  writeSheet(wb, mod.adminSheet, mod.adminRows());
  if (mod.vendorRows && mod.vendorSheet) {
    writeSheet(wb, mod.vendorSheet, mod.vendorRows());
  }
  return wb;
}

function writeOutputs() {
  for (const dir of REPORT_DIRS) {
    fs.mkdirSync(dir, { recursive: true });
  }

  let total = 0;
  const written = [];

  for (const mod of MODULE_WORKBOOKS) {
    const wb = buildModuleWorkbook(mod);
    const adminN = mod.adminRows().length;
    const vendorN = mod.vendorRows ? mod.vendorRows().length : 0;
    total += adminN + vendorN;

    for (const dir of REPORT_DIRS) {
      const filePath = path.join(dir, `${mod.fileBase}.xlsx`);
      xlsx.writeFile(wb, filePath);
      written.push(filePath);
    }
  }

  console.log("Separate Excel workbooks written (one file per module):\n");
  for (const p of [...new Set(written.map((f) => path.basename(f)))]) {
    console.log(`  ${p}`);
  }
  console.log(`\nOutput folders:\n  ${REPORT_DIRS.join("\n  ")}`);
  console.log(`Total test cases across all files: ${total}`);
}

writeOutputs();
