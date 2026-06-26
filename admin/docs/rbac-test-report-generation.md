# RBAC Test Report Generation Guide

This guide explains how to run the RBAC test script locally and generate a shareable report for QA.

## What this script runs

- Script name: `test:rbac`
- Tooling: Playwright
- Test file: `admin/tests/rbac-actions.spec.ts`
- Report type: Playwright HTML report

## Prerequisites

- Node.js installed
- Project dependencies installed in `admin`

If dependencies are not installed yet:

```bash
cd admin
npm install
```

## Run RBAC tests

From repo root (`d:/Node/greenpro-portals`):

```bash
cd admin
npm run test:rbac
```

## Generate Excel report (tabular)

To generate Excel with columns:

- `#`
- `Test case`
- `Area`
- `Status`

Run:

```bash
cd admin
npm run test:rbac:excel
```

This command:

1. Runs Playwright tests
2. Generates JSON results at `admin/playwright-report/rbac-results.json`
3. Converts JSON into Excel at `admin/playwright-report/rbac-test-report.xlsx`

If tests were already run and JSON exists, only regenerate Excel:

```bash
cd admin
npm run report:rbac:excel
```

> Important: Run this in the `admin` folder.  
> Running from repo root without `cd admin` causes: `Missing script: "test:rbac"`.

## Open the HTML report

After the run finishes:

```bash
npx playwright show-report
```

- This starts a local report server (usually `http://localhost:9323`).
- Open that URL in browser.

## Report output location

Generated report folder:

```text
admin/playwright-report/
```

Main file:

```text
admin/playwright-report/index.html
```

Excel file:

```text
admin/playwright-report/rbac-test-report.xlsx
```

## Share report with QA (ZIP)

From repo root:

```powershell
Compress-Archive -Path .\admin\playwright-report\* -DestinationPath .\admin\rbac-playwright-report.zip -Force
```

Share:

```text
admin/rbac-playwright-report.zip
```

## Optional: rerun a single test

```bash
cd admin
npx playwright test -g "team-members /admin/team-management @update-only" --reporter=html
```

Then open:

```bash
npx playwright show-report
```

## Troubleshooting

### 1) `Missing script: "test:rbac"`

Cause: command executed outside `admin`.

Fix:

```bash
cd admin
npm run test:rbac
```

### 2) 404 when opening report URL from app domain

Cause: report is not served by Next.js route.

Fix:

- Use `npx playwright show-report`
- Open the URL printed in terminal (`localhost:9323`), not `localhost:3004/admin/...`

### 3) Login redirect issues during app usage

If your app keeps redirecting `/admin/login`, clear stale auth cookie/storage:

- Cookie: `gp_admin`
- Local Storage: `accessToken`, `access_token`, `refreshToken`, `user`, `loginAt`

