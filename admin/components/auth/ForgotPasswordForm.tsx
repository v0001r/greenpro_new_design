"use client";

import { useState } from "react";
import axios from "axios";
import Link from "next/link";
import { FiMail, FiCheck } from "react-icons/fi";
import { Button } from "@/components/ui/Button";
import { getPublicApiBaseUrl, resolveAuthApiUrl } from "@/lib/api";
import { formatApiError } from "@/lib/formatApiError";
import {
  parseForgotPasswordMessage,
  getForgotPasswordPortalRestrictedMessage,
  validateAdminPortalEmail,
} from "@/lib/authClientHelpers";

/**
 * Deliberately invalid password so we can call `/auth/login` and read the error body without
 * knowing the user's password. Many backends return portal-restriction details on login but
 * only a generic “email sent” success from `/auth/forgot-password`.
 */
const ADMIN_LOGIN_PROBE_PASSWORD = "__greenpro_admin_forgot_pw_probe_invalid__";

const isUnregisteredEmailMessage = (value: string): boolean =>
  /not\s*registered|email\s*not\s*found|user\s*not\s*found|does\s*not\s*exist|no\s*account|record\s*not\s*found/i.test(
    value
  );

const inputBase =
  "h-12 w-full rounded-lg border border-gray-200 bg-gray-50/40 px-4 pl-11 pr-4 text-base text-gray-900 outline-none transition-all placeholder:text-gray-500 focus:border-emerald-500 focus:bg-white focus:ring-0 dark:border-gray-700 dark:bg-gray-900/60 dark:text-gray-100 dark:placeholder:text-gray-400 dark:focus:border-emerald-500";

const inputErrorRing =
  "border-red-500 focus:border-red-500 focus:ring-1 focus:ring-red-200 dark:border-red-500 dark:focus:border-red-500 dark:focus:ring-red-900/40";

const readForgotMessage = (data: unknown): string => {
  if (!data || typeof data !== "object") return "";
  const o = data as Record<string, unknown>;
  if (typeof o.message === "string" && o.message.trim()) return o.message.trim();
  if (typeof o.error === "string" && o.error.trim()) return o.error.trim();
  if (o.data && typeof o.data === "object") {
    const d = o.data as Record<string, unknown>;
    if (typeof d.message === "string" && d.message.trim()) return d.message.trim();
    if (typeof d.error === "string" && d.error.trim()) return d.error.trim();
  }
  if (Array.isArray(o.errors) && o.errors.length) {
    const first = o.errors[0];
    if (typeof first === "string" && first.trim()) return first.trim();
    if (first && typeof first === "object") {
      const er = first as Record<string, unknown>;
      if (typeof er.message === "string" && er.message.trim()) return er.message.trim();
    }
  }
  return "";
};

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [linkSent, setLinkSent] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const formLocked = submitting;
  const [successMessage, setSuccessMessage] = useState("");
  const [focused, setFocused] = useState<"email" | null>(null);
  const unregisteredEmailError = "Email is not registered.";

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\s/g, "");
    setEmail(value);
    if (!value.trim()) {
      setEmailError("");
    } else {
      const ev = validateAdminPortalEmail(value);
      setEmailError(ev.valid ? "" : ev.message);
    }
    if (submitError) setSubmitError("");
    if (successMessage) setSuccessMessage("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError("");
    setSuccessMessage("");
    const trimmedEmail = email.trim();
    const ev = validateAdminPortalEmail(trimmedEmail);
    if (!ev.valid) {
      setEmailError(ev.message);
      return;
    }
    setEmailError("");
    if (!getPublicApiBaseUrl()) {
      setSubmitError(
        "API URL is not configured. Set NEXT_PUBLIC_API_BASE_URL (or NEXT_PUBLIC_API_URL) and restart the dev server."
      );
      return;
    }

    setSubmitting(true);
    try {
      let portalFromProbe: string | null = null;
      try {
        const probeRes = await axios.post<unknown>(
          resolveAuthApiUrl("/auth/login"),
          {
            email: trimmedEmail,
            password: ADMIN_LOGIN_PROBE_PASSWORD,
            portal: "admin",
          },
          {
            headers: { "Content-Type": "application/json" },
            timeout: 15000,
            validateStatus: () => true,
          }
        );
        portalFromProbe = getForgotPasswordPortalRestrictedMessage(probeRes.data, probeRes.status);
      } catch {
        // Probe failed (network/timeout). Continue with forgot-password so the user is not blocked.
      }
      if (portalFromProbe) {
        setSubmitError(portalFromProbe);
        setLinkSent(false);
        return;
      }

      const { data } = await axios.post(
        resolveAuthApiUrl("/auth/forgot-password"),
        { email: trimmedEmail },
        {
          headers: { "Content-Type": "application/json" },
          timeout: 15000,
        }
      );
      const rawMessage = readForgotMessage(data);
      const fallbackMessage = parseForgotPasswordMessage(data);
      const statusFalse =
        (typeof data === "object" &&
          data &&
          (((data as Record<string, unknown>).success === false ||
            (data as Record<string, unknown>).status === false ||
            ((data as Record<string, unknown>).data &&
              typeof (data as Record<string, unknown>).data === "object" &&
              (((data as Record<string, unknown>).data as Record<string, unknown>).success ===
                false ||
                ((data as Record<string, unknown>).data as Record<string, unknown>).status ===
                  false))))) ||
        false;
      const portalFromBody = getForgotPasswordPortalRestrictedMessage(data);
      if (portalFromBody) {
        setSubmitError(portalFromBody);
        setLinkSent(false);
      } else if (statusFalse || isUnregisteredEmailMessage(rawMessage)) {
        setSubmitError(unregisteredEmailError);
        setLinkSent(false);
      } else {
        const successText = rawMessage || fallbackMessage;
        setSuccessMessage(
          /if the email exists/i.test(successText)
            ? "Mail sent successfully."
            : successText || "Mail sent successfully."
        );
        setLinkSent(true);
      }
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const status = err.response?.status;
        const portalMsg = getForgotPasswordPortalRestrictedMessage(err.response?.data, status);
        if (portalMsg) {
          setSubmitError(portalMsg);
          return;
        }
        const rawMsg = readForgotMessage(err.response?.data);
        const looksUnregistered =
          status === 404 || status === 400 || status === 422 || isUnregisteredEmailMessage(rawMsg);
        const looksLikeSmtp =
          /535-5\.7\.8|badcredentials|gsmtp|username and password not accepted|invalid login/i.test(
            rawMsg
          );
        if (looksUnregistered) {
          setSubmitError(unregisteredEmailError);
        } else if (status === 500 || looksLikeSmtp) {
          setSubmitError(
            "Unable to send password reset email right now. Please try again later."
          );
        } else {
          setSubmitError(formatApiError(err));
        }
      } else {
        setSubmitError("Something went wrong. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (linkSent) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
        <div className="mx-auto flex w-full max-w-md flex-col items-center gap-5 rounded-xl border border-green-200 bg-white p-10 shadow-lg">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#28a745]/15">
            <FiCheck className="text-4xl text-[#28a745]" />
          </div>
          <p className="text-center text-base font-medium text-gray-900 break-words">
            {successMessage || "If the email exists, a new password has been sent to your email."}
          </p>
          <Link
            href="/login"
            className="inline-flex h-11 items-center justify-center rounded-md px-6 text-sm font-semibold uppercase tracking-wide text-white shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl"
            style={{
              background: "linear-gradient(135deg, hsl(142, 55%, 42%), hsl(200, 70%, 50%))",
            }}
          >
            Back to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-busy={formLocked}
      className="flex w-full flex-col gap-4 text-black"
    >
      <div>
        <h1 className="text-xl font-semibold text-black">Forgot Password</h1>
      </div>

      <div className="flex flex-col gap-2">
        <label
          htmlFor="email"
          className="text-sm font-medium text-black dark:text-white"
        >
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
            type="email"
            autoComplete="off"
            placeholder="Enter your email"
            value={email}
            onChange={handleEmailChange}
            onFocus={() => setFocused("email")}
            onBlur={() => setFocused(null)}
            aria-invalid={!!emailError}
            disabled={formLocked}
            className={`${inputBase} ${emailError ? inputErrorRing : ""} disabled:cursor-not-allowed disabled:opacity-60`}
          />
        </div>
        {emailError && (
          <p className="mt-1 text-sm font-medium text-red-600">{emailError}</p>
        )}
      </div>

      {submitError ? (
        <p className="text-sm font-medium text-red-600 break-words">
          {submitError}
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
          background: "linear-gradient(135deg, hsl(142, 55%, 42%), hsl(200, 70%, 50%))",
        }}
      >
        {formLocked ? "Sending…" : "Send New Password"}
      </Button>

      <p className="text-center text-sm text-gray-600">
        <Link
          href="/login"
          tabIndex={formLocked ? -1 : 0}
          aria-disabled={formLocked}
          onClick={(e) => {
            if (formLocked) e.preventDefault();
          }}
          className={`font-medium text-green-800 hover:underline ${
            formLocked ? "pointer-events-none opacity-50" : ""
          }`}
        >
          Back to Login
        </Link>
      </p>
    </form>
  );
}
