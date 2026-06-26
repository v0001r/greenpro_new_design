import fs from "node:fs";
import path from "node:path";
import xlsx from "xlsx";

const ROOT = process.cwd();
const INPUT_PATH = path.join(ROOT, "playwright-report", "rbac-results.json");
const OUTPUT_PATH = path.join(ROOT, "playwright-report", "rbac-test-report.xlsx");

function timestampSuffix() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

function ensureInputExists() {
  if (!fs.existsSync(INPUT_PATH)) {
    throw new Error(
      `Missing Playwright JSON report at ${INPUT_PATH}. Run "npm run test:rbac" first.`
    );
  }
}

function normalizeStatus(test) {
  const statuses = (test.results ?? []).map((r) => String(r.status ?? "").toLowerCase());
  if (statuses.some((s) => s === "failed" || s === "timedout" || s === "interrupted")) {
    return "Failed";
  }
  if (statuses.some((s) => s === "flaky")) return "Flaky";
  if (statuses.some((s) => s === "skipped")) return "Skipped";
  if (statuses.some((s) => s === "passed")) return "Passed";
  return "Unknown";
}

function pickAreaFromTitle(fullTitle) {
  const t = String(fullTitle ?? "").trim();
  // Example: "categories /admin/category @view-only hides ..."
  const routeMatch = t.match(/^([^\s]+)\s+\/admin\//i);
  if (routeMatch?.[1]) return routeMatch[1].replace(/-/g, " ");
  // Fallback: first token before whitespace.
  const first = t.split(/\s+/)[0];
  return (first || "N/A").replace(/-/g, " ");
}

function parseScenarioTag(title) {
  const t = String(title ?? "");
  const m = t.match(/@(view-only|add-only|update-only|delete-only|full)\b/i);
  return m ? m[1].toLowerCase() : "unknown";
}

function buildScenarioDescription({ area, scenario, title }) {
  const isVerifiedManufacturers =
    String(area).toLowerCase() === "manufacturers" &&
    String(title).toLowerCase().includes("/admin/vendors/verified");

  switch (scenario) {
    case "view-only":
      return "Validate Add/Edit/Delete actions are hidden and status toggle is not interactive for a view-only user.";
    case "add-only":
      return "Validate Add action is visible while Edit/Delete are hidden and status toggle is not interactive.";
    case "update-only":
      return isVerifiedManufacturers
        ? "Validate Edit and status toggle are visible; Add is hidden. (Delete is not available on verified manufacturers page.)"
        : "Validate Edit and status toggle are visible while Add/Delete are hidden.";
    case "delete-only":
      return isVerifiedManufacturers
        ? "Validate Add/Edit are hidden and no delete action is available on verified manufacturers page."
        : "Validate Delete action is visible while Add/Edit are hidden and status toggle is not interactive.";
    case "full":
      return isVerifiedManufacturers
        ? "Validate Add is hidden (page behavior), Edit and status toggle are visible, and delete action remains unavailable on verified manufacturers page."
        : "Validate Add, Edit, Delete, and status toggle are all visible for full-access user.";
    default:
      return "Validate RBAC action-level behavior for this module and scenario.";
  }
}

function buildExpandedChecks({ area, testCase, scenario, status, title }) {
  const isVerifiedManufacturers =
    String(area).toLowerCase() === "manufacturers" &&
    String(title).toLowerCase().includes("/admin/vendors/verified");
  const checks = [];

  const pushCheck = (description) => {
    checks.push({ area, testCase, description, status });
  };

  if (scenario === "view-only") {
    pushCheck("Add action should be hidden.");
    pushCheck("Edit action should be hidden.");
    pushCheck(isVerifiedManufacturers ? "Delete action is not available on this page." : "Delete action should be hidden.");
    pushCheck("Status toggle should be non-interactive.");
  } else if (scenario === "add-only") {
    pushCheck(isVerifiedManufacturers ? "Add action is not available on this page by design." : "Add action should be visible.");
    pushCheck("Edit action should be hidden.");
    pushCheck(isVerifiedManufacturers ? "Delete action is not available on this page." : "Delete action should be hidden.");
    pushCheck("Status toggle should be non-interactive.");
  } else if (scenario === "update-only") {
    pushCheck(isVerifiedManufacturers ? "Add action is not available on this page by design." : "Add action should be hidden.");
    pushCheck("Edit action should be visible.");
    pushCheck(isVerifiedManufacturers ? "Delete action is not available on this page." : "Delete action should be hidden.");
    pushCheck("Status toggle should be visible.");
  } else if (scenario === "delete-only") {
    pushCheck(isVerifiedManufacturers ? "Add action is not available on this page by design." : "Add action should be hidden.");
    pushCheck("Edit action should be hidden.");
    pushCheck(isVerifiedManufacturers ? "Delete action is not available on this page." : "Delete action should be visible.");
    pushCheck("Status toggle should be non-interactive.");
  } else if (scenario === "full") {
    pushCheck(isVerifiedManufacturers ? "Add action is not available on this page by design." : "Add action should be visible.");
    pushCheck("Edit action should be visible.");
    pushCheck(isVerifiedManufacturers ? "Delete action is not available on this page." : "Delete action should be visible.");
    pushCheck("Status toggle should be visible.");
  } else {
    pushCheck("RBAC action behavior should match assigned permissions.");
  }

  return checks;
}

function walkSuites(suites, parents = [], out = []) {
  for (const suite of suites ?? []) {
    const nextParents = suite.title ? [...parents, suite.title] : parents;

    for (const spec of suite.specs ?? []) {
      for (const test of spec.tests ?? []) {
        const parts = [...nextParents, spec.title].filter(Boolean);
        const fullTitle = parts.join(" > ");
        out.push({
          testCase: fullTitle,
          area: pickAreaFromTitle(spec.title),
          status: normalizeStatus(test),
        });
      }
    }

    walkSuites(suite.suites ?? [], nextParents, out);
  }
  return out;
}

function main() {
  ensureInputExists();
  const raw = fs.readFileSync(INPUT_PATH, "utf8");
  const report = JSON.parse(raw);
  const cases = walkSuites(report.suites ?? []);

  const scenarioRows = cases.map((c, idx) => {
    const scenario = parseScenarioTag(c.testCase);
    const description = buildScenarioDescription({
      area: c.area,
      scenario,
      title: c.testCase,
    });
    return {
      "#": idx + 1,
      "Test case": c.testCase,
      Area: c.area,
      Description: description,
      Status: c.status,
    };
  });

  const expandedChecks = [];
  scenarioRows.forEach((row) => {
    const scenario = parseScenarioTag(row["Test case"]);
    const checks = buildExpandedChecks({
      area: row.Area,
      testCase: row["Test case"],
      scenario,
      status: row.Status,
      title: row["Test case"],
    });
    expandedChecks.push(...checks);
  });

  const checkRows = expandedChecks.map((c, idx) => ({
    "#": idx + 1,
    "Test case": c.testCase,
    Area: c.area,
    Description: c.description,
    Status: c.status,
  }));

  const wb = xlsx.utils.book_new();
  const wsScenario = xlsx.utils.json_to_sheet(scenarioRows, {
    header: ["#", "Test case", "Area", "Description", "Status"],
  });
  const wsChecks = xlsx.utils.json_to_sheet(checkRows, {
    header: ["#", "Test case", "Area", "Description", "Status"],
  });
  xlsx.utils.book_append_sheet(wb, wsScenario, "Scenario Report");
  xlsx.utils.book_append_sheet(wb, wsChecks, "Expanded Checks");

  let finalPath = OUTPUT_PATH;
  try {
    xlsx.writeFile(wb, finalPath);
  } catch (err) {
    if (err && typeof err === "object" && err.code === "EBUSY") {
      finalPath = path.join(
        ROOT,
        "playwright-report",
        `rbac-test-report-${timestampSuffix()}.xlsx`
      );
      xlsx.writeFile(wb, finalPath);
    } else {
      throw err;
    }
  }

  console.log(
    `Excel report generated: ${finalPath} (Scenario rows: ${scenarioRows.length}, Expanded check rows: ${checkRows.length})`
  );
}

main();

