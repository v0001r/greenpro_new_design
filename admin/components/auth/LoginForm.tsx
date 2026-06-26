"use client";

import { useEffect, useRef, useState } from "react";
import axios, { type AxiosError } from "axios";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { publicPath } from "@/lib/publicPath";
import { motion } from "framer-motion";
import { FiEye, FiEyeOff, FiLock, FiMail } from "react-icons/fi";
import { Button } from "@/components/ui/Button";
import {
  clearClientAuthState,
  getStoredToken,
  getPublicApiBaseUrl,
  isSessionExpired,
  resolveAuthApiUrl,
  setLoginAt,
  setStoredTokens,
} from "@/lib/api";
import { useAuthState } from "@/components/providers/ApiAuthProvider";
import { adminPath, getGpAdminCookiePath } from "@/lib/adminBasePath";
import { extractApiMessageFromBody, formatApiError } from "@/lib/formatApiError";
import {
  ADMIN_EMAIL_REQUIRED,
  parseLoginResponse,
  getPortalAccessRestrictedMessageIfApplicable,
  validateAdminPortalEmail,
  PORTAL_ACCESS_RESTRICTED_MESSAGE,
} from "@/lib/authClientHelpers";

/** Shown when the address format is valid but the account does not exist (per API). */
const EMAIL_NOT_REGISTERED = "Email is not registered.";
const INVALID_PASSWORD = "Invalid Password";

function mapFormattedLoginMessageToField(
  message: string,
  status: number
): { email?: string; password?: string; general?: string } {
  const lower = message.toLowerCase();
  if (
    /user not found|email not found|not registered|no account|invalid email|email is incorrect|email is invalid|email does not exist|unknown user|account not found|email not registered|no user|could not find user/i.test(
      message
    )
  ) {
    return { email: EMAIL_NOT_REGISTERED };
  }
  if (/invalid password|incorrect password|wrong password|password is invalid/i.test(message)) {
    return { password: INVALID_PASSWORD };
  }
  if (
    /invalid credentials|invalid credential|unauthorized|authentication failed|access denied|login failed/i.test(
      lower
    )
  ) {
    return { password: INVALID_PASSWORD };
  }
  if (/email|user|account/i.test(message) && /invalid|wrong|not|unknown|exist/i.test(message)) {
    return { email: EMAIL_NOT_REGISTERED };
  }
  if (/password/i.test(lower) && !/email/i.test(lower)) {
    return { password: INVALID_PASSWORD };
  }
  if (/credential/i.test(lower) && /invalid|wrong|incorrect/i.test(lower)) {
    return { password: INVALID_PASSWORD };
  }
  if (status === 404) {
    return { email: EMAIL_NOT_REGISTERED };
  }
  if (status === 401 || status === 403) {
    return { password: INVALID_PASSWORD };
  }
  return { general: message };
}

function mapAdminLoginFailure(err: AxiosError): {
  email?: string;
  password?: string;
  general?: string;
} {
  const status = err.response?.status ?? 0;
  const data = err.response?.data;
  const portalMsg = getPortalAccessRestrictedMessageIfApplicable(data, status);
  if (portalMsg) return { general: portalMsg };

  const raw = extractApiMessageFromBody(data).trim();
  const lower = raw.toLowerCase();

  if (status === 404) {
    return { email: EMAIL_NOT_REGISTERED };
  }

  if (
    raw &&
    /user not found|email not found|not registered|no account|invalid email|email is invalid|email does not exist|unknown user|account not found|email not registered|no user|could not find user/i.test(
      raw
    )
  ) {
    return { email: EMAIL_NOT_REGISTERED };
  }

  if (raw && /invalid password|incorrect password|wrong password|password is invalid/i.test(raw)) {
    return { password: INVALID_PASSWORD };
  }

  if (status === 401 || status === 403) {
    if (
      !raw ||
      /invalid credentials|invalid credential|unauthorized|authentication failed|access denied|login failed/i.test(
        lower
      )
    ) {
      return { password: INVALID_PASSWORD };
    }
  }

  if (raw) {
    if (/email|user|account/i.test(raw) && /invalid|wrong|not|unknown|exist/i.test(raw)) {
      return { email: EMAIL_NOT_REGISTERED };
    }
    if (/password/i.test(lower) && !/email/i.test(lower)) {
      return { password: INVALID_PASSWORD };
    }
    if (/credential/i.test(lower) && /invalid|wrong|incorrect/i.test(lower)) {
      return { password: INVALID_PASSWORD };
    }
    return mapFormattedLoginMessageToField(formatApiError(err), status);
  }

  if (status === 401 || status === 403) {
    return { password: INVALID_PASSWORD };
  }

  return mapFormattedLoginMessageToField(formatApiError(err), status);
}

const inputBase =
  "h-12 w-full rounded-lg border border-gray-200 bg-gray-50/40 px-4 pl-11 pr-4 text-base text-gray-900 outline-none transition-all placeholder:text-gray-500 focus:border-emerald-500 focus:bg-white focus:ring-0 dark:border-gray-700 dark:bg-gray-900/60 dark:text-gray-100 dark:placeholder:text-gray-400 dark:focus:border-emerald-500";

const inputErrorRing =
  "border-red-500 focus:border-red-500 focus:ring-1 focus:ring-red-200 dark:border-red-500 dark:focus:border-red-500 dark:focus:ring-red-900/40";

export function LoginForm() {
  const LAST_PROTECTED_PATH_KEY = "lastProtectedPath";
  const MIN_AUTH_ERROR_VISIBLE_MS = 30_000;
  const router = useRouter();
  const searchParams = useSearchParams();
  const { recomputeAuth } = useAuthState();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [focused, setFocused] = useState<"email" | "password" | null>(null);
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [authError, setAuthError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const formLocked = submitting;
  /** Prevents double-submit before React re-renders (avoids duplicate/canceled login XHR). */
  const submitLockRef = useRef(false);
  const authErrorShownAtRef = useRef<number | null>(null);

  const setPersistentAuthError = (message: string) => {
    setAuthError(message);
    authErrorShownAtRef.current = Date.now();
  };

  const canClearAuthError = () => {
    if (!authErrorShownAtRef.current) return true;
    return Date.now() - authErrorShownAtRef.current >= MIN_AUTH_ERROR_VISIBLE_MS;
  };

  const clearAuthErrorIfEligible = () => {
    if (!authError || !canClearAuthError()) return;
    setAuthError("");
    authErrorShownAtRef.current = null;
  };

  useEffect(() => {
    if (searchParams.get("sessionExpired") !== "1") {
      sessionStorage.removeItem("gp_login_reset_done");
      return;
    }

    clearClientAuthState();

    /* Session-expired redirect: clear form before optional hard reload. */
    /* eslint-disable react-hooks/set-state-in-effect -- reset must run in same tick as reload/replaceState */
    setEmail("");
    setPassword("");
    setShowPassword(false);
    setFocused(null);
    setEmailError("");
    setPasswordError("");
    setAuthError("");
    /* eslint-enable react-hooks/set-state-in-effect */

    // Force one hard reload to remove stale UI/error remnants after session-timeout redirect.
    if (sessionStorage.getItem("gp_login_reset_done") !== "1") {
      sessionStorage.setItem("gp_login_reset_done", "1");
      window.location.reload();
      return;
    }

    // Keep login URL clean after reset.
    window.history.replaceState({}, "", adminPath("/login"));
  }, [searchParams]);

  useEffect(() => {
    // If user is already authenticated and session is still valid,
    // do not keep them on login page.
    const token = getStoredToken();
    if (!token) return;
    if (isSessionExpired()) return;
    const lastPath = localStorage.getItem(LAST_PROTECTED_PATH_KEY) || "/dashboard";
    const target = lastPath.startsWith("/") ? lastPath : "/dashboard";
    router.replace(target);
  }, [router]);

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\s/g, "");
    setEmail(value);
    if (authError) {
      setAuthError("");
      authErrorShownAtRef.current = null;
    }
    if (passwordError) setPasswordError("");

    if (!value.trim()) {
      setEmailError("");
      return;
    }
    const ev = validateAdminPortalEmail(value);
    setEmailError(ev.valid ? "" : ev.message);
  };

  const handleEmailKeyDown = () => {
    if (authError) {
      setAuthError("");
      authErrorShownAtRef.current = null;
    }
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\s/g, "");
    setPassword(value);
    clearAuthErrorIfEligible();
    if (passwordError) setPasswordError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitLockRef.current || submitting) return;
    clearAuthErrorIfEligible();

    const trimmedEmail = email.trim();
    const trimmedPassword = password.trim();

    const emailMissing = !trimmedEmail;
    const passwordMissing = !trimmedPassword;

    if (emailMissing) {
      setEmailError(ADMIN_EMAIL_REQUIRED);
    } else {
      const ev = validateAdminPortalEmail(trimmedEmail);
      setEmailError(ev.valid ? "" : ev.message);
    }

    if (passwordMissing) {
      setPasswordError("Password is required");
    } else {
      setPasswordError("");
    }

    if (emailMissing || passwordMissing) {
      return;
    }

    if (!validateAdminPortalEmail(trimmedEmail).valid) {
      return;
    }

    const base = getPublicApiBaseUrl();
    if (!base) {
      setPersistentAuthError(
        "Set NEXT_PUBLIC_API_URL=http://127.0.0.1:3000/api in admin/.env.local (or rely on the dev default), ensure the API allows CORS from this origin, and restart the dev server."
      );
      return;
    }

    submitLockRef.current = true;
    setSubmitting(true);
    try {
      const payload = {
        email: trimmedEmail,
        password: trimmedPassword,
        portal: "admin",
      };
      const { data } = await axios.post(resolveAuthApiUrl("/auth/login"), payload, {
        headers: { "Content-Type": "application/json" },
        // Cold backends (e.g. serverless) can exceed 15s; timeouts were mislabeled as "interrupted".
        timeout: 30_000,
      });
      const parsed = parseLoginResponse(data);
      if (!parsed) {
        setPersistentAuthError("Invalid response from server. Please try again.");
        return;
      }
      const userType = String(parsed.user.type ?? "").trim().toLowerCase();
      if (userType === "vendor" || userType === "partner") {
        setPersistentAuthError(PORTAL_ACCESS_RESTRICTED_MESSAGE);
        return;
      }
      if (userType && userType !== "admin" && userType !== "staff") {
        setPersistentAuthError(PORTAL_ACCESS_RESTRICTED_MESSAGE);
        return;
      }
      setStoredTokens({
        accessToken: parsed.accessToken,
        refreshToken: parsed.refreshToken,
      });
      setLoginAt(Date.now());
      localStorage.setItem("user", JSON.stringify(parsed.user));
      recomputeAuth();
      const cookiePath = getGpAdminCookiePath();
      document.cookie = `gp_admin=1; Path=${cookiePath}; Max-Age=${60 * 60 * 24}; SameSite=Lax`;
      router.replace("/dashboard");
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const mapped = mapAdminLoginFailure(err);

        setAuthError("");
        authErrorShownAtRef.current = null;

        if (mapped.general) {
          setEmailError("");
          setPasswordError("");
          setPersistentAuthError(mapped.general);
        } else {
          const emailMsg = mapped.email ?? "";
          let passwordMsg = mapped.password ?? "";

          // Wrong / unknown user — API said so; do not show a password error.
          if (emailMsg && !passwordMsg) {
            passwordMsg = "";
          }

          setEmailError(emailMsg);
          setPasswordError(passwordMsg);
        }
      } else {
        setPersistentAuthError("Something went wrong. Please try again.");
      }
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 30 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.6 }}
      className="w-full space-y-8"
    >
      <div>
        <div className="mb-6 flex items-center gap-3 lg:hidden">
          <Image src={publicPath("/logo.png")} alt="GreenPro Logo" width={40} height={40} className="h-10 w-10" />
        </div>

        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">
          Welcome Back
        </h1>
        <p className="mt-2 text-gray-500 dark:text-gray-400">
          Enter your credentials to access the admin dashboard
        </p>
      </div>

      

      <form onSubmit={handleSubmit} noValidate className="space-y-5" aria-busy={formLocked}>
        <div className="space-y-2">
          <label htmlFor="email" className="text-sm font-medium text-gray-900 dark:text-gray-100">
            Email Address{" "}
            <span className="ml-0.5 align-top text-sm font-black leading-none text-red-600">
              *
            </span>
          </label>
          <div
            className={`relative rounded-lg transition-all duration-300 ${
              focused === "email" ? "ring-2 ring-emerald-500/25" : ""
            }`}
          >
            <FiMail
              className={`absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 transition-colors duration-300 ${
                focused === "email" ? "text-emerald-600" : "text-gray-500"
              }`}
            />
            <input
              id="email"
              name="email"
              type="text"
              autoComplete="off"
              required
              placeholder="you@company.com"
              value={email}
              onChange={handleEmailChange}
              onKeyDown={handleEmailKeyDown}
              onBlur={() => setFocused(null)}
              onFocus={() => setFocused("email")}
              aria-invalid={!!emailError}
              disabled={formLocked}
              className={`${inputBase} ${emailError ? inputErrorRing : ""} disabled:cursor-not-allowed disabled:opacity-60`}
            />
          </div>
          {emailError ? (
            <p className="text-sm font-medium text-red-600">{emailError}</p>
          ) : null}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="password"
              className="text-sm font-medium text-gray-900 dark:text-gray-100"
            >
              Password{" "}
              <span className="ml-0.5 align-top text-sm font-black leading-none text-red-600">
                *
              </span>
            </label>
            <Link
              href={
                email.trim()
                  ? `/forgot-password?email=${encodeURIComponent(email.trim())}`
                  : "/forgot-password"
              }
              tabIndex={formLocked ? -1 : 0}
              aria-disabled={formLocked}
              onClick={(e) => {
                if (formLocked) e.preventDefault();
              }}
              className={`text-xs font-medium text-emerald-600 transition-colors hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300 ${
                formLocked ? "pointer-events-none opacity-50" : ""
              }`}
            >
              Forgot password?
            </Link>
          </div>
          <div
            className={`relative rounded-lg transition-all duration-300 ${
              focused === "password" ? "ring-2 ring-emerald-500/25" : ""
            }`}
          >
            <FiLock
              className={`absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 transition-colors duration-300 ${
                focused === "password" ? "text-emerald-600" : "text-gray-500"
              }`}
            />
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="off"
              required
              placeholder="Enter your password"
              value={password}
              onChange={handlePasswordChange}
              onFocus={() => setFocused("password")}
              onBlur={() => setFocused(null)}
              aria-invalid={!!passwordError}
              disabled={formLocked}
              className={`${inputBase} pr-11 ${passwordError ? inputErrorRing : ""} disabled:cursor-not-allowed disabled:opacity-60`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              disabled={formLocked}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500 transition-colors hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <FiEyeOff className="h-4 w-4" /> : <FiEye className="h-4 w-4" />}
            </button>
          </div>
          {passwordError ? (
            <p className="text-sm font-medium text-red-600">{passwordError}</p>
          ) : null}
        </div>

        {authError ? (
          <p className="max-h-40 overflow-y-auto text-sm font-medium leading-snug text-red-600 break-words">
            {authError}
          </p>
        ) : null}

        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={formLocked}
          aria-busy={formLocked}
          className="h-12 w-full border-0 text-base font-semibold text-white shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl"
          style={{
            background:
              "linear-gradient(135deg, hsl(142, 55%, 42%), hsl(200, 70%, 50%))",
          }}
        >
          {formLocked ? "Signing in…" : "Sign In"}
        </Button>
      </form>

      <p className="pt-4 text-center text-xs text-gray-400">
        © 2026 GreenPro Certification. All rights reserved.
      </p>
    </motion.div>
  );
}
