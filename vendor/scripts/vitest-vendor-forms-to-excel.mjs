/**
 * Runs vendor form validation unit tests and writes an Excel report.
 * Columns: Test Case ID | Module | Scenario | Description | Success | Duration (ms) | Error
 *
 * Usage (from vendor/):
 *   npm run test:vendor-forms:excel
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import xlsx from 'xlsx';

const ROOT = process.cwd();
const REPORT_DIR = path.join(ROOT, 'docs');
const JSON_PATH = path.join(REPORT_DIR, 'vendor-forms-vitest-results.json');
const XLSX_PATH = path.join(REPORT_DIR, 'vendor-forms-test-report.xlsx');

const TEST_GLOB = [
  'lib/vendorFormsAtLeastOneField.suite.test.ts',
  'lib/formAtLeastOneFieldMessage.test.ts',
  'lib/productDesignFormFilled.test.ts',
  'lib/productPerformanceFormFilled.test.ts',
  'lib/rawMaterialsStepFilled.test.ts',
  'lib/rawMaterialsHazardousSubmit.test.ts',
  'lib/rawMaterialsOzoneGwpSubmit.test.ts',
  'lib/rawMaterialsMultipartSubmit.test.ts',
  'lib/rawMaterialsUtilizationSubmit.test.ts',
  'lib/rawMaterialsRawMixOptimization.test.ts',
  'lib/rawMaterialsAdditives.test.ts',
].join(' ');

function ensureDir(p) {
  if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
}

function runVitest() {
  ensureDir(REPORT_DIR);
  const cmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  const result = spawnSync(
    cmd,
    [
      'vitest',
      'run',
      ...TEST_GLOB.split(' '),
      '--reporter=json',
      `--outputFile=${JSON_PATH}`,
    ],
    { cwd: ROOT, encoding: 'utf8', shell: true }
  );
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  return result.status ?? 1;
}

function parseVitestJson(raw) {
  const rows = [];
  const fileResults = raw.testResults ?? raw.files ?? [];

  const pushRow = (ar, fileLabel) => {
    const ancestors = ar.ancestorTitles ?? [];
    const idMatch = String(ar.title ?? '').match(/^([A-Z]{2,3}-\d{2}):/);
    const scenarioTitle = String(ar.title ?? '');
    const testCaseId =
      idMatch?.[1] ??
      `UT-${String(rows.length + 1).padStart(3, '0')}`;
    const module =
      ancestors.find((t) =>
        /Product Design|Product Performance|Raw Materials|hazardous|extractHazardous|buildHazardous|hazardousRows/i.test(
          String(t)
        )
      ) ??
      ancestors[0] ??
      fileLabel ??
      'Vendor forms';
    const passed = ar.status === 'passed';
    rows.push({
      testCaseId,
      module: String(module),
      scenario: scenarioTitle,
      description: [...ancestors, scenarioTitle].filter(Boolean).join(' › '),
      success: passed ? 'Success' : 'Fail',
      durationMs: ar.duration != null ? Math.round(ar.duration) : '',
      error: ar.failureMessages?.[0]
        ? String(ar.failureMessages[0]).replace(/\s+/g, ' ').slice(0, 800)
        : '',
    });
  };

  if (Array.isArray(fileResults) && fileResults[0]?.assertionResults) {
    for (const file of fileResults) {
      const label = path.basename(String(file.name ?? ''), '.test.ts');
      for (const ar of file.assertionResults ?? []) {
        pushRow(ar, label);
      }
    }
  } else if (Array.isArray(raw.testResults)) {
    for (const file of raw.testResults) {
      const label = path.basename(String(file.name ?? ''), '.test.ts');
      const tasks = file.tasks ?? [];
      const walk = (list, suitePath = []) => {
        for (const task of list) {
          const name = String(task.name ?? '');
          const pathParts = [...suitePath, name].filter(Boolean);
          if (task.type === 'suite' && task.tasks) {
            walk(task.tasks, pathParts);
            continue;
          }
          if (task.type !== 'test') continue;
          const result = (task.results ?? [])[0];
          const idMatch = name.match(/^([A-Z]{2,3}-\d{2}):/);
          const passed = result?.status === 'pass';
          rows.push({
            testCaseId: idMatch?.[1] ?? `UT-${String(rows.length + 1).padStart(3, '0')}`,
            module: pathParts[0] ?? label,
            scenario: name,
            description: pathParts.join(' › '),
            success: passed ? 'Success' : 'Fail',
            durationMs: result?.duration != null ? Math.round(result.duration) : '',
            error: result?.error?.message
              ? String(result.error.message).replace(/\s+/g, ' ').slice(0, 800)
              : '',
          });
        }
      };
      walk(tasks);
    }
  }

  return rows;
}

function writeExcel(rows, vitestExitCode) {
  const header = [
    'Test Case ID',
    'Module',
    'Scenario',
    'Description',
    'Success',
    'Duration (ms)',
    'Error',
  ];
  const data = [
    header,
    ...rows.map((r) => [
      r.testCaseId,
      r.module,
      r.scenario,
      r.description,
      r.success,
      r.durationMs,
      r.error,
    ]),
  ];

  const passed = rows.filter((r) => r.success === 'Success').length;
  const failed = rows.filter((r) => r.success === 'Fail').length;
  const summary = [
    ['Metric', 'Value'],
    ['Total tests', rows.length],
    ['Success', passed],
    ['Fail', failed],
    ['Pass rate', rows.length ? `${Math.round((passed / rows.length) * 100)}%` : '—'],
    ['Vitest exit code', vitestExitCode],
    ['Generated at', new Date().toISOString()],
    ['Report path', XLSX_PATH],
  ];

  const wb = xlsx.utils.book_new();
  const detail = xlsx.utils.aoa_to_sheet(data);
  detail['!cols'] = [
    { wch: 14 },
    { wch: 36 },
    { wch: 72 },
    { wch: 90 },
    { wch: 10 },
    { wch: 12 },
    { wch: 60 },
  ];
  xlsx.utils.book_append_sheet(wb, detail, 'Test results');

  const sumSheet = xlsx.utils.aoa_to_sheet(summary);
  sumSheet['!cols'] = [{ wch: 22 }, { wch: 70 }];
  xlsx.utils.book_append_sheet(wb, sumSheet, 'Summary');

  xlsx.writeFile(wb, XLSX_PATH);
}

function main() {
  const exitCode = runVitest();
  if (!fs.existsSync(JSON_PATH)) {
    console.error(`Missing Vitest JSON at ${JSON_PATH}`);
    process.exit(1);
  }
  const raw = JSON.parse(fs.readFileSync(JSON_PATH, 'utf8'));
  const rows = parseVitestJson(raw);
  if (rows.length === 0) {
    console.error('No test rows parsed from Vitest JSON.');
    process.exit(1);
  }
  writeExcel(rows, exitCode);
  const passed = rows.filter((r) => r.success === 'Success').length;
  console.log(`Wrote ${XLSX_PATH}`);
  console.log(`Tests: ${rows.length} total, ${passed} success, ${rows.length - passed} fail`);
  process.exit(exitCode === 0 ? 0 : 1);
}

main();
