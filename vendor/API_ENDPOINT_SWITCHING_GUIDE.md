# API Endpoint Switching Guide

This guide explains how to switch between local development and live production API endpoints in the GreenPro Vendor Portal application.

## Overview

The application uses environment variables to configure the API base URL. This allows you to easily switch between local development and production environments without changing code.

## Current Configuration

- **API Configuration File:** `utils/api.ts`
- **Environment File:** `.env.local` (for local development)
- **Live API URL:** `https://gp-backend-siab.onrender.com`
- **Local API URL:** `http://localhost:3000`

## How It Works

The `utils/api.ts` file uses the `NEXT_PUBLIC_API_BASE_URL` environment variable:

```typescript
baseURL: process.env.NEXT_PUBLIC_API_BASE_URL || 'https://gp-backend-siab.onrender.com'
```

- If `NEXT_PUBLIC_API_BASE_URL` is set, it uses that value
- If not set, it defaults to the live production URL

## Switching Methods

### Method 1: Using `.env.local` File (Recommended for Local Development)

#### Switch to Local Development

1. **Open `.env.local` file** in the project root
2. **Update the API base URL:**
   ```env
   NEXT_PUBLIC_RECAPTCHA_SITE_KEY=6Lchzm8sAAAAAFaYCdfNm1NzMKlEB9CQfsA8suO4
   NEXT_PUBLIC_API_BASE_URL=http://localhost:3000
   ```
3. **Restart the Next.js development server:**
   ```bash
   # Stop the current server (Ctrl+C)
   # Then restart
   npm run dev
   ```

#### Switch to Live Production

1. **Open `.env.local` file** in the project root
2. **Update the API base URL:**
   ```env
   NEXT_PUBLIC_RECAPTCHA_SITE_KEY=6Lchzm8sAAAAAFaYCdfNm1NzMKlEB9CQfsA8suO4
   NEXT_PUBLIC_API_BASE_URL=https://gp-backend-siab.onrender.com
   ```
3. **Restart the Next.js development server:**
   ```bash
   # Stop the current server (Ctrl+C)
   # Then restart
   npm run dev
   ```

### Method 2: Using Environment Variables in Deployment Platform

For production deployments (Vercel, Netlify, etc.), set environment variables in your platform's dashboard:

#### Vercel

1. Go to your project dashboard
2. Navigate to **Settings** → **Environment Variables**
3. Add/Update:
   - **Name:** `NEXT_PUBLIC_API_BASE_URL`
   - **Value:** `https://gp-backend-siab.onrender.com`
   - **Environment:** Production, Preview, Development (select all)
4. Add/Update:
   - **Name:** `NEXT_PUBLIC_RECAPTCHA_SITE_KEY`
   - **Value:** `6Lchzm8sAAAAAFaYCdfNm1NzMKlEB9CQfsA8suO4`
   - **Environment:** Production, Preview, Development (select all)
5. **Redeploy** your application

#### Other Platforms

Follow similar steps for your deployment platform:
- Set `NEXT_PUBLIC_API_BASE_URL` to the appropriate URL
- Set `NEXT_PUBLIC_RECAPTCHA_SITE_KEY` to your reCAPTCHA key
- Redeploy after changes

## Quick Reference

### Local Development Setup

```env
# .env.local
NEXT_PUBLIC_RECAPTCHA_SITE_KEY=6Lchzm8sAAAAAFaYCdfNm1NzMKlEB9CQfsA8suO4
NEXT_PUBLIC_API_BASE_URL=http://localhost:3000
```

**Prerequisites:**
- Backend API must be running on `http://localhost:3000`
- Next.js dev server runs on `http://localhost:3001` (configured in `package.json`)

### Production/Live Setup

```env
# .env.local (for testing production locally)
NEXT_PUBLIC_RECAPTCHA_SITE_KEY=6Lchzm8sAAAAAFaYCdfNm1NzMKlEB9CQfsA8suO4
NEXT_PUBLIC_API_BASE_URL=https://gp-backend-siab.onrender.com
```

**Or set in deployment platform environment variables**

## Verification

After switching, verify the API endpoint is correct:

1. **Check the browser console** - API calls should show the correct base URL
2. **Test a feature** - Try logging in or accessing protected routes
3. **Check Network tab** - Verify API requests go to the correct endpoint

## Troubleshooting

### Issue: API calls still going to wrong endpoint

**Solution:**
1. Stop the Next.js server completely
2. Clear Next.js cache: `rm -rf .next` (or delete `.next` folder)
3. Restart the server: `npm run dev`

### Issue: Environment variable not being read

**Solution:**
1. Ensure the variable name starts with `NEXT_PUBLIC_` (required for client-side access)
2. Restart the development server after changing `.env.local`
3. Check for typos in the variable name

### Issue: CORS errors when switching to live

**Solution:**
- Ensure the backend CORS configuration allows your frontend domain
- Check that the backend is running and accessible
- Verify the API URL is correct (no trailing slashes)

## Best Practices

1. **Never commit `.env.local`** - It's already in `.gitignore`
2. **Use environment variables in deployment platforms** - Don't hardcode URLs
3. **Test both environments** - Verify local and production work before deploying
4. **Document changes** - Update this guide if API URLs change

## File Structure

```
project-root/
├── .env.local              # Local environment variables (not committed)
├── utils/
│   └── api.ts              # API configuration (uses env variables)
└── API_ENDPOINT_SWITCHING_GUIDE.md  # This guide
```

## Summary

- **Local Development:** Set `NEXT_PUBLIC_API_BASE_URL=http://localhost:3000` in `.env.local`
- **Production:** Set `NEXT_PUBLIC_API_BASE_URL=https://gp-backend-siab.onrender.com` in deployment platform
- **Always restart** the dev server after changing `.env.local`
- **Never commit** `.env.local` to version control
