"use client";

import { useState } from "react";
import axios from "axios";
import Link from "next/link";
import { FiHome } from "react-icons/fi";
import { toast } from "@/lib/toast";
import { PasswordInput } from "@/components/ui/PasswordInput";
import {
  api,
  getPublicApiBaseUrl,
  getStoredToken,
  logout,
} from "@/lib/api";
import { adminPrimaryButtonClassName } from "@/lib/adminBrandStyles";
import { cn } from "@/lib/cn";
import { extractApiMessageFromBody, formatApiError } from "@/lib/formatApiError";

/** Checked in this order; only the first failure is shown. Length (8+) is last. */
const NEW_PASSWORD_RULES_ORDERED = [
  { id: "capital", check: (v: string) => /[A-Z]/.test(v), message: "Use at least one capital letter." },
  { id: "number", check: (v: string) => /[0-9]/.test(v), message: "Use at least one number." },
  {
    id: "special",
    check: (v: string) => /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(v),
    message: "Use at least one special character.",
  },
  { id: "length", check: (v: string) => v.length >= 8, message: "Use at least 8 characters." },
] as const;

function isNewPasswordValid(password: string) {
  return NEW_PASSWORD_RULES_ORDERED.every((rule) => rule.check(password));
}

function getFirstNewPasswordValidationMessage(password: string): string | null {
  if (!password) return null;
  for (const rule of NEW_PASSWORD_RULES_ORDERED) {
    if (!rule.check(password)) return rule.message;
  }
  return null;
}

function isCurrentPasswordSubmitError(message: string): boolean {
  const lower = message.trim().toLowerCase();
  if (!lower) return false;
  if (/current password/i.test(message)) return true;
  if (lower.includes("incorrect") && lower.includes("password")) return true;
  if (lower.includes("wrong") && lower.includes("password")) return true;
  if (lower.includes("invalid") && lower.includes("current")) return true;
  return false;
}

function readChangePasswordApiMessage(payload: unknown): string {
  if (payload == null) return "";
  if (typeof payload === "string") return payload.trim();
  if (typeof payload !== "object") return "";
  const fromBody = extractApiMessageFromBody(payload);
  if (fromBody) return fromBody;
  const nested = (payload as { data?: unknown }).data;
  if (nested && typeof nested === "object") {
    return extractApiMessageFromBody(nested);
  }
  return "";
}

function isIncorrectCurrentPasswordMessage(message: string): boolean {
  return /current password is incorrect|incorrect current password|wrong current password/i.test(
    message.trim()
  );
}

export function ChangePasswordForm({ embedded = false }: { embedded?: boolean }) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [newPasswordEdited, setNewPasswordEdited] = useState(false);
  const [confirmPasswordEdited, setConfirmPasswordEdited] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const formLocked = submitting;
  const [submitError, setSubmitError] = useState("");

  const handleCurrentPasswordChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const value = e.target.value.replace(/\s/g, "");
    setCurrentPassword(value);
    if (submitAttempted) setSubmitAttempted(false);
    if (submitError) setSubmitError("");
  };

  const handleNewPasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\s/g, "");
    setNewPassword(value);
    setNewPasswordEdited(true);
    if (submitAttempted) setSubmitAttempted(false);
    if (submitError) setSubmitError("");
  };

  const handleConfirmPasswordChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const value = e.target.value.replace(/\s/g, "");
    setConfirmPassword(value);
    setConfirmPasswordEdited(true);
    if (submitAttempted) setSubmitAttempted(false);
    if (submitError) setSubmitError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError("");

    // Prevent calling protected API with missing/cleared token.
    const token = getStoredToken();
    if (!token) {
      setSubmitError("Session expired. Please login again.");
      void logout({ reason: "expired" });
      return;
    }

    const isValid =
      currentPassword &&
      newPassword &&
      confirmPassword &&
      isNewPasswordValid(newPassword) &&
      newPassword !== currentPassword &&
      newPassword === confirmPassword;
    if (!isValid) {
      setSubmitAttempted(true);
      setNewPasswordEdited(true);
      setConfirmPasswordEdited(true);
      return;
    }

    const base = getPublicApiBaseUrl();
    if (!base) {
      setSubmitError(
        "API URL is not configured. Set NEXT_PUBLIC_API_BASE_URL (or NEXT_PUBLIC_API_URL) and restart the dev server."
      );
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.patch(
        "/admin/change-password",
        {
          currentPassword,
          newPassword,
          confirmPassword,
        },
        {
          // Always attach token explicitly to avoid edge cases where the axios default
          // header isn't restored yet (e.g. hard refresh then submit quickly).
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const combined = readChangePasswordApiMessage(data);
      if (isIncorrectCurrentPasswordMessage(combined)) {
        setSubmitError("Current password is incorrect");
        return;
      }

      toast.success("Password changed successfully. Please sign in again.");

      // Backend invalidates tokens after password change — full logout clears cookie + storage.
      await logout({ reason: "manual" });
      return;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const combined =
          readChangePasswordApiMessage(err.response?.data) || formatApiError(err);
        if (isIncorrectCurrentPasswordMessage(combined)) {
          setSubmitError("Current password is incorrect");
          return;
        }
        setSubmitError(combined);
      } else {
        setSubmitError("Something went wrong. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const showNewPasswordRequirements =
    (newPasswordEdited || submitAttempted) &&
    newPassword.length > 0 &&
    !isNewPasswordValid(newPassword);
  const showSameAsCurrentValidation =
    (newPasswordEdited || submitAttempted) &&
    currentPassword.length > 0 &&
    newPassword.length > 0 &&
    currentPassword === newPassword &&
    isNewPasswordValid(newPassword);
  const showConfirmMismatch =
    (confirmPasswordEdited || submitAttempted) &&
    confirmPassword.length > 0 &&
    newPassword !== confirmPassword;

  const currentPasswordSubmitError =
    submitError && isCurrentPasswordSubmitError(submitError) ? submitError : null;
  const generalSubmitError =
    submitError && !isCurrentPasswordSubmitError(submitError) ? submitError : null;

  const formBody = (
    <form onSubmit={handleSubmit} noValidate aria-busy={formLocked}>
      <div className={embedded ? "grid gap-4 sm:grid-cols-2" : "grid gap-6 sm:grid-cols-2"}>
        <div className="flex flex-col gap-2">
          <PasswordInput
            label="Current Password"
            required
            placeholder="Current Password"
            name="currentPassword"
            autoComplete="current-password"
            value={currentPassword}
            onChange={handleCurrentPasswordChange}
            disabled={formLocked}
          />
          {submitAttempted && !currentPassword ? (
            <p className="mt-1 text-sm font-medium text-red-600 dark:text-red-400" role="alert">
              Current Password is required
            </p>
          ) : null}
          {currentPasswordSubmitError ? (
            <p className="mt-1 text-sm font-medium text-red-600 dark:text-red-400" role="alert">
              {currentPasswordSubmitError}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <PasswordInput
            label="New Password"
            required
            placeholder="New Password"
            name="newPassword"
            autoComplete="new-password"
            value={newPassword}
            onChange={handleNewPasswordChange}
            disabled={formLocked}
          />
          {showNewPasswordRequirements ? (
            <p className="mt-1 text-sm font-medium text-red-600 dark:text-red-400" role="alert">
              {getFirstNewPasswordValidationMessage(newPassword)}
            </p>
          ) : null}
          {showSameAsCurrentValidation ? (
            <p className="mt-1 text-sm font-medium text-red-600 dark:text-red-400" role="alert">
              New Password should not be same as Current Password
            </p>
          ) : null}
          {submitAttempted && !newPassword ? (
            <p className="mt-1 text-sm font-medium text-red-600 dark:text-red-400">
              New Password is required
            </p>
          ) : null}
        </div>

        <div className={embedded ? "flex flex-col gap-2" : "flex flex-col gap-2 sm:col-span-1"}>
          <PasswordInput
            label="Confirm Password"
            required
            placeholder="Confirm Password"
            name="confirmPassword"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={handleConfirmPasswordChange}
            disabled={formLocked}
          />
          {showConfirmMismatch ? (
            <p className="mt-1 text-sm font-medium text-red-600 dark:text-red-400" role="alert">
              Confirm Password should match New Password
            </p>
          ) : null}
          {submitAttempted && !confirmPassword ? (
            <p className="mt-1 text-sm font-medium text-red-600 dark:text-red-400">
              Confirm Password is required
            </p>
          ) : null}
        </div>
      </div>

      {generalSubmitError ? (
        <p
          className="mt-4 break-words text-sm font-medium text-red-600 dark:text-red-400"
          role="alert"
        >
          {generalSubmitError}
        </p>
      ) : null}

      <div className={embedded ? "mt-5" : "mt-6 flex justify-end"}>
        <button
          type="submit"
          disabled={formLocked}
          className={cn(
            adminPrimaryButtonClassName,
            embedded ? "h-10 px-5" : "px-6 py-3 text-base tracking-wide",
            "disabled:cursor-not-allowed disabled:opacity-60"
          )}
        >
          {formLocked ? "Updating…" : embedded ? "Update Password" : "Update"}
        </button>
      </div>
    </form>
  );

  if (embedded) {
    return formBody;
  }

  return (
    <div className="space-y-6">
      {/* Page title and breadcrumb */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
        <h1 className="text-2xl font-semibold text-[#2d5a45] dark:text-emerald-700">
          Change Password
        </h1>
        <span className="hidden text-gray-400 sm:inline">|</span>
        <nav
          className="flex items-center gap-1.5 text-base text-gray-500"
          aria-label="Breadcrumb"
        >
          <Link
            href="/dashboard"
            tabIndex={formLocked ? -1 : 0}
            aria-disabled={formLocked}
            onClick={(e) => {
              if (formLocked) e.preventDefault();
            }}
            className={`text-gray-500 transition-colors hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300 ${
              formLocked ? "pointer-events-none opacity-50" : ""
            }`}
          >
            <FiHome size={16} />
          </Link>
          <span className="text-gray-400">&gt;</span>
          <span className="text-gray-500 dark:text-gray-400">Profile</span>
          <span className="text-gray-400">&gt;</span>
          <span className="font-medium text-[#3d6b4f] dark:text-emerald-500">
            Change Password
          </span>
        </nav>
      </div>

      {/* Card */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <h2 className="mb-5 text-xl font-semibold text-gray-800 dark:text-gray-200">
          Change Password
        </h2>
        {formBody}
      </div>
    </div>
  );
}
