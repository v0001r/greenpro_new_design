"use client";

import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import { Briefcase, Lock, Mail, Pencil, Phone, User } from "lucide-react";
import { toast } from "@/lib/toast";
import { adminPrimaryButtonClassName, adminSecondaryButtonClassName } from "@/lib/adminBrandStyles";
import { cn } from "@/lib/cn";
import { PortalPage } from "@/components/portal/portal-page";
import { ChangePasswordForm } from "@/components/auth/ChangePasswordForm";
import { api, clearStoredTokens, getStoredToken, setAuthToken } from "@/lib/api";
import { formatApiError } from "@/lib/formatApiError";
import {
  ADMIN_VENDOR_USER_PROFILE_PATH,
  formStateFromStoredLoginUser,
} from "@/lib/vendorUserProfile";
import { fetchTeamMemberPhotoForAuthUser } from "@/lib/teamMemberCreate";

type ProfileTab = "profile" | "password";

type FormState = {
  name: string;
  designation: string;
  email: string;
  mobile: string;
};

type FormErrors = Partial<Record<keyof FormState, string>>;

const glassCard =
  "rounded-2xl border border-black/[0.05] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.06),0_8px_24px_-12px_rgba(0,0,0,0.08)] dark:border-gray-800 dark:bg-gray-900";

function normalizeSingleSpace(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function enforceOneSpaceWhileTyping(value: string) {
  const collapsed = value.replace(/\s+/g, " ");
  const parts = collapsed.split(" ");
  if (parts.length <= 2) return collapsed;
  return `${parts[0]} ${parts.slice(1).join("").replace(/\s+/g, "")}`;
}

function collapseConsecutiveSpaces(value: string) {
  return value.replace(/\s+/g, " ");
}

function getMobileFormatError(rawMobile: string): string | undefined {
  const digits = rawMobile.replace(/\s+/g, "").replace(/\D/g, "");
  if (!digits) return undefined;
  if (!/^\d+$/.test(digits)) return "Only numbers are allowed.";
  const mobile = digits.slice(0, 10);
  if (!/^[6-9]/.test(mobile)) return "Number must start with 6, 7, 8, or 9.";
  if (mobile.length < 10) return "Enter a 10-digit mobile number.";
  if (!/^[6-9]\d{9}$/.test(mobile)) {
    return "Enter a valid 10-digit Indian mobile number (starts with 6–9).";
  }
  return undefined;
}

function validateEmailStrict(email: string) {
  if (email.includes(" ")) return "Email must not contain spaces.";
  if (email.length > 254) return "Email is too long.";
  const parts = email.split("@");
  if (parts.length !== 2) return "Email must contain exactly one @.";
  const [local, domain] = parts;
  if (!local || !domain) return "Email is invalid.";
  if (local.startsWith(".") || local.endsWith(".")) return "Email is invalid.";
  if (domain.startsWith(".") || domain.endsWith(".")) return "Email is invalid.";
  if (email.includes("..")) return "Email must not contain consecutive dots.";
  if (!domain.includes(".")) return "Email domain must include a dot.";
  const dotComCount = (email.toLowerCase().match(/\.com/g) || []).length;
  if (dotComCount !== 1) return "Email must contain exactly one .com.";
  const basic =
    /^[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Z0-9-]+(\.[A-Z0-9-]+)+$/i;
  if (!basic.test(email)) return "Email format is invalid.";
  return "";
}

function validateProfile(values: FormState): FormErrors {
  const errors: FormErrors = {};

  const name = normalizeSingleSpace(values.name);
  if (!name) errors.name = "Name is required.";
  else if (name.length < 2) errors.name = "Name must be at least 2 characters.";
  else if (name.length > 50) errors.name = "Name must be 50 characters or less.";
  else if (/[^A-Za-z ]/.test(name)) errors.name = "Only letters are allowed.";
  else if (!/^[A-Za-z]+(?: [A-Za-z]+)?$/.test(name))
    errors.name = "Only one space is allowed.";

  const designation = normalizeSingleSpace(values.designation);
  if (!designation) errors.designation = "Designation is required.";
  else if (designation.length < 2)
    errors.designation = "Designation must be at least 2 characters.";
  else if (designation.length > 80)
    errors.designation = "Designation must be 80 characters or less.";
  else if (!/^[A-Za-z]+( [A-Za-z]+)*$/.test(designation))
    errors.designation =
      "Only letters and spaces are allowed. No numbers or special characters.";

  const email = values.email.trim();
  if (!email) errors.email = "Email is required.";
  else {
    const msg = validateEmailStrict(email);
    if (msg) errors.email = msg;
  }

  const mobile = values.mobile.replace(/\s+/g, "");
  if (!mobile) errors.mobile = "Mobile is required.";
  else {
    const formatErr = getMobileFormatError(values.mobile);
    if (formatErr) errors.mobile = formatErr;
  }

  return errors;
}

function formatIndiaMobileDisplay(mobile: string): string {
  const digits = mobile.replace(/\D/g, "").slice(-10);
  if (digits.length !== 10) return mobile.trim() || "—";
  return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
}

function profileInitial(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "U";
  return trimmed.charAt(0).toUpperCase();
}

type AdminProfilePageProps = {
  initialTab?: ProfileTab;
};

export function AdminProfilePage({ initialTab = "profile" }: AdminProfilePageProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<ProfileTab>(initialTab);
  const [isEditing, setIsEditing] = useState(false);
  const [values, setValues] = useState<FormState>({
    name: "",
    designation: "",
    email: "",
    mobile: "",
  });
  const [touched, setTouched] = useState<Partial<Record<keyof FormState, boolean>>>({});
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [profilePhotoUrl, setProfilePhotoUrl] = useState<string | null>(null);
  const [photoLoadFailed, setPhotoLoadFailed] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    let cancelled = false;
    const loadUserAndPhoto = async () => {
      try {
        const raw = localStorage.getItem("user");
        if (!raw) return;
        const u = JSON.parse(raw) as Record<string, unknown>;
        if (cancelled) return;
        setValues(formStateFromStoredLoginUser(u));
        const photo = await fetchTeamMemberPhotoForAuthUser(u);
        if (!cancelled) {
          setProfilePhotoUrl(photo);
          setPhotoLoadFailed(false);
        }
      } catch {
        // ignore malformed storage / list fetch errors
      }
    };
    void loadUserAndPhoto();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    setPhotoLoadFailed(false);
  }, [profilePhotoUrl]);

  const errors = useMemo(() => validateProfile(values), [values]);
  const showError = (key: keyof FormState) => submitAttempted || !!touched[key];

  const mobileFormatErrorLive = useMemo(() => {
    const digits = values.mobile.replace(/\s+/g, "");
    return digits ? getMobileFormatError(values.mobile) : undefined;
  }, [values.mobile]);

  const mobileRequiredOnSubmit =
    submitAttempted && !values.mobile.replace(/\s+/g, "") ? "Mobile is required." : "";
  const mobileDisplayError =
    mobileFormatErrorLive ?? (mobileRequiredOnSubmit || undefined);

  const formLocked = saving;
  const displayName = normalizeSingleSpace(values.name) || "User";
  const displayDesignation = normalizeSingleSpace(values.designation) || "Staff";
  const displayEmail = values.email.trim() || "—";
  const displayPhone = formatIndiaMobileDisplay(values.mobile);
  const showPhoto = Boolean(profilePhotoUrl) && !photoLoadFailed;

  const setField = (key: keyof FormState, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleSaveProfile = async () => {
    setSubmitAttempted(true);
    const currentErrors = validateProfile(values);
    if (Object.keys(currentErrors).length > 0) return;

    const token = getStoredToken();
    if (!token) {
      clearStoredTokens();
      setAuthToken(null);
      toast.error("Session expired. Please login again.");
      router.push("/login");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: normalizeSingleSpace(values.name),
        designation: normalizeSingleSpace(values.designation),
        email: values.email.trim(),
        mobile: values.mobile.replace(/\s+/g, ""),
      };

      await api.patch(ADMIN_VENDOR_USER_PROFILE_PATH, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });

      try {
        const raw = localStorage.getItem("user");
        const current = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
        localStorage.setItem("user", JSON.stringify({ ...current, ...payload }));
      } catch {
        localStorage.setItem("user", JSON.stringify(payload));
      }

      setIsEditing(false);
      setSubmitAttempted(false);
      toast.success("Profile updated");
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        clearStoredTokens();
        setAuthToken(null);
        toast.error("Session expired. Please login again.");
        router.push("/login");
        return;
      }
      if (axios.isAxiosError(err)) {
        toast.error(formatApiError(err));
      } else {
        toast.error("Something went wrong. Please try again later.");
      }
    } finally {
      setSaving(false);
    }
  };

  const tabs = [
    { id: "profile" as const, label: "Profile" },
    { id: "password" as const, label: "Change Password" },
  ];

  const inputClassName =
    "h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-[#15803D]/50 focus:ring-2 focus:ring-[#15803D]/20 disabled:cursor-not-allowed disabled:bg-gray-50 disabled:opacity-60 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100";

  const readOnlyClassName =
    "h-10 flex w-full items-center rounded-lg border border-transparent bg-gray-100 px-3 text-sm text-gray-600 dark:bg-gray-800/60 dark:text-gray-300";

  const requiredMark = isEditing ? (
    <span className="text-red-600 dark:text-red-400" aria-hidden>
      {" "}
      *
    </span>
  ) : null;

  return (
    <PortalPage className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#111827] dark:text-gray-100">
          My Profile
        </h1>
        <p className="mt-0.5 text-sm text-[#6B7280] dark:text-gray-400">
          Manage your account settings and preferences
        </p>
      </div>

      <div className={cn(glassCard, "p-4 sm:p-5 md:p-6")}>
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:gap-5">
          <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-black/[0.06] bg-[#F9FAFB] shadow-sm sm:h-[72px] sm:w-[72px] dark:border-gray-700 dark:bg-gray-800">
            {showPhoto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profilePhotoUrl!}
                alt=""
                className="h-full w-full object-cover"
                onError={() => setPhotoLoadFailed(true)}
              />
            ) : (
              <span className="text-2xl font-bold text-[#15803D] sm:text-3xl">
                {profileInitial(displayName)}
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1 text-center sm:text-left">
            <div className="flex flex-col items-center gap-1.5 sm:flex-row sm:items-center sm:gap-3">
              <h2 className="text-lg font-bold leading-tight text-[#111827] dark:text-gray-100">
                {displayName}
              </h2>
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#15803D]/20 bg-[#15803D]/10 px-2.5 py-0.5 text-xs font-medium text-[#15803D]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#15803D]" />
                Active
              </span>
            </div>
            <p className="mt-0.5 break-words text-sm text-[#6B7280] dark:text-gray-400">
              {displayDesignation} • {displayEmail}
            </p>
            <p className="mt-0.5 text-xs text-[#6B7280] dark:text-gray-500">{displayPhone}</p>
          </div>
          <button
            type="button"
            disabled={formLocked}
            onClick={() => {
              setActiveTab("profile");
              setIsEditing(true);
            }}
            className={cn(
              adminPrimaryButtonClassName,
              "inline-flex !h-auto min-h-9 min-w-[9.5rem] shrink-0 items-center justify-center gap-2 !px-8 !py-2 !text-sm !font-normal disabled:cursor-not-allowed disabled:opacity-60 sm:min-w-[11rem] sm:!px-10"
            )}
          >
            <Pencil className="h-4 w-4 shrink-0" strokeWidth={2} />
            Edit Profile
          </button>
        </div>
      </div>

      <nav
        aria-label="Profile sections"
        className="w-full border-b border-gray-200 dark:border-gray-700"
      >
        <div className="flex gap-6 overflow-x-auto pl-2 sm:gap-10 sm:pl-3">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                if (tab.id === "password") setIsEditing(false);
              }}
              className={cn(
                "relative m-0 shrink-0 appearance-none border-0 bg-transparent p-0 pb-3 text-sm font-normal transition-colors sm:pb-3.5 sm:text-[15px]",
                activeTab === tab.id
                  ? "text-[#15803D] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[3px] after:rounded-full after:bg-[#15803D]"
                  : "text-[#6B7280] hover:text-[#374151] dark:text-gray-400 dark:hover:text-gray-200"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </nav>

      {activeTab === "profile" ? (
        <div className={cn(glassCard, "p-4 sm:p-5 md:p-6")}>
          <h3 className="mb-5 flex items-center gap-2 text-sm font-semibold text-[#111827] dark:text-gray-100">
            <User className="h-4 w-4 text-[#15803D]" />
            Personal Details
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="profile-name"
                className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#6B7280]"
              >
                <User className="h-3 w-3" />
                Full Name
                {requiredMark}
              </label>
              {isEditing ? (
                <>
                  <input
                    id="profile-name"
                    type="text"
                    autoComplete="off"
                    value={values.name}
                    disabled={formLocked}
                    onChange={(e) =>
                      setField(
                        "name",
                        enforceOneSpaceWhileTyping(e.target.value.replace(/\d/g, ""))
                      )
                    }
                    onBlur={() => {
                      setTouched((t) => ({ ...t, name: true }));
                      setField("name", normalizeSingleSpace(values.name));
                    }}
                    className={inputClassName}
                  />
                  {showError("name") && errors.name ? (
                    <p className="text-sm text-red-600 dark:text-red-400">{errors.name}</p>
                  ) : null}
                </>
              ) : (
                <div className={readOnlyClassName}>{displayName}</div>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="profile-designation"
                className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#6B7280]"
              >
                <Briefcase className="h-3 w-3" />
                Designation / Role
                {requiredMark}
              </label>
              {isEditing ? (
                <>
                  <input
                    id="profile-designation"
                    type="text"
                    value={values.designation}
                    disabled={formLocked}
                    onChange={(e) => {
                      const v = collapseConsecutiveSpaces(
                        e.target.value.replace(/[^A-Za-z ]/g, "")
                      );
                      setField("designation", v);
                    }}
                    onBlur={() => {
                      setTouched((t) => ({ ...t, designation: true }));
                      setField("designation", normalizeSingleSpace(values.designation));
                    }}
                    className={inputClassName}
                  />
                  {showError("designation") && errors.designation ? (
                    <p className="text-sm text-red-600 dark:text-red-400">{errors.designation}</p>
                  ) : null}
                </>
              ) : (
                <div className={readOnlyClassName}>{displayDesignation}</div>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="profile-email"
                className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#6B7280]"
              >
                <Mail className="h-3 w-3" />
                Email Address
              </label>
              <div className={cn(readOnlyClassName, "justify-between gap-2")}>
                <span className="truncate">{displayEmail}</span>
                <Lock className="h-3 w-3 shrink-0 text-gray-400" aria-hidden />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="profile-mobile"
                className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#6B7280]"
              >
                <Phone className="h-3 w-3" />
                Mobile Number
                {requiredMark}
              </label>
              {isEditing ? (
                <>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium text-gray-700 dark:text-gray-300">
                      +91
                    </span>
                    <input
                      id="profile-mobile"
                      type="tel"
                      autoComplete="off"
                      value={values.mobile}
                      disabled={formLocked}
                      onChange={(e) =>
                        setField("mobile", e.target.value.replace(/\D+/g, "").slice(0, 10))
                      }
                      onBlur={() => setTouched((t) => ({ ...t, mobile: true }))}
                      className={cn(inputClassName, "pl-12")}
                    />
                  </div>
                  {mobileDisplayError ? (
                    <p className="text-sm text-red-600 dark:text-red-400">{mobileDisplayError}</p>
                  ) : null}
                </>
              ) : (
                <div className={readOnlyClassName}>{displayPhone}</div>
              )}
            </div>
          </div>

          {isEditing ? (
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                disabled={formLocked}
                onClick={() => void handleSaveProfile()}
                className={adminPrimaryButtonClassName}
              >
                {formLocked ? "Saving…" : "Save Changes"}
              </button>
              <button
                type="button"
                disabled={formLocked}
                onClick={() => {
                  setIsEditing(false);
                  setSubmitAttempted(false);
                  try {
                    const raw = localStorage.getItem("user");
                    if (!raw) return;
                    const u = JSON.parse(raw) as Record<string, unknown>;
                    setValues(formStateFromStoredLoginUser(u));
                  } catch {
                    // ignore
                  }
                }}
                className={adminSecondaryButtonClassName}
              >
                Cancel
              </button>
            </div>
          ) : null}
        </div>
      ) : (
        <div className={cn(glassCard, "p-4 sm:p-5 md:p-6")}>
          <h3 className="mb-5 flex items-center gap-2 text-sm font-semibold text-[#111827] dark:text-gray-100">
            <Lock className="h-4 w-4 text-[#15803D]" />
            Change Password
          </h3>
          <ChangePasswordForm embedded />
        </div>
      )}
    </PortalPage>
  );
}
