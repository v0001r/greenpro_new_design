# Vercel deployment guide (GreenPro portals)

This repo has **three separate Vercel projects**. Deploy each one from the correct folder (or set **Root Directory** in the dashboard). If you deploy **greenpro-portals** from the monorepo root by mistake, production will show **404: NOT_FOUND**.

---

## Projects at a glance

| Vercel project        | App        | Folder to deploy | Production alias (example)        |
|----------------------|------------|------------------|-----------------------------------|
| **admin**            | Admin UI   | `admin/`         | `admin-nine-beta-48.vercel.app`   |
| **vendor**           | Vendor UI  | `vendor/`        | `vendor-five-zeta.vercel.app`     |
| **greenpro-portals** | URL router | **`router/`**    | `greenpro-portals.vercel.app`     |

The **router** rewrites `/admin` and `/vendor` to the admin and vendor deployments. It is **not** the same as the `proxy/` folder (that is reference-only).

---

## Fix once in the Vercel dashboard (recommended)

This stops **greenpro-portals** from breaking on every Git push.

1. Open [Vercel](https://vercel.com) → select project **greenpro-portals**.
2. Go to **Settings → General**.
3. Set **Root Directory** to **`router`** (not `.` or empty).
4. Save, then **Deployments → … → Redeploy** the latest production deployment (or push a commit).

Optional: under **Build & Development**, set **Framework Preset** to **Next.js**. The file `router/vercel.json` already declares Next.js for CLI builds.

After this, **Git-connected** deploys build the router app automatically.

---

## Deploy from your machine (CLI)

Log in once: `vercel login`. Use the same team/scope if you use a team (example below uses `--scope prabhas-projects-0ea6425f` — replace with yours from the Vercel URL).

### Admin

```bash
cd admin
npm install
vercel --prod
```

### Vendor

```bash
cd vendor
npm install
vercel --prod
```

### greenpro-portals (router) — **must be `router/`, not repo root**

```bash
cd router
npm install
vercel --prod
```

**Do not** run `vercel --prod` from the **monorepo root** for **greenpro-portals**. The root `package.json` is not the router; Vercel will not deploy the Next.js app that serves `/` and the rewrites.

If the CLI asks to link the folder, choose the existing **greenpro-portals** project.

---

## Environment variables (production)

Set these in each project: **Vercel → Project → Settings → Environment Variables** (Production).

**Backend:** `https://gp-backend-siab.onrender.com` (adjust if your API URL changes.)

| Project        | Variables (typical) |
|----------------|---------------------|
| **admin**      | `NEXT_PUBLIC_API_BASE_URL` = backend origin (e.g. `https://gp-backend-siab.onrender.com`) so the **browser** calls the API directly. Your Nest CORS must allow `https://<admin-host>` and `https://greenpro-portals.vercel.app`. Also keep `BACKEND_PROXY_TARGET` (same URL) for server routes that still proxy. Optional: `API_BASE_URL` for consistency. |
| **vendor**     | `API_BASE_URL`, `NEXT_PUBLIC_API_BASE_URL` (same URL). |
| **greenpro-portals** | Usually none required; optional `ADMIN_ORIGIN` / `VENDOR_ORIGIN` if your admin/vendor URLs change. |

After changing env vars, **redeploy** that project so builds and runtime pick them up. **`NEXT_PUBLIC_*` values are inlined at build time**—redeploy after changing them.

---

## Quick checklist before you ship

- [ ] **admin** deployed from `admin/` (or Root Directory = `admin`).
- [ ] **vendor** deployed from `vendor/` (or Root Directory = `vendor`).
- [ ] **greenpro-portals** Root Directory = **`router`** in the dashboard, **or** every production deploy for that project is run with `cd router && vercel --prod`.
- [ ] Backend URL env vars set on **admin** and **vendor** if the API host changed.

---

## If `greenpro-portals.vercel.app` shows 404 again

1. Confirm the **latest production deployment** was built from **`router/`** (check build logs: you should see Next.js 14.x and routes like `/`).
2. In **Settings → General**, set **Root Directory** to **`router`** and redeploy.
3. From your PC: `cd router && vercel --prod` to restore production immediately.

---

## Local development

- Admin / vendor: see each app’s `package.json` (`npm run dev` in `admin` or `vendor`).
- Router locally: `cd router && npm install && npm run dev` (default port **3005**). Admin and vendor must be reachable at the origins configured in `router/next.config.mjs` (or via `ADMIN_ORIGIN` / `VENDOR_ORIGIN`).
