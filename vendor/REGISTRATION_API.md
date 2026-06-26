# Vendor registration — API calls

This document describes which backend APIs the GreenPro Vendor Portal calls during **vendor signup** (account registration), and how requests are built.

## Base URL

All paths below are appended to the Axios `baseURL` from `utils/api.ts`:

| Source | Value |
|--------|--------|
| `NEXT_PUBLIC_API_BASE_URL` (e.g. in `.env.local`) | Your configured backend URL |
| If unset | `https://gp-backend-siab.onrender.com` |

Full URL pattern: `{baseURL}{path}` — for example `https://gp-backend-siab.onrender.com/auth/register-vendor`. In local dev, `baseURL` is `http://localhost:3000` (Nest API only; vendor UI stays on port 3001).

Requests use `Content-Type: application/json`. If an `accessToken` cookie exists, `Authorization: Bearer <token>` is added (signup/OTP typically run before login, so this is often absent).

---

## Step 1: Create vendor account (signup)

| Item | Detail |
|------|--------|
| **When** | User submits the signup form on `/signup` |
| **HTTP** | `POST` |
| **Path** | `/auth/register-vendor` |
| **Client** | `authService.registerVendor()` in `services/auth.service.ts` |
| **UI** | `app/(auth)/signup/page.tsx` |

**Request body** (`RegisterVendorDto`):

| Field | Type | Notes |
|-------|------|--------|
| `companyName` | string | Required on form |
| `email` | string | Required on form |
| `phone` | string | Required on form |
| `password` | string | Validated client-side (length, upper/lower/digit); hashed on the **backend** before storage |
| `confirmPassword` | string | Must match `password` before submit |
| `captchaToken` | string | Google reCAPTCHA token; form blocks submit if missing |

**After success:** the app navigates to `/verify-otp?email=<encoded email>` (OTP is assumed to be sent by the backend to that email).

---

## Step 2: Verify email (OTP)

| Item | Detail |
|------|--------|
| **When** | User submits the OTP form on `/verify-otp` |
| **HTTP** | `POST` |
| **Path** | `/auth/verify-otp` |
| **Client** | `authService.verifyOtp()` in `services/auth.service.ts` |
| **UI** | `app/(auth)/verify-otp/page.tsx` |

**Request body** (`VerifyOtpDto`):

| Field | Type | Notes |
|-------|------|--------|
| `email` | string | Taken from query `?email=` (must match signup) |
| `otp` | string | Six digits, validated on the client |

**After success:** the app redirects to `/login`.

**Resend OTP:** the “Resend OTP” control is not wired to an API yet (placeholder toast in the UI).

---

## Quick reference

| Step | Method | Path |
|------|--------|------|
| Signup | `POST` | `/auth/register-vendor` |
| Verify OTP | `POST` | `/auth/verify-otp` |

---

## Related (not vendor account signup)

- **Product registration** uses different endpoints: `POST /product-registration/single` and `POST /product-registration/bulk` via `productService` in `services/product.service.ts` — that is separate from vendor account registration.
