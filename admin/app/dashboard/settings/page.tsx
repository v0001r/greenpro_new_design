"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { FiHome } from "react-icons/fi";
import { adminPrimaryButtonClassName } from "@/lib/adminBrandStyles";

type FormState = {
  facebookUrl: string;
  twitterUrl: string;
  linkedinUrl: string;
  youtubeUrl: string;
};

type FormErrors = Partial<Record<keyof FormState, string>>;

function validateUrlStrict(
  url: string,
  allowedDomains: string[]
): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;

  if (/\s/.test(trimmed)) return "URL must not contain spaces.";
  if (trimmed.length > 2048) return "URL is too long.";
  if (!/^https:\/\//i.test(trimmed) && !/^http:\/\//i.test(trimmed))
    return "URL must start with https:// or http://.";

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    if (!host || host.length < 4) return "Invalid URL: hostname too short.";
    if (!/[a-z0-9][a-z0-9.-]*\.[a-z]{2,}/i.test(host))
      return "Invalid URL: invalid hostname format.";

    const parts = host.split(".");
    const baseDomain = parts.length >= 2 ? parts.slice(-2).join(".") : host;
    const domainMatch = allowedDomains.some(
      (d) => host === d || host.endsWith("." + d) || baseDomain === d
    );
    if (!domainMatch)
      return `URL must be from ${allowedDomains.join(" or ")}.`;

    return null;
  } catch {
    return "Please enter a valid URL.";
  }
}

function validate(values: FormState): FormErrors {
  const errors: FormErrors = {};

  const facebookErr = validateUrlStrict(values.facebookUrl.trim(), [
    "facebook.com",
  ]);
  if (facebookErr) errors.facebookUrl = facebookErr;

  const twitterErr = validateUrlStrict(values.twitterUrl.trim(), [
    "twitter.com",
    "x.com",
  ]);
  if (twitterErr) errors.twitterUrl = twitterErr;

  const linkedinErr = validateUrlStrict(values.linkedinUrl.trim(), [
    "linkedin.com",
  ]);
  if (linkedinErr) errors.linkedinUrl = linkedinErr;

  const youtubeErr = validateUrlStrict(values.youtubeUrl.trim(), [
    "youtube.com",
  ]);
  if (youtubeErr) errors.youtubeUrl = youtubeErr;

  return errors;
}

const inputClassName =
  "w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-base text-gray-800 outline-none transition-colors placeholder:text-gray-400 focus:border-gray-300 focus:ring-1 focus:ring-gray-300 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-gray-600 dark:focus:ring-gray-600";

export default function SettingsPage() {
  const [values, setValues] = useState<FormState>({
    facebookUrl: "https://www.facebook.com/greenpro.ecolabel",
    twitterUrl: "https://twitter.com/home?lang=en",
    linkedinUrl: "https://www.linkedin.com/company/cii-greenpro-ecolabelling",
    youtubeUrl: "https://www.youtube.com/user/igbconline",
  });
  const [touched, setTouched] = useState<
    Partial<Record<keyof FormState, boolean>>
  >({});
  const [submitAttempted, setSubmitAttempted] = useState(false);

  const errors = useMemo(() => validate(values), [values]);
  const showError = (key: keyof FormState) => submitAttempted || !!touched[key];

  const setField = (key: keyof FormState, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitAttempted(true);
    const currentErrors = validate(values);
    if (Object.keys(currentErrors).length > 0) return;
    // TODO: wire API update here
  };

  return (
    <form className="space-y-6" onSubmit={onSubmit} noValidate>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
        <h1 className="text-2xl font-semibold text-[#2d5a45] dark:text-emerald-700">
          Settings
        </h1>
        <span className="hidden text-gray-400 sm:inline">|</span>
        <nav
          className="flex items-center gap-1.5 text-base text-gray-500"
          aria-label="Breadcrumb"
        >
          <Link
            href="/dashboard"
            className="text-gray-500 transition-colors hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
          >
            <FiHome size={16} />
          </Link>
          <span className="text-gray-400">&gt;</span>
          <Link
            href="/dashboard/settings"
            className="text-gray-500 transition-colors hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
          >
            Settings
          </Link>
        </nav>
      </div>

      {/* <p className="text-lg text-gray-600 dark:text-gray-400">
        Configure your account settings.
      </p> */}

      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <h2 className="mb-5 text-xl font-semibold text-gray-800 dark:text-gray-200">
          Social Media Links
        </h2>
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="space-y-2">
            <label
              htmlFor="facebookUrl"
              className="block text-sm font-medium uppercase tracking-wide text-gray-500 dark:text-white"
            >
              Facebook URL
            </label>
            <input
              id="facebookUrl"
              type="url"
              value={values.facebookUrl}
              onChange={(e) => setField("facebookUrl", e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, facebookUrl: true }))}
              placeholder="https://www.facebook.com/..."
              className={inputClassName}
            />
            {showError("facebookUrl") && errors.facebookUrl && (
              <p className="text-sm text-red-600 dark:text-red-400">{errors.facebookUrl}</p>
            )}
          </div>
          <div className="space-y-2">
            <label
              htmlFor="twitterUrl"
              className="block text-sm font-medium uppercase tracking-wide text-gray-500 dark:text-white"
            >
              Twitter URL
            </label>
            <input
              id="twitterUrl"
              type="url"
              value={values.twitterUrl}
              onChange={(e) => setField("twitterUrl", e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, twitterUrl: true }))}
              placeholder="https://twitter.com/..."
              className={inputClassName}
            />
            {showError("twitterUrl") && errors.twitterUrl && (
              <p className="text-sm text-red-600 dark:text-red-400">{errors.twitterUrl}</p>
            )}
          </div>
          <div className="space-y-2">
            <label
              htmlFor="linkedinUrl"
              className="block text-sm font-medium uppercase tracking-wide text-gray-500 dark:text-white"
            >
              LinkedIn URL
            </label>
            <input
              id="linkedinUrl"
              type="url"
              value={values.linkedinUrl}
              onChange={(e) => setField("linkedinUrl", e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, linkedinUrl: true }))}
              placeholder="https://www.linkedin.com/..."
              className={inputClassName}
            />
            {showError("linkedinUrl") && errors.linkedinUrl && (
              <p className="text-sm text-red-600 dark:text-red-400">{errors.linkedinUrl}</p>
            )}
          </div>
          <div className="space-y-2">
            <label
              htmlFor="youtubeUrl"
              className="block text-sm font-medium uppercase tracking-wide text-gray-500 dark:text-white"
            >
              YouTube URL
            </label>
            <input
              id="youtubeUrl"
              type="url"
              value={values.youtubeUrl}
              onChange={(e) => setField("youtubeUrl", e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, youtubeUrl: true }))}
              placeholder="https://www.youtube.com/..."
              className={inputClassName}
            />
            {showError("youtubeUrl") && errors.youtubeUrl && (
              <p className="text-sm text-red-600 dark:text-red-400">{errors.youtubeUrl}</p>
            )}
          </div>
        </div>
        <div className="mt-6 flex justify-end">
          <button type="submit" className={adminPrimaryButtonClassName}>
            Update
          </button>
        </div>
      </div>
    </form>
  );
}