# GreenPro Certification Hub

Next.js 15 application for the GreenPro certification platform.

## Stack

- **Next.js** 15.5.2 (App Router)
- **React** 19.1.0
- **TypeScript**
- **Tailwind CSS**
- **shadcn/ui** + Radix UI

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:8080](http://localhost:8080).

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server (port 8080) |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |

## Project structure

```
src/
  app/          # Next.js App Router routes
  views/        # Page components (formerly Vite pages)
  components/   # Shared UI and feature components
  layouts/      # Admin, vendor, and public layouts
  lib/          # Utilities and domain helpers
  hooks/        # React hooks
  assets/       # Images and static assets
```

## Routes

- **Public site:** `/`, `/about`, `/products/[vertical]`, `/contact`, etc.
- **Auth:** `/login/[role]`, `/register`
- **Vendor portal:** `/vendor/*`
- **Admin portal:** `/admin/*`

Legacy URLs `/admin/urns` and `/admin/certified` redirect to `/admin/products` with the appropriate tab.
